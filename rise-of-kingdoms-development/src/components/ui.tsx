"use client";
import { createContext, useContext, type ReactNode } from "react";
import { Cost, LS, Lang, RES, RES_EMOJI, Difficulty, tr } from "@/game/data";
import type { Game, R } from "@/game/engine";
import type { Sfx, Volumes } from "@/game/audio";
import type { Quality } from "@/game/world";

export interface Settings {
  lang: Lang; quality: "auto" | Quality; diff: Difficulty; edu: 1 | 2; vol: Volumes; autosave: boolean; music: boolean;
}
export const DEFAULT_SETTINGS: Settings = {
  lang: "ar", quality: "auto", diff: "normal", edu: 1, vol: { master: 0.7, music: 0.45, sfx: 0.8, amb: 0.5 }, autosave: true, music: true,
};
const SKEY = "rok-settings-v1";
export function loadSettings(): Settings {
  try { const s = localStorage.getItem(SKEY); if (s) return { ...DEFAULT_SETTINGS, ...JSON.parse(s), vol: { ...DEFAULT_SETTINGS.vol, ...(JSON.parse(s).vol ?? {}) } }; } catch { /* ignore */ }
  return DEFAULT_SETTINGS;
}
export function storeSettings(s: Settings) { try { localStorage.setItem(SKEY, JSON.stringify(s)); } catch { /* ignore */ } }

export interface Ctx {
  lang: Lang; t: (ar: string, en: string) => string; ls: (l: LS) => string;
  g: Game | null; refresh: () => void; sfx: (n: Sfx) => void; toast: (text: string, kind?: "good" | "warn" | "info" | "ai") => void;
  act: (r: R, ok?: Sfx) => boolean; settings: Settings; setSettings: (s: Partial<Settings>) => void;
}
export const GCtx = createContext<Ctx>(null as unknown as Ctx);
export const useC = () => useContext(GCtx);

export const fmt = (n: number) => (n >= 10000 ? (n / 1000).toFixed(1) + "k" : Math.floor(n).toLocaleString("en-US"));
export const fmtRate = (n: number) => (n >= 0 ? "+" : "") + n.toFixed(2);

export function Btn({ children, onClick, disabled, variant = "gold", small, className = "", title }: { children: ReactNode; onClick?: () => void; disabled?: boolean; variant?: "gold" | "green" | "blue" | "red" | "ghost"; small?: boolean; className?: string; title?: string }) {
  const { sfx } = useC();
  const v = {
    gold: "bg-gradient-to-b from-amber-300 to-amber-500 text-amber-950 hover:from-amber-200 hover:to-amber-400 shadow-[0_3px_0_#92400e]",
    green: "bg-gradient-to-b from-emerald-400 to-emerald-600 text-white hover:from-emerald-300 shadow-[0_3px_0_#065f46]",
    blue: "bg-gradient-to-b from-sky-400 to-sky-600 text-white hover:from-sky-300 shadow-[0_3px_0_#075985]",
    red: "bg-gradient-to-b from-rose-400 to-rose-600 text-white hover:from-rose-300 shadow-[0_3px_0_#9f1239]",
    ghost: "bg-white/10 text-amber-50 hover:bg-white/20 border border-white/15",
  }[variant];
  return (
    <button
      title={title}
      disabled={disabled}
      onClick={() => { sfx("click"); onClick?.(); }}
      className={`rounded-lg font-bold transition active:translate-y-[2px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none ${small ? "px-2.5 py-1 text-xs" : "px-4 py-2 text-sm"} ${v} ${className}`}
    >
      {children}
    </button>
  );
}

export function Modal({ title, onClose, children, wide, z = 50 }: { title: ReactNode; onClose: () => void; children: ReactNode; wide?: boolean; z?: number }) {
  const { sfx, t } = useC();
  return (
    <div className="pointer-events-auto fixed inset-0 flex items-center justify-center bg-black/55 p-2 backdrop-blur-[2px] sm:p-4" style={{ zIndex: z }} onClick={() => { sfx("click"); onClose(); }}>
      <div onClick={(e) => e.stopPropagation()} className={`pop-in flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-2xl border border-amber-300/30 bg-gradient-to-b from-slate-800 to-slate-900 text-amber-50 shadow-2xl ${wide ? "max-w-4xl" : "max-w-lg"}`}>
        <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-black/20 px-4 py-3">
          <h2 className="text-lg font-extrabold text-amber-200">{title}</h2>
          <button aria-label={t("إغلاق", "Close")} onClick={() => { sfx("click"); onClose(); }} className="grid h-8 w-8 place-items-center rounded-full bg-white/10 text-lg hover:bg-rose-500/70">✕</button>
        </div>
        <div className="overflow-y-auto p-4">{children}</div>
      </div>
    </div>
  );
}

export function Panel({ title, children, className = "", right }: { title?: ReactNode; children: ReactNode; className?: string; right?: ReactNode }) {
  return (
    <div className={`rounded-xl border border-amber-200/20 bg-slate-900/80 p-3 text-amber-50 shadow-lg backdrop-blur-md ${className}`}>
      {title && <div className="mb-2 flex items-center justify-between text-sm font-extrabold text-amber-300"><span>{title}</span>{right}</div>}
      {children}
    </div>
  );
}

export function Bar({ v, max, color = "bg-emerald-400", h = "h-2" }: { v: number; max: number; color?: string; h?: string }) {
  return <div className={`w-full overflow-hidden rounded-full bg-black/40 ${h}`}><div className={`${h} rounded-full transition-all duration-500 ${color}`} style={{ width: `${Math.max(0, Math.min(100, (v / Math.max(1, max)) * 100))}%` }} /></div>;
}

export function CostRow({ cost, res }: { cost: Cost; res: Record<string, number> }) {
  return (
    <span className="inline-flex flex-wrap gap-x-2 gap-y-0.5 text-xs">
      {RES.filter((r) => cost[r]).map((r) => (
        <span key={r} className={(res[r] ?? 0) >= (cost[r] as number) ? "text-emerald-300" : "text-rose-300"}>{RES_EMOJI[r]} {fmt(cost[r] as number)}</span>
      ))}
    </span>
  );
}

export function useLs() { const { ls } = useC(); return ls; }
export { tr };
