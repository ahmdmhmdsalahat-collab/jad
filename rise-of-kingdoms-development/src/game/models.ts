import * as THREE from "three";
import type { BType, Style } from "./data";

const geos = new Map<string, THREE.BufferGeometry>();
function geo(key: string, make: () => THREE.BufferGeometry) {
  let g = geos.get(key);
  if (!g) { g = make(); geos.set(key, g); }
  return g;
}
const mats = new Map<string, THREE.Material>();
export function mat(color: number, emissive = 0, opacity = 1): THREE.MeshStandardMaterial {
  const key = `${color}:${emissive}:${opacity}`;
  let m = mats.get(key) as THREE.MeshStandardMaterial | undefined;
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.85, metalness: 0.02, emissive, emissiveIntensity: emissive ? 0.6 : 0, transparent: opacity < 1, opacity });
    mats.set(key, m);
  }
  return m;
}
type Grp = THREE.Group;
function add(g: Grp, geom: THREE.BufferGeometry, color: number, x: number, y: number, z: number, shadow = true, emissive = 0) {
  const m = new THREE.Mesh(geom, mat(color, emissive));
  m.position.set(x, y, z);
  m.castShadow = shadow; m.receiveShadow = true;
  g.add(m);
  return m;
}
const box = (g: Grp, w: number, h: number, d: number, c: number, x: number, y: number, z: number, shadow = true) =>
  add(g, geo(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)), c, x, y + h / 2, z, shadow);
