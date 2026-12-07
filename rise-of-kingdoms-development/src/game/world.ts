import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ALL_PLOTS, CASTLE_PLOT, KINGDOMS, PLOT_SP, SITES, STYLES, TERRITORY_R, plotGX, plotGZ, plotTier } from "./data";
import type { Game } from "./engine";
import { buildBuilding, makeTree, makeWalker, mat } from "./models";

export type Quality = "low" | "medium" | "high";
export type Pick = { kind: "plot"; plot: number } | { kind: "site"; id: number } | { kind: "kingdom"; id: number } | null;

export function detectQuality(): Quality {
  if (typeof navigator === "undefined") return "medium";
  const nav = navigator as Navigator & { deviceMemory?: number };
  const mobile = /Android|iPhone|iPad|Mobile/i.test(nav.userAgent);
  const cores = nav.hardwareConcurrency || 4, mem = nav.deviceMemory || 4;
  let soft = false;
  try {
    const c = document.createElement("canvas");
    const gl = (c.getContext("webgl") || c.getContext("experimental-webgl")) as WebGLRenderingContext | null;
    const ext = gl?.getExtension("WEBGL_debug_renderer_info");
    const r = ext && gl ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : "";
    soft = /swiftshader|llvmpipe|software|basic render/i.test(r);
    if (!gl) soft = true;
  } catch { soft = true; }
  if (soft || mem <= 2 || cores <= 2) return "low";
  if (mobile || mem <= 4 || cores <= 4) return "medium";
  return "high";
}
const QSET = {
  low: { pr: 0.75, shadow: 0, trees: 220, clouds: 0 },
  medium: { pr: 1.25, shadow: 1024, trees: 520, clouds: 6 },
  high: { pr: 2, shadow: 2048, trees: 1000, clouds: 12 },
};

function srand(seed: number) { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
const easeBack = (t: number) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };

interface PlotEntry { sig: string; obj: THREE.Group; t: number }
interface KView {
  id: number; root: THREE.Group; detail: THREE.Group; lod: THREE.LOD | null; plots: Map<number, PlotEntry>;
  ground: THREE.Mesh | null; ring: THREE.Mesh | null; tier: number; flagTex: THREE.Texture;
  markers: Map<number, THREE.Mesh>; walkers: Walker[]; pos: THREE.Vector3;
}
interface Walker { obj: THREE.Object3D; cx: number; cz: number; r: number; tx: number; tz: number; speed: number; ph: number; kind: string; idx: number; kid: number }

