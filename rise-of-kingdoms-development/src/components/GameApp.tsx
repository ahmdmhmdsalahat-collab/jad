"use client";
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { World, detectQuality, type Pick, type Quality } from "@/game/world";
import { Game, R, demoGame, loadGame, newGame, saveGame, setLevelUpHook, tick } from "@/game/engine";
import { LS, Lang, tr, KINGDOMS, SITES } from "@/game/data";
import { audio, type Sfx } from "@/game/audio";
import { Ctx, DEFAULT_SETTINGS, GCtx, Settings, loadSettings, storeSettings } from "./ui";
import { MainMenu } from "./Menu";
import { LeftPanel, RightPanel, Tab, TopBar } from "./Panels";
import { AboutModal, MapModal, ResourcesModal, SettingsModal, VictoryModal } from "./Modals";
import { QuizModal } from "./Quiz";

type Modal = null | "academy" | "resources" | "map" | "settings" | "duel" | "victory";
interface Toast { id: number; text: string; kind: string }

export default function GameApp() {
  const [settings, setSettingsState] = useState<Settings>(DEFAULT_SETTINGS);
  const [ready, setReady] = useState(false);
  const [screen, setScreen] = useState<"menu" | "play">("menu");
  const [, force] = useReducer((x: number) => x + 1, 0);
  const gRef = useRef<Game | null>(null);
  const demoRef = useRef<Game | null>(null);
  const worldRef = useRef<World | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const settingsRef = useRef(settings);
  const lastLog = useRef(0);
  const toastId = useRef(0);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [modal, setModal] = useState<Modal>(null);
  const [duelSite, setDuelSite] = useState<number | undefined>();
  const [tab, setTab] = useState<Tab>("build");
  const [selPlot, setSelPlot] = useState<number | null>(null);
  const [selKingdom, setSelKingdom] = useState<number | null>(null);
  const [leftOpen, setLeftOpen] = useState(false);
  const [rightOpen, setRightOpen] = useState(false);
  const [fps, setFps] = useState(0);
  const [showAbout, setShowAbout] = useState(false);
  const [glError, setGlError] = useState(false);
  const lang: Lang = settings.lang;
  settingsRef.current = settings;

  const t = useCallback((ar: string, en: string) => (lang === "ar" ? ar : en), [lang]);
  const ls = useCallback((l: LS) => tr(l, lang), [lang]);
  const sfx = useCallback((n: Sfx) => audio.play(n), []);
  const toast = useCallback((text: string, kind: Toast["kind"] = "info") => {
    const id = ++toastId.current;
    setToasts((x) => [...x.slice(-3), { id, text, kind }]);
    setTimeout(() => setToasts((x) => x.filter((y) => y.id !== id)), 4200);
  }, []);
  const refresh = useCallback(() => { const g = gRef.current; if (g) worldRef.current?.sync(g); force(); }, []);
  const act = useCallback((r: R, ok: Sfx = "click") => {
    if (!r.ok) { audio.play("error"); if (r.err) toast(tr(r.err, settingsRef.current.lang), "warn"); } else audio.play(ok);
    refresh();
    return r.ok;
  }, [refresh, toast]);

  const setSettings = useCallback((p: Partial<Settings>) => {
    setSettingsState((s) => {
      const n = { ...s, ...p };
      storeSettings(n);
      const g = gRef.current;
      if (g) { if (p.diff) g.diff = p.diff; if (p.edu) g.eduLevel = p.edu; }
      return n;
    });
  }, []);

  // init settings + world
  useEffect(() => { const s = loadSettings(); setSettingsState(s); setReady(true); }, []);
  useEffect(() => {
    if (!ready || !canvasRef.current) return;
    const s = settingsRef.current;
    const q: Quality = s.quality === "auto" ? detectQuality() : s.quality;
    let w: World;
    try { w = new World(canvasRef.current, q, s.quality === "auto"); } catch { setGlError(true); return; }
    worldRef.current = w;
    demoRef.current = demoGame();
    w.sync(demoRef.current);
    w.onFps = (f) => setFps(Math.round(f));
    w.onQuality = (nq) => toast(tr({ ar: `تم خفض الجودة تلقائياً إلى ${nq === "low" ? "منخفضة" : "متوسطة"} لتحسين الأداء`, en: `Graphics lowered to ${nq} for smoother play` }, settingsRef.current.lang), "info");
    w.onPick = (p: Pick) => {
      const g = gRef.current;
      if (!g || !p) { setSelPlot(null); return; }
      audio.play("click");
      if (p.kind === "plot") {
        setSelPlot(p.plot); setTab("build"); setRightOpen(true); if (window.innerWidth < 768) setLeftOpen(false);
        if (g.k[0].plots[p.plot]?.type === "academy") setModal("academy");
      } else if (p.kind === "site") {
        w.focus(SITES[p.id].pos[0], SITES[p.id].pos[1], 50);
        setTab("diplomacy"); setRightOpen(true); setSelPlot(null); if (window.innerWidth < 768) setLeftOpen(false);
      } else if (p.kind === "kingdom") {
        setSelKingdom(p.id); setTab("diplomacy"); setRightOpen(true); setSelPlot(null); if (window.innerWidth < 768) setLeftOpen(false);
      }
    };
    return () => { w.dispose(); worldRef.current = null; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);
  useEffect(() => { const w = worldRef.current; if (!w) return; w.auto = settings.quality === "auto"; w.setQuality(settings.quality === "auto" ? detectQuality() : settings.quality); }, [settings.quality]);
  useEffect(() => { worldRef.current?.setSelected(selPlot); }, [selPlot]);
  useEffect(() => { document.documentElement.lang = lang; document.documentElement.dir = lang === "ar" ? "rtl" : "ltr"; }, [lang]);

  // audio
  useEffect(() => {
    const start = () => { audio.resume(); audio.startAmbient(); if (settingsRef.current.music) audio.startMusic(); };
    window.addEventListener("pointerdown", start, { once: true });
    window.addEventListener("keydown", start, { once: true });
    return () => { window.removeEventListener("pointerdown", start); window.removeEventListener("keydown", start); };
  }, []);
  useEffect(() => { audio.setVolumes(settings.vol); }, [settings.vol]);
  useEffect(() => { if (settings.music) { if (audio.ctx) audio.startMusic(); } else audio.stopMusic(); }, [settings.music]);
  useEffect(() => {
    setLevelUpHook((lvl) => { audio.play("levelup"); toast(tr({ ar: `⭐ المستوى ${lvl}!`, en: `⭐ Level ${lvl}!` }, settingsRef.current.lang), "good"); });
    return () => setLevelUpHook(null);
  }, [toast]);

  // game loop
  useEffect(() => {
    if (screen !== "play") return;
    let acc = 0;
    const id = setInterval(() => {
      const g = gRef.current;
      if (!g) return;
      acc += 0.25 * g.speed;
      let n = 0;
      while (acc >= 1 && n < 8) { tick(g); acc -= 1; n++; }
      if (n > 0) {
        const fresh = g.log.filter((l) => l.id > lastLog.current);
        if (fresh.length) {
          lastLog.current = g.logSeq;
          fresh.slice(-2).forEach((l) => toast(tr(l.text, settingsRef.current.lang), l.kind));
        }
        if (g.won && !g.wonShown) { g.wonShown = true; setModal("victory"); audio.play("levelup"); }
        refresh();
      }
    }, 250);
    return () => clearInterval(id);
  }, [screen, refresh, toast]);
  // autosave
  useEffect(() => {
    if (screen !== "play") return;
    const save = () => { if (gRef.current) saveGame(gRef.current); };
    const id = setInterval(() => { if (settingsRef.current.autosave) save(); }, 20000);
    const vis = () => { if (document.hidden) save(); };
    window.addEventListener("beforeunload", save); document.addEventListener("visibilitychange", vis);
    return () => { clearInterval(id); window.removeEventListener("beforeunload", save); document.removeEventListener("visibilitychange", vis); };
  }, [screen]);

  const begin = (g: Game) => {
    gRef.current = g; lastLog.current = g.logSeq;
    worldRef.current?.sync(g);
    worldRef.current?.setMode("play");
    setSelPlot(null); setModal(null); setSelKingdom(null); setTab("build");
    const wide = window.innerWidth >= 1024;
    setLeftOpen(wide); setRightOpen(window.innerWidth >= 768);
    setScreen("play");
    audio.resume();
  };
  const onNew = () => { const s = settingsRef.current; const g = newGame(s.diff, s.edu); saveGame(g); begin(g); };
  const onContinue = () => {
    const g = loadGame();
    if (!g) { toast(t("لا يوجد حفظ", "No save found"), "warn"); return; }
    setSettingsState((s) => { const n = { ...s, diff: g.diff, edu: g.eduLevel }; storeSettings(n); return n; });
    begin(g);
  };
  const toMenu = () => {
    if (gRef.current) saveGame(gRef.current);
    gRef.current = null;
    if (demoRef.current) worldRef.current?.sync(demoRef.current);
    worldRef.current?.setMode("menu");
    setScreen("menu"); setModal(null);
  };
  const manualSave = () => { if (gRef.current && saveGame(gRef.current)) { audio.play("collect"); toast(t("💾 تم حفظ اللعبة", "💾 Game saved"), "good"); } else toast(t("تعذر الحفظ", "Save failed"), "warn"); };
  const toggleLang = () => setSettings({ lang: lang === "ar" ? "en" : "ar" });

  const g = gRef.current;
  const ctx: Ctx = useMemo(() => ({ lang, t, ls, g: gRef.current, refresh, sfx, toast, act, settings, setSettings }), // eslint-disable-next-line react-hooks/exhaustive-deps
    [lang, t, ls, refresh, sfx, toast, act, settings, setSettings, screen, modal, g]);

  const onDuel = (sid: number) => {
    const gg = gRef.current; if (!gg) return;
    if (gg.k[0].res.gold < 100) { toast(t("تحتاج 100 ذهب", "Needs 100 gold"), "warn"); return; }
    gg.k[0].res.gold -= 100; refresh();
    setDuelSite(sid); setModal("duel"); audio.play("open");
  };
  const focusPlot = (p: number) => { worldRef.current?.focus(((p % 7) - 3) * 3.4, 64 + (Math.floor(p / 7) - 3) * 3.4); };
  const nav = (id: string) => {
    audio.play("open");
    if (id === "map") setModal("map");
    else if (id === "resources") setModal("resources");
    else if (id === "academy") setModal("academy");
    else if (id === "missions") { setLeftOpen((v) => !v); if (window.innerWidth < 768) setRightOpen(false); }
    else { setTab(id as Tab); setRightOpen((v) => (tab === id ? !v : true)); if (window.innerWidth < 768) setLeftOpen(false); }
  };

  return (
    <GCtx.Provider value={ctx}>
      <div dir={lang === "ar" ? "rtl" : "ltr"} className="relative h-dvh w-screen select-none overflow-hidden bg-sky-200 text-amber-50" style={{ fontFamily: "'Segoe UI', Tahoma, 'Noto Naskh Arabic', 'Noto Sans Arabic', system-ui, sans-serif" }}>
        <div className="absolute inset-0"><canvas ref={canvasRef} className="block h-full w-full touch-none" /></div>
        {glError && <div className="absolute inset-0 z-50 grid place-items-center bg-slate-900 p-6 text-center text-lg font-bold">⚠️ WebGL is not available in this browser / المتصفح لا يدعم WebGL<br />Please enable hardware acceleration or try another browser.</div>}
        {!ready && <div className="absolute inset-0 grid place-items-center bg-slate-900 text-xl font-bold">👑 …</div>}
        {ready && screen === "menu" && <MainMenu onNew={onNew} onContinue={onContinue} onToggleLang={toggleLang} />}

        {screen === "play" && g && (
          <div className="pointer-events-none absolute inset-0 flex flex-col gap-1.5 p-1.5 sm:gap-2 sm:p-2">
            <TopBar onMenu={toMenu} onSettings={() => setModal("settings")} onSave={manualSave} speed={g.speed} setSpeed={(n) => { g.speed = n; audio.play("click"); force(); }} onToggleLang={toggleLang} />
            <div className="flex min-h-0 flex-1 items-stretch justify-between gap-2">
              <div className="flex min-h-0">{leftOpen && <LeftPanel onAcademy={() => setModal("academy")} />}</div>
              <div className="flex min-h-0 justify-end">
                {rightOpen && <RightPanel tab={tab} setTab={setTab} selPlot={selPlot} setSelPlot={setSelPlot} onFocusPlot={focusPlot} selKingdom={selKingdom} onDuel={onDuel} onFocus={(x, z) => worldRef.current?.focus(x, z, 50)} onClose={() => setRightOpen(false)} />}
              </div>
            </div>
            <div className="pointer-events-auto mx-auto flex max-w-full gap-1 overflow-x-auto rounded-2xl border border-amber-200/25 bg-slate-900/90 p-1.5 shadow-xl backdrop-blur-md">
              {[["missions", "📜", "المهام", "Missions"], ["map", "🗺️", "الخريطة", "Map"], ["build", "🏗️", "البناء", "Construction"], ["resources", "📦", "الموارد", "Resources"], ["academy", "🎓", "الأكاديمية الملكية", "Royal Academy"], ["research", "🔬", "الأبحاث", "Research"], ["diplomacy", "🤝", "الدبلوماسية", "Diplomacy"], ["kingdom", "👑", "المملكة", "Kingdom"]].map(([id, e, ar, en]) => (
                <button key={id} onClick={() => nav(id)} className={`flex min-w-[58px] shrink-0 flex-col items-center rounded-xl px-2 py-1 text-[10px] font-extrabold transition hover:bg-white/15 sm:min-w-[72px] sm:text-xs ${id === "academy" ? "bg-gradient-to-b from-amber-300 to-amber-500 text-amber-950 hover:from-amber-200" : (id === tab && rightOpen) ? "bg-white/15" : ""}`}>
                  <span className="text-xl leading-none sm:text-2xl">{e}</span>{t(ar, en)}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* toasts */}
        <div className="pointer-events-none absolute inset-x-0 top-24 z-40 flex flex-col items-center gap-1.5 px-3 sm:top-20">
          {toasts.map((x) => (
            <div key={x.id} className={`pop-in max-w-md rounded-xl border px-3 py-2 text-center text-sm font-bold shadow-xl backdrop-blur ${x.kind === "good" ? "border-emerald-300/50 bg-emerald-900/85" : x.kind === "warn" ? "border-rose-300/50 bg-rose-900/85" : x.kind === "ai" ? "border-sky-300/50 bg-sky-900/85" : "border-white/20 bg-slate-800/90"}`}>{x.text}</div>
          ))}
        </div>

        {screen === "play" && <div className="pointer-events-none absolute bottom-1 start-1 z-10 rounded bg-black/40 px-1.5 text-[10px] opacity-70" dir="ltr">{fps} FPS · {settings.quality === "auto" ? "AUTO" : settings.quality.toUpperCase()}</div>}

        {modal === "academy" && g && <QuizModal mode="academy" onClose={() => { setModal(null); refresh(); }} />}
        {modal === "duel" && g && <QuizModal key={duelSite} mode="duel" siteId={duelSite} onClose={() => { setModal(null); refresh(); }} />}
        {modal === "resources" && g && <ResourcesModal onClose={() => setModal(null)} />}
        {modal === "map" && g && <MapModal onClose={() => setModal(null)} onGo={(x, z) => worldRef.current?.focus(x, z, 55)} />}
        {modal === "settings" && <SettingsModal onClose={() => setModal(null)} />}
        {modal === "victory" && g && <VictoryModal onClose={() => setModal(null)} />}
        {showAbout && <AboutModal onClose={() => setShowAbout(false)} />}
      </div>
    </GCtx.Provider>
  );
}