const cyl = (g: Grp, rt: number, rb: number, h: number, c: number, x: number, y: number, z: number, seg = 8, emissive = 0) =>
  add(g, geo(`c${rt},${rb},${h},${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg)), c, x, y + h / 2, z, true, emissive);
const cone = (g: Grp, r: number, h: number, c: number, x: number, y: number, z: number, seg = 4) => {
  const m = add(g, geo(`k${r},${h},${seg}`, () => new THREE.ConeGeometry(r, h, seg)), c, x, y + h / 2, z);
  if (seg === 4) m.rotation.y = Math.PI / 4;
  return m;
};
const sph = (g: Grp, r: number, c: number, x: number, y: number, z: number, emissive = 0) =>
  add(g, geo(`s${r}`, () => new THREE.SphereGeometry(r, 10, 8)), c, x, y, z, true, emissive);
const dome = (g: Grp, r: number, c: number, x: number, y: number, z: number) =>
  add(g, geo(`d${r}`, () => new THREE.SphereGeometry(r, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2)), c, x, y, z);

function win(g: Grp, x: number, y: number, z: number, side = 1) {
  const m = box(g, 0.2, 0.24, 0.04, 0x41566b, x, y, z * side, false);
  m.material = mat(0x41566b, 0x1a2a3a);
}
function roof(g: Grp, st: Style, w: number, d: number, y: number, h: number, x = 0, z = 0, colorOverride?: number) {
  const c = colorOverride ?? st.roof;
  switch (st.shape) {
    case "cone": { const m = cone(g, Math.max(w, d) * 0.72, h * 1.1, c, x, y, z, 8); m.scale.z = d / Math.max(w, d); m.scale.x = w / Math.max(w, d); break; }
    case "dome": { const m = dome(g, Math.max(w, d) * 0.55, c, x, y, z); m.scale.y = h / (Math.max(w, d) * 0.55); box(g, w + 0.08, 0.08, d + 0.08, st.trim, x, y - 0.04, z, false); break; }
    case "flat": box(g, w + 0.12, 0.12, d + 0.12, c, x, y, z); box(g, w * 0.5, 0.2, d * 0.5, st.trim, x, y + 0.12, z); break;
    case "steep": { const m = cone(g, Math.max(w, d) * 0.78, h * 1.6, c, x, y, z, 4); m.scale.z = d / w; break; }
    case "pagoda": { const m1 = cone(g, Math.max(w, d) * 0.95, h * 0.55, c, x, y, z, 4); m1.scale.z = d / w; const m2 = cone(g, Math.max(w, d) * 0.55, h * 0.8, c, x, y + h * 0.4, z, 4); m2.scale.z = d / w; break; }
    default: { const m = cone(g, Math.max(w, d) * 0.78, h, c, x, y, z, 4); m.scale.z = d / w; }
  }
}
function flag(g: Grp, x: number, y: number, z: number, accent: number, tex: THREE.Texture | undefined, s = 1) {
  cyl(g, 0.025, 0.025, 0.9 * s, 0x6b5030, x, y, z, 5);
  const geom = new THREE.PlaneGeometry(0.6 * s, 0.4 * s, 6, 2);
  const m = new THREE.Mesh(geom, tex ? new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }) : new THREE.MeshBasicMaterial({ color: accent, side: THREE.DoubleSide }));
  m.position.set(x + 0.3 * s, y + 0.7 * s, z);
  m.userData.flag = true;
  g.add(m);
}
function crenel(g: Grp, w: number, y: number, c: number, n = 4, x = 0, z = 0) {
  const o = w / 2 - 0.08;
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2;
    const cx = Math.cos(a) * o, cz = Math.sin(a) * o;
    if (i % 2 === 0) box(g, 0.14, 0.14, 0.14, c, x + (Math.abs(cx) > o * 0.9 ? Math.sign(cx) * o : cx), y, z + (Math.abs(cz) > o * 0.9 ? Math.sign(cz) * o : cz), false);
  }
}
function spin(m: THREE.Object3D, speed: number, axis: "x" | "y" | "z" = "y") { m.userData.spin = { speed, axis }; }

export interface Ctx { style: Style; accent: number; flagTex?: THREE.Texture }

export function buildBuilding(type: BType, level: number, ctx: Ctx): THREE.Group {
  const g = new THREE.Group();
  const st = ctx.style;
  const L = level;
  switch (type) {
    case "house": {
      const w = 1.2 + L * 0.2, h = 0.7 + L * 0.35, d = 1.0 + L * 0.15;
      box(g, w, h, d, st.wall, 0, 0, 0);
      roof(g, st, w + 0.15, d + 0.15, h, 0.6 + L * 0.12);
      box(g, 0.28, 0.45, 0.04, st.trim, 0, 0, d / 2 + 0.01, false);
      win(g, -w * 0.3, h * 0.55, d / 2 + 0.02); win(g, w * 0.3, h * 0.55, d / 2 + 0.02);
      if (L >= 2) { box(g, 0.22, 0.5, 0.22, 0x8a6f5a, w * 0.25, h + 0.25, -d * 0.2); win(g, -w * 0.3, h * 0.2 + 0.2, d / 2 + 0.02); }
      if (L >= 3) { box(g, 0.8, 1.0, 0.9, st.wall, w / 2 + 0.35, 0, 0.1); roof(g, st, 0.95, 1.05, 1.0, 0.6, w / 2 + 0.35, 0.1); flag(g, -w * 0.4, h, -d * 0.3, ctx.accent, ctx.flagTex, 0.7); }
      break;
    }
    case "farm": {
      box(g, 2.7, 0.05, 2.7, 0x7a5a30, 0, 0, 0, false);
      const crop = L >= 2 ? 0xd9b43a : 0x78c04a;
      for (let i = -2; i <= 2; i++) box(g, 2.2, 0.16 + L * 0.04, 0.2, crop, -0.1, 0.04, i * 0.38 + 0.2, false);
      box(g, 0.9, 0.6, 0.7, 0xa8402a, -0.8, 0, -1.0); roof(g, { ...st, shape: "hip" }, 1.0, 0.8, 0.6, 0.45, -0.8, -1.0, 0x5a3a2a);
      if (L >= 2) { cyl(g, 0.22, 0.22, 1.0, 0xc9c2b0, 0.9, 0, -1.0, 8); dome(g, 0.23, 0x7a7a7a, 0.9, 1.0, -1.0); }
      if (L >= 3) {
        cone(g, 0.3, 0.9, st.wall, 0.0, 0, -1.1, 8);
        const bl = new THREE.Group(); bl.position.set(0, 0.95, -0.78);
        for (let i = 0; i < 4; i++) { const b = box(bl, 0.08, 0.7, 0.03, 0xe8e0c8, 0, 0, 0, false); b.rotation.z = (i * Math.PI) / 2; b.position.set(-Math.sin((i * Math.PI) / 2) * 0.35, Math.cos((i * Math.PI) / 2) * 0.35, 0); }
        spin(bl, 1.4, "z"); g.add(bl);
      }
      break;
    }
    case "lumber": {
      box(g, 1.1 + L * 0.1, 0.65, 0.9, 0x8b5a2b, -0.5, 0, -0.5); roof(g, { ...st, shape: "hip" }, 1.25 + L * 0.1, 1.05, 0.65, 0.5, -0.5, -0.5, 0x5a3a1a);
      for (let i = 0; i < 2 + L; i++) { const m = cyl(g, 0.12, 0.12, 1.0, 0xa9743f, 0.55 + (i % 2) * 0.1, 0.12 + Math.floor(i / 2) * 0.22, 0.2 + i * 0.05, 7); m.rotation.z = Math.PI / 2; }
      cyl(g, 0.2, 0.25, 0.3, 0xa9743f, 0.9, 0, -0.9, 7);
      if (L >= 2) { box(g, 0.9, 0.4, 0.6, 0x7b5230, 0.7, 0.35, -0.8); box(g, 0.05, 0.5, 0.4, 0xc0c4c8, 0.2, 0.0, -0.8); }
      if (L >= 3) { const w = cyl(g, 0.45, 0.45, 0.12, 0x8b5a2b, -1.25, 0.5, -0.5, 10); w.rotation.z = Math.PI / 2; spin(w, 1.0, "x"); }
      cone(g, 0.3, 0.9, 0x2f7d32, -1.1, 0, 0.9, 7); cyl(g, 0.06, 0.06, 0.25, 0x6b4a2a, -1.1, 0, 0.9, 5);
      break;
    }
    case "quarry": {
      cyl(g, 1.2, 1.3, 0.12, 0x6a6258, 0, 0, 0, 12);
      for (let i = 0; i < 4 + L * 2; i++) { const a = i * 2.1, r = 0.4 + (i % 3) * 0.3; const m = box(g, 0.4 + (i % 2) * 0.2, 0.3 + (i % 3) * 0.12, 0.4, 0x9a968c, Math.cos(a) * r, 0.08, Math.sin(a) * r); m.rotation.y = a; }
      if (L >= 2) { box(g, 0.1, 1.5, 0.1, 0x6b5030, 0.9, 0, -0.8); box(g, 1.2, 0.08, 0.08, 0x6b5030, 0.4, 1.4, -0.8); box(g, 0.02, 0.5, 0.02, 0x222, -0.1, 0.95, -0.8, false); box(g, 0.3, 0.2, 0.3, 0xbfb9ad, -0.1, 0.7, -0.8); }
      if (L >= 3) { box(g, 0.7, 0.35, 0.45, 0x7b5230, -0.9, 0.1, 0.9); box(g, 0.5, 0.25, 0.3, 0xcfc9bd, -0.9, 0.45, 0.9); cyl(g, 0.1, 0.1, 0.05, 0x333, -1.1, 0.0, 1.15, 8); }
      break;
    }
    case "market": {
      const stalls = 1 + L;
      for (let i = 0; i < stalls; i++) {
        const x = (i - (stalls - 1) / 2) * 1.0, z = i % 2 ? 0.6 : -0.3;
        box(g, 0.8, 0.45, 0.5, 0x8b5a2b, x, 0, z);
        box(g, 0.95, 0.05, 0.65, i % 2 ? 0xe74c3c : 0x3498db, x, 0.95, z);
        box(g, 0.95, 0.05, 0.65, 0xf5f0e0, x, 0.9, z + 0.0001, false);
        cyl(g, 0.03, 0.03, 0.95, 0x6b5030, x - 0.4, 0, z + 0.28, 5); cyl(g, 0.03, 0.03, 0.95, 0x6b5030, x + 0.4, 0, z + 0.28, 5);
        sph(g, 0.1, i % 2 ? 0xe74c3c : 0xf1c40f, x - 0.2, 0.55, z); sph(g, 0.1, 0x7ac143, x + 0.1, 0.55, z);
      }
      if (L >= 2) { cyl(g, 0.25, 0.25, 0.3, 0x9a968c, 0, 0, 0.95, 10); }
      if (L >= 3) { box(g, 1.1, 1.0, 0.7, st.wall, 0, 0, -1.0); roof(g, st, 1.25, 0.85, 1.0, 0.5, 0, -1.0); flag(g, 0.5, 1.0, -1.0, ctx.accent, ctx.flagTex, 0.6); }
      break;
    }
    case "warehouse": {
      const w = 1.4 + L * 0.35, d = 1.1 + L * 0.2, h = 0.8 + L * 0.15;
      box(g, w, h, d, 0xb08a5a, 0, 0, 0); roof(g, { ...st, shape: "hip" }, w + 0.15, d + 0.15, h, 0.55, 0, 0, 0x6a4a30);
      box(g, 0.55, 0.55, 0.04, 0x5a3a20, 0, 0, d / 2 + 0.01, false);
      box(g, 0.3, 0.3, 0.3, 0xc99a5a, w / 2 + 0.25, 0, 0.2); box(g, 0.3, 0.3, 0.3, 0xc99a5a, w / 2 + 0.25, 0.3, 0.2); if (L >= 2) box(g, 0.3, 0.3, 0.3, 0xc99a5a, w / 2 + 0.25, 0, -0.2);
      if (L >= 3) { box(g, 1.0, 0.8, 0.9, 0xb08a5a, -w / 2 - 0.2, 0, 0.3); roof(g, { ...st, shape: "hip" }, 1.1, 1.0, 0.8, 0.4, -w / 2 - 0.2, 0.3, 0x6a4a30); }
      break;
    }
    case "school": {
      const w = 1.7 + L * 0.15, h = 0.8 + L * 0.2;
      box(g, w, h, 1.0, st.wall, 0, 0, 0); roof(g, st, w + 0.1, 1.1, h, 0.55);
      box(g, 0.5, h + 0.9, 0.5, st.wall, -w / 2 + 0.2, 0, -0.1); cone(g, 0.42, 0.45, st.roof, -w / 2 + 0.2, h + 0.9, -0.1, 4);
      sph(g, 0.08, 0xf1c40f, -w / 2 + 0.2, h + 0.6, 0.18, 0x553300);
      for (let i = 0; i < 3; i++) win(g, -0.2 + i * 0.42, h * 0.55, 0.52);
      box(g, 0.3, 0.45, 0.04, st.trim, 0.3, 0, 0.52, false);
      if (L >= 3) { const c = cyl(g, 0.16, 0.16, 0.04, 0xf5f0e0, -w / 2 + 0.2, h + 0.55, 0.28, 12); c.rotation.x = Math.PI / 2; box(g, 0.9, 0.7, 0.8, st.wall, w / 2 + 0.3, 0, 0.1); roof(g, st, 1.0, 0.9, 0.7, 0.4, w / 2 + 0.3, 0.1); }
      break;
    }
    case "library": {
      const w = 1.7 + L * 0.2, h = 0.9 + L * 0.15;
      box(g, 0.2 + w, 0.12, 1.4, 0xd8d2c0, 0, 0, 0.0); box(g, w, h, 1.1, 0xeee8d8, 0, 0.12, -0.05);
      for (let i = 0; i < 4; i++) cyl(g, 0.07, 0.07, h, 0xfaf6ea, -w * 0.38 + i * (w * 0.76 / 3), 0.12, 0.62, 8);
      box(g, w + 0.15, 0.1, 1.5, 0xd8d2c0, 0, h + 0.12, 0.05);
      cone(g, w * 0.65, 0.45, st.roof, 0, h + 0.22, 0.02, 4).scale.z = 0.75;
      if (L >= 2) { cyl(g, 0.3, 0.32, 0.25, 0xeee8d8, 0, h + 0.5, -0.1, 10); dome(g, 0.32, st.roof, 0, h + 0.75, -0.1); }
      if (L >= 3) { box(g, 0.7, 0.7, 0.8, 0xeee8d8, -w / 2 - 0.4, 0.12, -0.1); roof(g, st, 0.8, 0.9, 0.82, 0.4, -w / 2 - 0.4, -0.1); }
      break;
    }
    case "research": {
      cyl(g, 0.7, 0.8, 0.3, 0x9a968c, 0, 0, 0, 10);
      cyl(g, 0.4, 0.5, 1.2 + L * 0.35, st.wall, 0, 0.3, 0, 10);
      const top = 1.5 + L * 0.35;
      cyl(g, 0.55, 0.45, 0.15, st.trim, 0, top, 0, 10);
      sph(g, 0.3, 0x4fc3f7, 0, top + 0.35, 0, 0x2a7bb5);
      if (L >= 2) { const t = cyl(g, 0.07, 0.07, 0.9, 0x555, 0.7, 0.4, 0.4, 6); t.rotation.z = -0.5; sph(g, 0.1, 0x4fc3f7, 0.95, 1.2, 0.4, 0x2a7bb5); }
      if (L >= 3) { const r = add(g, geo("torus", () => new THREE.TorusGeometry(0.5, 0.04, 6, 20)), 0xf1c40f, 0, top + 0.35, 0, false, 0x886600); r.rotation.x = Math.PI / 2.4; spin(r, 1.5, "y"); }
      break;
    }
    case "tower": {
      const h = 1.3 + L * 0.35;
      cyl(g, 0.6, 0.72, 0.25, 0x8a8a84, 0, 0, 0, 8);
      cyl(g, 0.45, 0.55, h, 0xa9a9a2, 0, 0.25, 0, 8);
      cyl(g, 0.58, 0.5, 0.18, 0x8a8a84, 0, h + 0.25, 0, 8);
      crenel(g, 1.1, h + 0.43, 0x8a8a84, 4);
      if (L <= 2) cone(g, 0.5, 0.6, st.roof, 0, h + 0.43, 0, 8);
      box(g, 0.1, 0.25, 0.04, 0x222, 0, h * 0.6, 0.5, false);
      if (L >= 2) flag(g, 0, h + 0.4, 0, ctx.accent, ctx.flagTex, 0.7);
      if (L >= 3) { for (let i = 0; i < 4; i++) box(g, 0.5, 0.45, 0.2, 0x8a8a84, [0, 0.9, 0, -0.9][i], 0, [0.9, 0, -0.9, 0][i]); }
      break;
    }
    case "road": {
      box(g, 3.0, 0.08, 3.0, L >= 2 ? 0xcfc4ac : 0xb9ad94, 0, 0, 0, false);
      for (let i = 0; i < 9; i++) box(g, 0.45, 0.1, 0.45, i % 2 ? 0x9d927c : 0xaa9f88, ((i % 3) - 1) * 0.95, 0, (Math.floor(i / 3) - 1) * 0.95, false);
      if (L >= 2) { cyl(g, 0.04, 0.04, 0.9, 0x333333, 1.3, 0.08, 1.3, 5); sph(g, 0.1, 0xfff1a0, 1.3, 1.05, 1.3, 0xffcc44); }
      break;
    }
    case "fountain": {
      box(g, 3.0, 0.05, 3.0, 0xcfc4ac, 0, 0, 0, false);
      cyl(g, 1.0, 1.1, 0.3, 0xd8d2c0, 0, 0.03, 0, 14);
      cyl(g, 0.88, 0.88, 0.05, 0x4fa8e8, 0, 0.3, 0, 14, 0x0b3a6b);
      cyl(g, 0.12, 0.16, 0.9 + L * 0.2, 0xd8d2c0, 0, 0.3, 0, 8);
      cyl(g, 0.4, 0.3, 0.12, 0xd8d2c0, 0, 1.0 + L * 0.2, 0, 10);
      const j = cone(g, 0.1, 0.4, 0x8fd3ff, 0, 1.12 + L * 0.2, 0, 6); j.userData.bob = true;
      if (L >= 2) for (let i = 0; i < 4; i++) sph(g, 0.14, 0xf1c40f, Math.cos(i * 1.57) * 1.0, 0.5, Math.sin(i * 1.57) * 1.0, 0x6a4a00);
      break;
    }
    case "garden": {
      box(g, 2.7, 0.07, 2.7, 0x58b04a, 0, 0, 0, false);
      const cols = [0xff6b9d, 0xf1c40f, 0xffffff, 0xb36bff, 0xff8a3d];
      for (let i = 0; i < 14 + L * 6; i++) { const a = i * 2.39996, r = 0.25 + ((i * 37) % 100) / 100 * 1.0; sph(g, 0.09, cols[i % 5], Math.cos(a) * r * 1.1, 0.14, Math.sin(a) * r * 1.1); }
      box(g, 2.5, 0.25, 0.12, 0x2f8f3a, 0, 0, 1.3, false); box(g, 2.5, 0.25, 0.12, 0x2f8f3a, 0, 0, -1.3, false);
      if (L >= 2) { cyl(g, 0.2, 0.25, 0.4, 0xd8d2c0, 0, 0.05, 0, 8); sph(g, 0.22, 0xe8e2d0, 0, 0.65, 0); }
      break;
    }
    case "academy": {
      const s = 1 + L * 0.12;
      box(g, 2.7, 0.12, 2.0, 0xd8d2c0, 0, 0, 0, false);
      box(g, 1.9 * s, 1.0 * s, 1.2, 0xf3efe6, 0, 0.12, -0.2);
      for (let i = 0; i < 5; i++) cyl(g, 0.07, 0.07, 1.0 * s, 0xffffff, -0.8 * s + i * 0.4 * s, 0.12, 0.55, 8);
      box(g, 2.0 * s, 0.1, 1.5, 0xe0d9c6, 0, 1.12 * s, 0.05);
      cone(g, 1.2 * s, 0.4, 0xf3efe6, 0, 1.2 * s, 0.05, 4).scale.z = 0.7;
      cyl(g, 0.45, 0.5, 0.35 * s, 0xf3efe6, 0, 1.2 * s, -0.25, 12);
      dome(g, 0.5 * s, 0xf1c40f, 0, (1.2 + 0.35 * s) * 1.0, -0.25);
      sph(g, 0.06, 0xf1c40f, 0, 1.2 * s + 0.35 * s + 0.5 * s, -0.25, 0x886600);
      flag(g, 0.9 * s, 1.1 * s, -0.4, ctx.accent, ctx.flagTex, 0.6);
      if (L >= 2) { box(g, 0.6, 0.8, 0.8, 0xf3efe6, -1.15 * s, 0.12, -0.2); cone(g, 0.5, 0.35, 0x3b6fb6, -1.15 * s, 0.92, -0.2, 4); box(g, 0.6, 0.8, 0.8, 0xf3efe6, 1.15 * s, 0.12, -0.2); cone(g, 0.5, 0.35, 0x3b6fb6, 1.15 * s, 0.92, -0.2, 4); }
      if (L >= 3) { sph(g, 0.09, 0xf1c40f, -1.15 * s, 1.35, -0.2, 0x886600); sph(g, 0.09, 0xf1c40f, 1.15 * s, 1.35, -0.2, 0x886600); box(g, 0.5, 0.04, 1.6, 0xb23a2e, 0, 0.13, 1.0, false); }
      break;
    }
    case "castle": {
      const wall = st.wall, rc = st.roof;
      const kh = 1.3 + L * 0.3;
      cyl(g, 1.35, 1.45, 0.12, 0x7f9b6a, 0, 0, 0, 12);
      box(g, 1.3, kh, 1.3, wall, 0, 0.12, 0);
      crenel(g, 1.55, kh + 0.12, wall, 4);
      box(g, 0.45, 0.6, 0.05, 0x5a3a20, 0, 0.12, 0.66, false);
      for (let i = 0; i < 3; i++) win(g, -0.35 + i * 0.35, kh * 0.65, 0.66);
      const tw = (x: number, z: number, h: number, r = 0.32) => { cyl(g, r, r + 0.04, h, wall, x, 0.12, z, 8); cone(g, r + 0.1, 0.55, rc, x, 0.12 + h, z, 8); };
      tw(-0.95, 0.65, 1.2); tw(0.95, 0.65, 1.2);
      if (L >= 2) { tw(-0.95, -0.65, 1.4); tw(0.95, -0.65, 1.4); box(g, 2.5, 0.5, 0.12, wall, 0, 0.12, 1.15); crenel(g, 2.5, 0.62, wall, 5, 0, 1.15); }
      if (L >= 3) { cyl(g, 0.4, 0.45, kh + 0.7, wall, 0, 0.12, -0.2, 10); cone(g, 0.52, 0.8, rc, 0, kh + 0.82, -0.2, 10); }
      if (L >= 4) { sph(g, 0.12, 0xf1c40f, 0, kh + 1.7, -0.2, 0x886600); box(g, 0.12, 1.2, 2.6, wall, -1.5, 0.12, 0); box(g, 0.12, 1.2, 2.6, wall, 1.5, 0.12, 0); [-1, 1].forEach((s) => sph(g, 0.09, 0xf1c40f, s * 0.95, 2.0, 0.65, 0x886600)); }
      flag(g, 0, kh + 0.12 + (L >= 3 ? 0.9 : 0.0), L >= 3 ? -0.2 : 0, ctx.accent, ctx.flagTex, 1.0 + L * 0.1);
      break;
    }
  }
  g.traverse((o) => {
    if (o.userData.spin) g.userData.spinners = [...(g.userData.spinners ?? []), o];
    if (o.userData.flag) g.userData.flags = [...(g.userData.flags ?? []), o];
  });
  return g;
}

// ---------------- scenery ----------------
export function makeTree(scale = 1): THREE.Group {
  const g = new THREE.Group();
  cyl(g, 0.08 * scale, 0.12 * scale, 0.5 * scale, 0x6b4a2a, 0, 0, 0, 5);
  cone(g, 0.5 * scale, 0.9 * scale, 0x2f8f3a, 0, 0.4 * scale, 0, 7);
  cone(g, 0.38 * scale, 0.7 * scale, 0x3aa84a, 0, 0.9 * scale, 0, 7);
  return g;
}
export function makeWalker(kind: "citizen" | "sheep" | "deer", color: number): THREE.Group {
  const g = new THREE.Group();
  if (kind === "citizen") {
    cyl(g, 0.09, 0.12, 0.3, color, 0, 0.05, 0, 6); sph(g, 0.09, 0xf1c9a0, 0, 0.42, 0);
    cone(g, 0.1, 0.1, 0x6b4a2a, 0, 0.45, 0, 6);
  } else if (kind === "sheep") {
    box(g, 0.34, 0.24, 0.22, 0xf4f1ea, 0, 0.1, 0); box(g, 0.1, 0.12, 0.12, 0x3a3a3a, 0.2, 0.2, 0);
    [-0.1, 0.1].forEach((x) => [-0.07, 0.07].forEach((z) => box(g, 0.04, 0.1, 0.04, 0x3a3a3a, x, 0, z, false)));
  } else {
    box(g, 0.5, 0.26, 0.2, 0xa9743f, 0, 0.28, 0); box(g, 0.12, 0.3, 0.12, 0xa9743f, 0.28, 0.4, 0); box(g, 0.14, 0.12, 0.1, 0x6b4a2a, 0.34, 0.68, 0);
    [-0.18, 0.18].forEach((x) => [-0.07, 0.07].forEach((z) => box(g, 0.04, 0.3, 0.04, 0x8a5a2f, x, 0, z, false)));
  }
  return g;
}