function flagTexture(color: number, emoji: string) {
  const c = document.createElement("canvas"); c.width = 96; c.height = 64;
  const x = c.getContext("2d")!;
  x.fillStyle = "#" + new THREE.Color(color).getHexString(); x.fillRect(0, 0, 96, 64);
  x.fillStyle = "rgba(255,255,255,0.25)"; x.fillRect(0, 0, 96, 10); x.fillRect(0, 54, 96, 10);
  x.font = "34px sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(emoji, 48, 33);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function noiseTex(base: string, spots: string[], size = 256, n = 1400, rep = 1) {
  const c = document.createElement("canvas"); c.width = c.height = size;
  const x = c.getContext("2d")!;
  x.fillStyle = base; x.fillRect(0, 0, size, size);
  const r = srand(7);
  for (let i = 0; i < n; i++) { x.fillStyle = spots[Math.floor(r() * spots.length)]; const s = 2 + r() * 6; x.globalAlpha = 0.25 + r() * 0.4; x.fillRect(r() * size, r() * size, s, s); }
  x.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class World {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera: THREE.PerspectiveCamera;
  canvas: HTMLCanvasElement;
  quality: Quality;
  auto = false;
  mode: "menu" | "play" = "menu";
  onPick: (p: Pick) => void = () => {};
  onFps: (fps: number) => void = () => {};
  onQuality: (q: Quality) => void = () => {};
  private cam = { tx: 0, tz: 64, dist: 46, yaw: 0, gtx: 0, gtz: 64, gdist: 46, gyaw: 0 };
  private PITCH = 0.95;
  private kv: KView[] = [];
  private sun: THREE.DirectionalLight;
  private hemi: THREE.HemisphereLight;
  private timeU = { value: 0 };
  private raycaster = new THREE.Raycaster();
  private pickables: THREE.Object3D[] = [];
  private markerMats: Record<string, THREE.MeshBasicMaterial>;
  private selRing: THREE.Mesh;
  private selected: number | null = null;
  private hover: number | null = null;
  private water: THREE.Texture;
  private flagMeshes: THREE.Object3D[] = [];
  private spinners: THREE.Object3D[] = [];
  private animDirty = true;
  private trunk!: THREE.InstancedMesh;
  private foliage!: THREE.InstancedMesh;
  private treeCount = 0;
  private maxTrees = 0;
  private clouds: THREE.Group[] = [];
  private siteViews: { ring: THREE.Mesh; flag: THREE.Mesh; owner: number }[] = [];
  private walkers: Walker[] = [];
  private raf = 0;
  private last = 0;
  private fpsAcc = 0; private fpsN = 0; private lowStreak = 0; private warm = 0;
  private ro: ResizeObserver;
  private ptrs = new Map<number, { x: number; y: number }>();
  private dragMoved = 0; private downPos = { x: 0, y: 0 };
  private pinch = { d: 0, a: 0 };
  private keys = new Set<string>();
  private disposed = false;
  private synced = false;
  private player: THREE.Color;
  private cleanup: (() => void)[] = [];

  constructor(canvas: HTMLCanvasElement, quality: Quality, auto: boolean) {
    this.canvas = canvas; this.quality = quality; this.auto = auto;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: quality !== "low", powerPreference: "high-performance" });
    this.camera = new THREE.PerspectiveCamera(42, 1, 1, 700);
    this.player = new THREE.Color(KINGDOMS[0].color);
    this.scene.background = new THREE.Color(0xa9d8f5);
    this.scene.fog = new THREE.Fog(0xc4e3f6, 140, 430);
    this.hemi = new THREE.HemisphereLight(0xdcefff, 0x6c8c4c, 1.15);
    this.sun = new THREE.DirectionalLight(0xfff0d0, 2.3);
    this.sun.shadow.camera.left = -48; this.sun.shadow.camera.right = 48; this.sun.shadow.camera.top = 48; this.sun.shadow.camera.bottom = -48;
    this.sun.shadow.camera.near = 5; this.sun.shadow.camera.far = 200; this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.05;
    this.scene.add(this.hemi, this.sun, this.sun.target);
    this.markerMats = {
      free: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.22, depthWrite: false }),
      locked: new THREE.MeshBasicMaterial({ color: 0x223322, transparent: true, opacity: 0.07, depthWrite: false }),
      hover: new THREE.MeshBasicMaterial({ color: 0xfff2a8, transparent: true, opacity: 0.5, depthWrite: false }),
    };
    this.selRing = new THREE.Mesh(new THREE.RingGeometry(2.05, 2.3, 4, 1, Math.PI / 4), new THREE.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false }));
    this.selRing.rotation.x = -Math.PI / 2; this.selRing.visible = false;
    this.scene.add(this.selRing);
    this.water = noiseTex("#3d9be0", ["#7cc4f4", "#b5e1fb", "#2a7fc4"], 256, 500, 1);
    this.buildTerrain();
    this.buildKingdoms();
    this.buildSites();
    this.buildTrees();
    this.buildClouds();
    this.applyQuality();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas.parentElement ?? canvas);
    this.bindInput();
    this.resize();
    this.last = performance.now();
    this.loop = this.loop.bind(this);
    this.raf = requestAnimationFrame(this.loop);
  }

  // ------------------------------------------------ settings
  setQuality(q: Quality) { this.quality = q; this.applyQuality(); }
  private applyQuality() {
    const s = QSET[this.quality];
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, s.pr));
    const on = s.shadow > 0;
    this.renderer.shadowMap.enabled = on;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.sun.castShadow = on;
    if (on) { this.sun.shadow.mapSize.set(s.shadow, s.shadow); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; }
    this.scene.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m && !Array.isArray(m)) m.needsUpdate = true; });
    this.treeCount = Math.min(this.maxTrees, s.trees + (this.quality === 'high' ? 200 : 0));
    this.trunk.count = this.treeCount; this.foliage.count = this.treeCount;
    this.foliage.castShadow = this.quality === "high";
    this.clouds.forEach((c, i) => (c.visible = i < s.clouds));
    this.resize();
  }
  setMode(m: "menu" | "play") {
    this.mode = m;
    const TAU = Math.PI * 2;
    if (m === "play") {
      let y = ((this.cam.yaw % TAU) + TAU) % TAU; if (y > Math.PI) y -= TAU;
      this.cam.yaw = y; this.cam.gyaw = 0; this.cam.gdist = 40; this.focus(0, 64);
    } else { this.cam.gyaw = this.cam.yaw; }
    this.ptrs.clear();
  }
  focus(x: number, z: number, dist?: number) { this.cam.gtx = x; this.cam.gtz = z; if (dist) this.cam.gdist = dist; }
  setSelected(p: number | null) { this.selected = p; }
  resize() {
    const p = this.canvas.parentElement ?? this.canvas;
    const w = Math.max(1, p.clientWidth), h = Math.max(1, p.clientHeight);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  // ------------------------------------------------ terrain
  private buildTerrain() {
    const gt = noiseTex("#6aaa4c", ["#5d9b42", "#78b858", "#82c060", "#4f8f3a"], 256, 2500, 120);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshStandardMaterial({ map: gt, roughness: 1 }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
    this.scene.add(ground);
    // river (closed diamond around the Crown Plains)
    const pts: THREE.Vector3[] = [];
    const V = [[32, 0], [0, 32], [-32, 0], [0, -32]];
    for (let i = 0; i < 48; i++) {
      const f = (i / 48) * 4, s = Math.floor(f), t = f - s;
      const a = V[s % 4], b = V[(s + 1) % 4];
      let x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
      const w = Math.sin((i / 48) * Math.PI * 2 * 6) * 1.8, l = Math.hypot(x, z) || 1;
      x += (x / l) * w; z += (z / l) * w;
      pts.push(new THREE.Vector3(x, 0, z));
    }
    const curve = new THREE.CatmullRomCurve3(pts, true, "catmullrom", 0.5);
    const ribbon = (width: number, y: number, mat3: THREE.Material, uvRep: number) => {
      const N = 220, pos: number[] = [], uv: number[] = [], idx: number[] = [];
      for (let i = 0; i <= N; i++) {
        const t = (i / N) % 1, p = curve.getPointAt(t), tg = curve.getTangentAt(t);
        const nx = -tg.z, nz = tg.x;
        pos.push(p.x + nx * width / 2, y, p.z + nz * width / 2, p.x - nx * width / 2, y, p.z - nz * width / 2);
        uv.push((i / N) * uvRep, 0, (i / N) * uvRep, 1);
        if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      const m = new THREE.Mesh(g, mat3); m.receiveShadow = true; this.scene.add(m);
    };
    ribbon(7, 0.03, new THREE.MeshStandardMaterial({ color: 0xd8c796, roughness: 1 }), 20);
    this.water.repeat.set(1, 1);
    ribbon(5, 0.08, new THREE.MeshStandardMaterial({ map: this.water, roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.93 }), 28);
    // roads + bridges
    const roadMat = new THREE.MeshStandardMaterial({ color: 0xc7ad7c, roughness: 1 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.9 });
    for (let i = 0; i <= 7; i++) {
      const [px, pz] = KINGDOMS[i].pos, l = Math.hypot(px, pz), dx = -px / l, dz = -pz / l;
      const start = l - 17, end = 10, len = start - end;
      const mid = (start + end) / 2;
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.05, len), roadMat);
      m.position.set(px + dx * (l - mid), 0.03, pz + dz * (l - mid)); m.rotation.y = Math.atan2(dx, dz); m.receiveShadow = true;
      this.scene.add(m);
      const diag = Math.abs(px) > 1 && Math.abs(pz) > 1, dd = diag ? 16 : 32, br = new THREE.Group();
      const deck = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.22, 9), woodMat); deck.position.y = 0.2; deck.castShadow = true; deck.receiveShadow = true; br.add(deck);
      [-1.1, 1.1].forEach((x) => { const r = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.4, 9), woodMat); r.position.set(x, 0.5, 0); br.add(r); });
      const sx = Math.sign(px), sz = Math.sign(pz);
      br.position.set(diag ? sx * dd : px === 0 ? 0 : sx * dd, 0, diag ? sz * dd : pz === 0 ? 0 : sz * dd);
      br.rotation.y = Math.atan2(dx, dz);
      this.scene.add(br);
    }
    // mountains
    const r = srand(99);
    const mm = new THREE.MeshStandardMaterial({ color: 0x8a8578, flatShading: true, roughness: 1 });
    const sm = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, flatShading: true, roughness: 0.8 });
    for (let i = 0; i < 46; i++) {
      const a = (i / 46) * Math.PI * 2 + r() * 0.1, d = 175 + r() * 80, h = 30 + r() * 45, w = 28 + r() * 28;
      const m = new THREE.Mesh(new THREE.ConeGeometry(w, h, 6 + Math.floor(r() * 3)), mm);
      m.position.set(Math.cos(a) * d, h / 2 - 1, Math.sin(a) * d); m.rotation.y = r() * 3;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(w * 0.34, h * 0.32, 6), sm);
      cap.position.set(m.position.x, h * 0.84 - 1, m.position.z);
      this.scene.add(m, cap);
    }
    // iron hills rocks
    const rockM = new THREE.MeshStandardMaterial({ color: 0x8f8a80, flatShading: true });
    for (let i = 0; i < 9; i++) {
      const rk = new THREE.Mesh(new THREE.DodecahedronGeometry(1.2 + r() * 1.6), rockM);
      rk.position.set(32 + (r() - 0.5) * 16, 0.6, -32 + (r() - 0.5) * 16); rk.castShadow = true; rk.scale.y = 0.7;
      this.scene.add(rk);
    }
  }
  private buildTrees() {
    const trunkG = new THREE.CylinderGeometry(0.1, 0.16, 0.8, 5); trunkG.translate(0, 0.4, 0);
    const c1 = new THREE.ConeGeometry(0.75, 1.3, 7); c1.translate(0, 1.2, 0);
    const c2 = new THREE.ConeGeometry(0.55, 1.0, 7); c2.translate(0, 1.95, 0);
    const foliG = mergeGeometries([c1, c2])!;
    const fm = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.9 });
    fm.onBeforeCompile = (s) => {
      s.uniforms.uTime = this.timeU;
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uTime;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat ph = instanceMatrix[3].x*0.35 + instanceMatrix[3].z*0.35;\ntransformed.x += sin(uTime*1.6+ph)*0.07*position.y;\ntransformed.z += cos(uTime*1.3+ph)*0.05*position.y;\n#endif");
    };
    const MAX = 1000;
    this.trunk = new THREE.InstancedMesh(trunkG, mat(0x6b4a2a), MAX);
    this.foliage = new THREE.InstancedMesh(foliG, fm, MAX);
    const r = srand(2024), m4 = new THREE.Matrix4(), col = new THREE.Color();
    const segs: [number, number, number, number][] = KINGDOMS.slice(1).map((k) => { const l = Math.hypot(k.pos[0], k.pos[1]); return [k.pos[0], k.pos[1], -k.pos[0] / l, -k.pos[1] / l]; });
    segs.push(...[[0, 64, 0, -1]] as [number, number, number, number][]);
    let n = 0, guard = 0;
    const place = (x: number, z: number, s: number) => {
      m4.compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6), new THREE.Vector3(s, s * (0.85 + r() * 0.4), s));
      this.trunk.setMatrixAt(n, m4); this.foliage.setMatrixAt(n, m4);
      col.setHSL(0.27 + r() * 0.07, 0.5 + r() * 0.2, 0.28 + r() * 0.12); this.foliage.setColorAt(n, col);
      n++;
    };
    const FOREST = 200;
    while (n < MAX - FOREST && guard++ < 30000) {
      const x = (r() - 0.5) * 320, z = (r() - 0.5) * 320;
      if (KINGDOMS.some((k) => Math.hypot(x - k.pos[0], z - k.pos[1]) < 21)) continue;
      if (SITES.some((s) => Math.hypot(x - s.pos[0], z - s.pos[1]) < 12)) continue;
      if (Math.abs(Math.abs(x) + Math.abs(z) - 32) < 8 && Math.abs(x) + Math.abs(z) < 60) continue;
      let onRoad = false;
      for (const [sx, sz, dx, dz] of segs) { const px = x - sx, pz = z - sz, t = px * dx + pz * dz, perp = Math.abs(px * dz - pz * dx); if (t > 0 && t < 80 && perp < 3.2) { onRoad = true; break; } }
      if (onRoad) continue;
      place(x, z, 0.7 + r() * 0.9);
    }
    for (let i = 0; i < FOREST; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 11; place(-32 + Math.cos(a) * d, -32 + Math.sin(a) * d, 0.9 + r() * 0.6); }
    this.maxTrees = n;
    this.trunk.instanceMatrix.needsUpdate = true; this.foliage.instanceMatrix.needsUpdate = true;
    if (this.foliage.instanceColor) this.foliage.instanceColor.needsUpdate = true;
    this.trunk.frustumCulled = false; this.foliage.frustumCulled = false;
    this.trunk.castShadow = false;
    this.scene.add(this.trunk, this.foliage);
  }
  private buildClouds() {
    const r = srand(5), cm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, fog: false });
    for (let i = 0; i < 12; i++) {
      const g = new THREE.Group();
      for (let j = 0; j < 4; j++) { const s = new THREE.Mesh(new THREE.SphereGeometry(5 + r() * 5, 7, 5), cm); s.position.set(j * 7 - 10, r() * 2, r() * 5); s.scale.y = 0.55; g.add(s); }
      g.position.set((r() - 0.5) * 360, 70 + r() * 30, (r() - 0.5) * 360);
      this.scene.add(g); this.clouds.push(g);
    }
  }

  // ------------------------------------------------ kingdoms / sites
  private buildKingdoms() {
    for (const kd of KINGDOMS) {
      const root = new THREE.Group();
      root.position.set(kd.pos[0], 0, kd.pos[1]);
      const detail = new THREE.Group();
      let lod: THREE.LOD | null = null;
      if (kd.id === 0) root.add(detail);
      else {
        lod = new THREE.LOD();
        lod.addLevel(detail, 0);
        const low = new THREE.Group(), st = STYLES[kd.style];
        const castle = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 3), mat(st.wall)); castle.position.y = 1.5; low.add(castle);
        const top = new THREE.Mesh(new THREE.ConeGeometry(2.4, 2, 6), mat(st.roof)); top.position.y = 4; low.add(top);
        for (let i = 0; i < 9; i++) { const a = i * 0.7, d = 6 + (i % 3) * 2.5; const h = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.2, 1.7), mat(st.wall)); h.position.set(Math.cos(a) * d, 0.6, Math.sin(a) * d); const hr = new THREE.Mesh(new THREE.ConeGeometry(1.4, 1, 4), mat(st.roof)); hr.position.set(h.position.x, 1.6, h.position.z); hr.rotation.y = Math.PI / 4; low.add(h, hr); }
        const fl = new THREE.Mesh(new THREE.BoxGeometry(0.15, 4, 0.15), mat(kd.color)); fl.position.set(0, 6, 0); low.add(fl);
        lod.addLevel(low, 130);
        root.add(lod);
      }
      this.scene.add(root);
      const v: KView = { id: kd.id, root, detail, lod, plots: new Map(), ground: null, ring: null, tier: 0, flagTex: flagTexture(kd.color, kd.emoji), markers: new Map(), walkers: [], pos: root.position };
      this.kv.push(v);
      // walkers
      const nCit = kd.id === 0 ? 14 : 3;
      for (let i = 0; i < nCit; i++) this.addWalker(v, "citizen", i);
      for (let i = 0; i < 3; i++) this.addWalker(v, "sheep", i);
      if (kd.id === 0) {
        for (let i = 0; i < 49; i++) {
          if (i === CASTLE_PLOT) continue;
          const m = new THREE.Mesh(new THREE.PlaneGeometry(PLOT_SP * 0.92, PLOT_SP * 0.92), this.markerMats.locked);
          m.rotation.x = -Math.PI / 2; m.position.set(plotGX(i) * PLOT_SP, 0.07, plotGZ(i) * PLOT_SP);
          m.userData.pick = { kind: "plot", plot: i } as Pick; m.renderOrder = 2;
          root.add(m); v.markers.set(i, m); this.pickables.push(m);
        }
        const cp = new THREE.Mesh(new THREE.PlaneGeometry(PLOT_SP, PLOT_SP), new THREE.MeshBasicMaterial({ visible: false }));
        cp.rotation.x = -Math.PI / 2; cp.position.set(0, 0.09, 0); cp.userData.pick = { kind: "plot", plot: CASTLE_PLOT } as Pick;
        root.add(cp); this.pickables.push(cp);
      } else {
        const pk = new THREE.Mesh(new THREE.CylinderGeometry(15, 15, 0.3, 16), new THREE.MeshBasicMaterial({ visible: false }));
        pk.position.y = 0.1; pk.userData.pick = { kind: "kingdom", id: kd.id } as Pick;
        root.add(pk); this.pickables.push(pk);
      }
    }
  }
  private addWalker(v: KView, kind: "citizen" | "sheep" | "deer", idx: number, cx = 0, cz = 0, r = 6) {
    const cols = [0xc0392b, 0x2980b9, 0x27ae60, 0xf39c12, 0x8e44ad, 0x16a085];
    const obj = makeWalker(kind, kind === "citizen" ? cols[(idx + v.id) % cols.length] : 0);
    const a = Math.random() * 6.28, d = Math.random() * r;
    obj.position.set(cx + Math.cos(a) * d, 0, cz + Math.sin(a) * d);
    obj.visible = kind !== "citizen" || idx < 3;
    const w: Walker = { obj, cx, cz, r, tx: obj.position.x, tz: obj.position.z, speed: kind === "citizen" ? 0.9 + Math.random() * 0.4 : 0.35, ph: Math.random() * 6, kind, idx, kid: v.id };
    v.detail.add(obj);
    if (v.id !== 99) v.walkers.push(w);
    this.walkers.push(w);
  }
  private buildSites() {
    SITES.forEach((s) => {
      const root = new THREE.Group(); root.position.set(s.pos[0], 0, s.pos[1]);
      const disc = new THREE.Mesh(new THREE.CircleGeometry(9, 32), new THREE.MeshStandardMaterial({ color: s.kind === "mine" ? 0x9d9a88 : s.kind === "farm" ? 0xb9c860 : 0x84c25c, roughness: 1 }));
      disc.rotation.x = -Math.PI / 2; disc.position.y = 0.02; disc.receiveShadow = true; root.add(disc);
      const ring = new THREE.Mesh(new THREE.RingGeometry(8.6, 9.1, 40), new THREE.MeshBasicMaterial({ color: 0x888888, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; root.add(ring);
      const g = new THREE.Group(); root.add(g);
      const rr = srand(s.id + 11);
      if (s.kind === "forest") { for (let i = 0; i < 12; i++) { const t = makeTree(1.6 + rr()); const a = rr() * 6.28, d = 3 + rr() * 5; t.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); g.add(t); } }
      if (s.kind === "mine") { for (let i = 0; i < 6; i++) { const rk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.8 + rr()), mat(0x77736a)); const a = rr() * 6.28, d = 3 + rr() * 4.5; rk.position.set(Math.cos(a) * d, 0.5, Math.sin(a) * d); rk.castShadow = true; g.add(rk); }
        const hut = buildBuilding("quarry", 3, { style: STYLES[0], accent: 0x777777 }); hut.position.set(-2, 0, 2); g.add(hut); }
      if (s.kind === "farm") { for (let i = 0; i < 9; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.5, 1.3), mat(i % 2 ? 0xe5c13a : 0xf0d24a)); const a = i * 0.7, d = 3 + (i % 3) * 1.6; f.position.set(Math.cos(a) * d, 0.25, Math.sin(a) * d); g.add(f); }
        const b = buildBuilding("farm", 3, { style: STYLES[0], accent: 0x777777 }); b.position.set(2, 0, -2); g.add(b); }
      if (s.kind === "lake") { const p = new THREE.Mesh(new THREE.CylinderGeometry(5, 5.2, 0.1, 20), new THREE.MeshStandardMaterial({ color: 0x4aa8ea, roughness: 0.2, metalness: 0.1 })); p.position.y = 0.08; g.add(p);
        const d = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.15, 5), mat(0x8b5a2b)); d.position.set(0, 0.2, 5.2); g.add(d);
        for (let i = 0; i < 5; i++) { const t = makeTree(1.2); const a = 3.6 + i * 0.5; t.position.set(Math.cos(a) * 7, 0, Math.sin(a) * 7); g.add(t); } }
      if (s.kind === "plains") { for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28; const c = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 2.2, 8), mat(0xefe9d8)); c.position.set(Math.cos(a) * 4.5, 1.1, Math.sin(a) * 4.5); c.castShadow = true; g.add(c); }
        const alt = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.6, 0.5, 8), mat(0xd8d2c0)); alt.position.y = 0.3; g.add(alt);
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.5), mat(0xf1c40f, 0x886600)); gem.position.y = 1.5; gem.userData.spin = { speed: 1.2, axis: "y" }; g.add(gem); }
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.2, 6), mat(0x6b5030)); pole.position.set(0, 1.6, 0); g.add(pole);
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.8, 6, 2), new THREE.MeshBasicMaterial({ color: 0x999999, side: THREE.DoubleSide }));
      fl.position.set(0.6, 2.8, 0); fl.userData.flag = true; g.add(fl);
      const pk = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 0.3, 16), new THREE.MeshBasicMaterial({ visible: false }));
      pk.position.y = 0.1; pk.userData.pick = { kind: "site", id: s.id } as Pick; root.add(pk); this.pickables.push(pk);
      this.scene.add(root);
      this.siteViews.push({ ring, flag: fl, owner: -2 });
      if (s.kind === "forest") { const kv = this.kv[0]; for (let i = 0; i < 5; i++) { const dummy = { ...kv, detail: root, id: 99 } as KView; this.addWalker(dummy, "deer", i, 0, 0, 6); } }
    });
    this.animDirty = true;
  }

  // ------------------------------------------------ sync with game state
  sync(g: Game) {
    for (const kv of this.kv) {
      const k = g.k[kv.id], st = STYLES[KINGDOMS[kv.id].style], accent = KINGDOMS[kv.id].color;
      const seen = new Set<number>();
      for (const key in k.plots) {
        const i = Number(key), pl = k.plots[i], sig = `${pl.type}:${pl.level}`;
        seen.add(i);
        const ex = kv.plots.get(i);
        if (ex && ex.sig === sig) continue;
        if (ex) this.disposeObj(ex.obj);
        const obj = buildBuilding(pl.type, pl.level, { style: st, accent, flagTex: kv.flagTex });
        obj.position.set(plotGX(i) * PLOT_SP, 0, plotGZ(i) * PLOT_SP);
        obj.userData.pickPlot = i;
        if (pl.type === "road" || pl.type === "garden" || pl.type === "fountain") obj.rotation.y = 0; else obj.rotation.y = ((i * 7) % 3 - 1) * 0.12;
        const t = this.synced ? 0 : 1;
        obj.scale.setScalar(t === 0 ? 0.01 : 1);
        kv.detail.add(obj);
        kv.plots.set(i, { sig, obj, t });
        this.animDirty = true;
      }
      for (const [i, e] of kv.plots) if (!seen.has(i)) { this.disposeObj(e.obj); kv.plots.delete(i); this.animDirty = true; }
      if (kv.tier !== k.tier) this.setTerritory(kv, k.tier, accent);
      if (kv.id === 0) {
        for (const [i, m] of kv.markers) {
          const occupied = !!k.plots[i], unlocked = plotTier(i) <= k.tier;
          m.visible = !occupied;
          m.material = unlocked ? (this.hover === i ? this.markerMats.hover : this.markerMats.free) : this.markerMats.locked;
        }
      }
      const pop = Math.floor(k.pop);
      if (kv.id === 0) { const n = Math.max(2, Math.min(14, Math.floor(pop / 3))); kv.walkers.forEach((w) => { if (w.kind === "citizen") w.obj.visible = w.idx < n; }); }
      // citizens roam between building plots
      const plotList = [...kv.plots.keys()];
      kv.walkers.forEach((w) => { if (w.kind === "citizen" && plotList.length) { w.r = TERRITORY_R[k.tier] * 0.8; } });
    }
    g.sites.forEach((s, i) => {
      const sv = this.siteViews[i];
      if (sv.owner === s.owner) return;
      sv.owner = s.owner;
      const c = s.owner < 0 ? 0x999999 : KINGDOMS[s.owner].color;
      (sv.ring.material as THREE.MeshBasicMaterial).color.setHex(c);
      (sv.flag.material as THREE.MeshBasicMaterial).color.setHex(c);
    });
    this.synced = true;
  }
  private setTerritory(kv: KView, tier: number, color: number) {
    kv.tier = tier;
    if (kv.ground) { kv.root.remove(kv.ground); kv.ground.geometry.dispose(); }
    if (kv.ring) { kv.root.remove(kv.ring); kv.ring.geometry.dispose(); }
    const r = TERRITORY_R[tier];
    kv.ground = new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshStandardMaterial({ color: 0x8ccb64, roughness: 1 }));
    kv.ground.rotation.x = -Math.PI / 2; kv.ground.position.y = 0.025; kv.ground.receiveShadow = true;
    kv.ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.35, r, 56), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
    kv.ring.rotation.x = -Math.PI / 2; kv.ring.position.y = 0.06;
    kv.root.add(kv.ground, kv.ring);
  }
  private disposeObj(o: THREE.Object3D) {
    o.parent?.remove(o);
    o.traverse((c) => { if (c.userData.flag) { const m = c as THREE.Mesh; m.geometry.dispose(); (m.material as THREE.Material).dispose(); } });
  }

  // ------------------------------------------------ input
  private bindInput() {
    const c = this.canvas;
    const down = (e: PointerEvent) => {
      if (this.mode !== "play") return;
      c.setPointerCapture(e.pointerId);
      this.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.ptrs.size === 1) { this.dragMoved = 0; this.downPos = { x: e.clientX, y: e.clientY }; }
      if (this.ptrs.size === 2) { const [a, b] = [...this.ptrs.values()]; this.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), a: Math.atan2(b.y - a.y, b.x - a.x) }; this.dragMoved = 99; }
    };
    const move = (e: PointerEvent) => {
      if (this.mode !== "play") return;
      const p = this.ptrs.get(e.pointerId);
      if (!p) { if (e.pointerType === "mouse") this.updateHover(e); return; }
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      if (this.ptrs.size === 1) {
        this.dragMoved += Math.abs(dx) + Math.abs(dy);
        if (this.dragMoved > 8) this.pan(dx, dy);
      } else if (this.ptrs.size === 2) {
        const [a, b] = [...this.ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y), an = Math.atan2(b.y - a.y, b.x - a.x);
        if (this.pinch.d > 0) this.cam.gdist = Math.max(14, Math.min(130, this.cam.gdist * (this.pinch.d / d)));
        let da = an - this.pinch.a; if (da > Math.PI) da -= Math.PI * 2; if (da < -Math.PI) da += Math.PI * 2;
        this.cam.gyaw -= da; this.pinch = { d, a: an };
      }
    };
    const up = (e: PointerEvent) => {
      if (this.mode !== "play") return;
      const had = this.ptrs.has(e.pointerId);
      this.ptrs.delete(e.pointerId);
      if (had && this.ptrs.size === 0 && this.dragMoved <= 8) this.doPick(e.clientX, e.clientY);
    };
    const wheel = (e: WheelEvent) => { if (this.mode !== "play") return; e.preventDefault(); this.cam.gdist = Math.max(14, Math.min(130, this.cam.gdist * Math.exp(e.deltaY * 0.0012))); };
    const kd = (e: KeyboardEvent) => { const t = e.target as HTMLElement; if (t && /INPUT|TEXTAREA|SELECT/.test(t.tagName)) return; this.keys.add(e.key.toLowerCase()); };
    const ku = (e: KeyboardEvent) => this.keys.delete(e.key.toLowerCase());
    c.addEventListener("pointerdown", down); c.addEventListener("pointermove", move); c.addEventListener("pointerup", up); c.addEventListener("pointercancel", up);
    c.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("keydown", kd); window.addEventListener("keyup", ku);
    this.cleanup.push(() => { c.removeEventListener("pointerdown", down); c.removeEventListener("pointermove", move); c.removeEventListener("pointerup", up); c.removeEventListener("pointercancel", up); c.removeEventListener("wheel", wheel); window.removeEventListener("keydown", kd); window.removeEventListener("keyup", ku); });
  }
  private pan(dx: number, dy: number) {
    const k = this.cam.dist * 0.0017, y = this.cam.yaw;
    const rx = Math.cos(y), rz = -Math.sin(y), fx = -Math.sin(y), fz = -Math.cos(y);
    this.cam.gtx = Math.max(-140, Math.min(140, this.cam.gtx - rx * dx * k + fx * dy * k * 1.3));
    this.cam.gtz = Math.max(-140, Math.min(140, this.cam.gtz - rz * dx * k + fz * dy * k * 1.3));
  }
  private ray(cx: number, cy: number): Pick {
    const r = this.canvas.getBoundingClientRect();
    this.raycaster.setFromCamera(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), this.camera);
    const targets: THREE.Object3D[] = [...this.pickables];
    for (const e of this.kv[0].plots.values()) targets.push(e.obj);
    const hits = this.raycaster.intersectObjects(targets, true);
    for (const h of hits) {
      let o: THREE.Object3D | null = h.object;
      while (o) {
        if (o.userData.pick) return o.userData.pick as Pick;
        if (o.userData.pickPlot !== undefined) return { kind: "plot", plot: o.userData.pickPlot as number };
        o = o.parent;
      }
    }
    return null;
  }
  private doPick(cx: number, cy: number) { this.onPick(this.ray(cx, cy)); }
  private updateHover(e: PointerEvent) {
    const p = this.ray(e.clientX, e.clientY);
    const h = p && p.kind === "plot" ? p.plot : null;
    if (h !== this.hover) {
      const prev = this.hover; this.hover = h;
      const k = this.kv[0];
      [prev, h].forEach((i) => { if (i === null) return; const m = k.markers.get(i); if (m && m.visible && m.material !== this.markerMats.locked) m.material = i === this.hover ? this.markerMats.hover : this.markerMats.free; });
      this.canvas.style.cursor = p ? "pointer" : "grab";
    }
  }

  // ------------------------------------------------ loop
  private loop(now: number) {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    this.update(dt, now / 1000);
    this.renderer.render(this.scene, this.camera);
    // fps
    this.fpsAcc += dt; this.fpsN++;
    if (this.fpsAcc >= 1) {
      const fps = this.fpsN / this.fpsAcc; this.fpsAcc = 0; this.fpsN = 0;
      this.onFps(fps);
      this.warm++;
      if (this.auto && this.warm > 3) {
        if (fps < 24) this.lowStreak++; else this.lowStreak = 0;
        if (this.lowStreak >= 3 && this.quality !== "low") { this.quality = this.quality === "high" ? "medium" : "low"; this.lowStreak = 0; this.applyQuality(); this.onQuality(this.quality); }
      }
    }
  }
  private update(dt: number, time: number) {
    this.timeU.value = time;
    const c = this.cam;
    if (this.mode === "menu") {
      c.gyaw += dt * 0.07; c.yaw = c.gyaw;
      c.tx = 0 + Math.sin(time * 0.1) * 6; c.tz = 62 + Math.cos(time * 0.08) * 4; c.dist = 62 + Math.sin(time * 0.12) * 6;
    } else {
      const sp = c.dist * 0.9 * dt, k = this.keys;
      const f = (k.has("w") || k.has("arrowup") ? 1 : 0) - (k.has("s") || k.has("arrowdown") ? 1 : 0), s = (k.has("d") || k.has("arrowright") ? 1 : 0) - (k.has("a") || k.has("arrowleft") ? 1 : 0);
      if (f || s) {
        c.gtx = Math.max(-140, Math.min(140, c.gtx + (Math.cos(c.yaw) * s - Math.sin(c.yaw) * f) * sp));
        c.gtz = Math.max(-140, Math.min(140, c.gtz + (-Math.sin(c.yaw) * s - Math.cos(c.yaw) * f) * sp));
      }
      if (k.has("q")) c.gyaw -= dt * 1.4; if (k.has("e")) c.gyaw += dt * 1.4;
      if (k.has("+") || k.has("=") || k.has("z")) c.gdist = Math.max(14, c.gdist * (1 - dt * 1.2));
      if (k.has("-") || k.has("_") || k.has("x")) c.gdist = Math.min(130, c.gdist * (1 + dt * 1.2));
      const l = Math.min(1, dt * 9);
      c.tx += (c.gtx - c.tx) * l; c.tz += (c.gtz - c.tz) * l; c.dist += (c.gdist - c.dist) * l; c.yaw += (c.gyaw - c.yaw) * l;
    }
    const cp = Math.cos(this.PITCH), sp2 = Math.sin(this.PITCH);
    this.camera.position.set(c.tx + Math.sin(c.yaw) * cp * c.dist, sp2 * c.dist, c.tz + Math.cos(c.yaw) * cp * c.dist);
    this.camera.lookAt(c.tx, 0, c.tz);
    this.sun.position.set(c.tx + 38, 62, c.tz + 26); this.sun.target.position.set(c.tx, 0, c.tz);
    this.sun.shadow.camera.left = this.sun.shadow.camera.bottom = -Math.max(30, c.dist * 0.9); this.sun.shadow.camera.right = this.sun.shadow.camera.top = Math.max(30, c.dist * 0.9);
    this.sun.shadow.camera.updateProjectionMatrix();
    (this.water as THREE.Texture).offset.x -= dt * 0.04;
    // selection ring
    if (this.selected !== null && this.mode === "play") {
      const k = this.kv[0];
      this.selRing.visible = true;
      this.selRing.position.set(k.pos.x + plotGX(this.selected) * PLOT_SP, 0.12, k.pos.z + plotGZ(this.selected) * PLOT_SP);
      this.selRing.scale.setScalar(1 + Math.sin(time * 5) * 0.04);
    } else this.selRing.visible = false;
    // anim list
    if (this.animDirty) {
      this.animDirty = false; this.flagMeshes = []; this.spinners = [];
      this.scene.traverse((o) => { if (o.userData.flag) { const m = o as THREE.Mesh; if (!m.userData.base) m.userData.base = (m.geometry.attributes.position.array as Float32Array).slice(); this.flagMeshes.push(o); } if (o.userData.spin) this.spinners.push(o); });
    }
    for (const o of this.spinners) { const s = o.userData.spin as { speed: number; axis: "x" | "y" | "z" }; o.rotation[s.axis] += dt * s.speed; }
    for (const f of this.flagMeshes) {
      const m = f as THREE.Mesh, pos = m.geometry.attributes.position, base = m.userData.base as Float32Array;
      for (let i = 0; i < pos.count; i++) { const x = base[i * 3]; pos.setZ(i, Math.sin(time * 4 + x * 7) * 0.07 * (x + 0.6)); }
      pos.needsUpdate = true;
    }
    // build-in animation
    for (const kv of this.kv) {
      for (const e of kv.plots.values()) if (e.t < 1) { e.t = Math.min(1, e.t + dt * 2.2); e.obj.scale.setScalar(Math.max(0.01, easeBack(e.t))); }
      const near = kv.id === 0 || !kv.lod || kv.lod.getCurrentLevel() === 0;
      if (!near) continue;
      for (const w of kv.walkers) if (w.kind !== "deer") this.moveWalker(w, kv, dt, time);
    }
    for (const w of this.walkers) if (w.kind === "deer") this.moveWalker(w, null, dt, time);
    // clouds
    if (this.quality !== "low") for (const cl of this.clouds) if (cl.visible) { cl.position.x += dt * 1.5; if (cl.position.x > 200) cl.position.x = -200; }
  }
  private moveWalker(w: Walker, kv: KView | null, dt: number, time: number) {
    if (!w.obj.visible) return;
    const p = w.obj.position, dx = w.tx - p.x, dz = w.tz - p.z, d = Math.hypot(dx, dz);
    if (d < 0.15) {
      if (Math.random() < 0.02 || d < 0.05) {
        if (w.kind === "citizen" && kv && kv.plots.size) {
          const keys = [...kv.plots.keys()], i = keys[Math.floor(Math.random() * keys.length)];
          w.tx = plotGX(i) * PLOT_SP + (Math.random() - 0.5) * 1.6; w.tz = plotGZ(i) * PLOT_SP + 1.8;
        } else { const a = Math.random() * 6.28, r = Math.random() * w.r; w.tx = w.cx + Math.cos(a) * r; w.tz = w.cz + Math.sin(a) * r; if (w.kind === "sheep" && kv) { const rr = 5 + Math.random() * 3.5; w.tx = Math.cos(a) * rr; w.tz = Math.sin(a) * rr; } }
      }
    } else {
      p.x += (dx / d) * w.speed * dt; p.z += (dz / d) * w.speed * dt;
      w.obj.rotation.y = w.kind === "citizen" ? Math.atan2(dx, dz) : Math.atan2(-dz, dx);
      p.y = Math.abs(Math.sin(time * 8 + w.ph)) * 0.04;
    }
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.cleanup.forEach((f) => f());
    this.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) m.geometry.dispose(); });
    this.renderer.dispose();
  }
}
