"use client";
import { useState } from "react";
import { Btn, Modal, useC } from "./ui";
import { AboutModal, DiffPicker, HowToPlayModal, LevelPicker, SettingsModal } from "./Modals";
import { saveInfo } from "@/game/engine";

type M = null | "new" | "level" | "settings" | "how" | "about";

export function MainMenu({ onNew, onContinue, onToggleLang }: { onNew: () => void; onContinue: () => void; onToggleLang: () => void }) {
  const { t, settings, setSettings, sfx, lang } = useC();
  const [m, setM] = useState<M>(null);
  const info = typeof window !== "undefined" ? saveInfo() : null;
  const open = (x: M) => () => { sfx("open"); setM(x); };
  const Big = ({ children, onClick, disabled, primary }: { children: React.ReactNode; onClick: () => void; disabled?: boolean; primary?: boolean }) => (
    <button disabled={disabled} onClick={() => { sfx("click"); onClick(); }}
      className={`w-full rounded-xl border-2 px-5 py-3 text-lg font-extrabold shadow-lg transition hover:scale-[1.03] active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 ${primary ? "border-amber-200 bg-gradient-to-b from-amber-300 to-amber-500 text-amber-950" : "border-white/25 bg-slate-900/70 text-amber-50 backdrop-blur hover:bg-slate-800/80"}`}>{children}</button>
  );
  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center overflow-y-auto p-4">
      <div className="pointer-events-auto absolute end-3 top-3 flex gap-2"><Btn small variant="ghost" onClick={onToggleLang}>{lang === "ar" ? "English" : "العربية"}</Btn></div>
      <div className="pointer-events-auto my-auto w-full max-w-sm py-4">
        <div className="mb-5 text-center">
          <div className="text-5xl drop-shadow-lg">👑🏰</div>
          <h1 className="mt-1 bg-gradient-to-b from-amber-100 to-amber-400 bg-clip-text text-5xl font-black leading-tight text-transparent drop-shadow-[0_3px_0_rgba(0,0,0,0.6)] sm:text-6xl">{t("صعود الممالك", "Rise of Kingdoms")}</h1>
          <p className="mt-2 rounded-lg bg-black/40 px-3 py-1 text-xs font-bold text-amber-100 backdrop-blur sm:text-sm">{t("ابنِ مملكتك بالموارد. قوِّها بالمعرفة. كن أعظم حاكم في العالم.", "Build your kingdom with resources. Make it stronger with knowledge. Become the greatest ruler in the world.")}</p>
        </div>
        <div className="space-y-2.5">
          <Big primary onClick={open("new")}>⚔️ {t("لعبة جديدة", "New Game")}</Big>
          <Big disabled={!info} onClick={onContinue}>▶️ {t("متابعة اللعبة", "Continue Game")}{info && <span className="block text-[11px] font-normal opacity-75">{t("المستوى", "Level")} {info.level} · {Math.floor(info.time / 60)} {t("دقيقة", "min")}</span>}</Big>
          <Big onClick={open("level")}>🎓 {t("اختيار المستوى التعليمي", "Select Educational Level")}<span className="block text-[11px] font-normal opacity-75">{settings.edu === 1 ? t("الصفوف 1–3", "Grades 1–3") : t("الصف التاسع", "Grade 9")}</span></Big>
          <Big onClick={open("settings")}>⚙️ {t("الإعدادات", "Settings")}</Big>
          <Big onClick={open("how")}>❓ {t("كيف تلعب", "How to Play")}</Big>
          <Big onClick={open("about")}>ℹ️ {t("حول اللعبة", "About")}</Big>
        </div>
      </div>
      {m === "new" && (
        <Modal title={`⚔️ ${t("لعبة جديدة", "New Game")}`} onClose={() => setM(null)} wide>
          <div className="space-y-4">
            <div><div className="mb-1 text-sm font-bold text-amber-300">🎓 {t("المستوى التعليمي", "Educational level")}</div><LevelPicker value={settings.edu} onChange={(edu) => setSettings({ edu })} /></div>
            <div><div className="mb-1 text-sm font-bold text-amber-300">🤖 {t("صعوبة الممالك الذكية", "Rival kingdoms difficulty")}</div><DiffPicker value={settings.diff} onChange={(diff) => setSettings({ diff })} /></div>
            <p className="rounded-lg bg-white/5 p-2 text-xs opacity-80">{t("ستبدأ بقلعة صغيرة وقرية فقيرة، ومعك 7 ممالك منافسة. ابدأ بالبناء وحل أسئلة الأكاديمية!", "You start with a small castle and a poor village, facing 7 rival kingdoms. Start building and solving Academy questions!")}</p>
            <Btn className="w-full" onClick={() => { setM(null); onNew(); }}>👑 {t("ابدأ الحكم", "Start ruling")}</Btn>
          </div>
        </Modal>
      )}
      {m === "level" && <Modal wide title={`🎓 ${t("اختيار المستوى التعليمي", "Select Educational Level")}`} onClose={() => setM(null)}><LevelPicker value={settings.edu} onChange={(edu) => setSettings({ edu })} /><p className="mt-3 text-xs opacity-75">{t("يُحفظ اختيارك ويُستخدم عند بدء لعبة جديدة، ويمكن تغييره أثناء اللعب من الإعدادات.", "Your choice is saved and used for new games; you can change it in-game from Settings.")}</p></Modal>}
      {m === "settings" && <SettingsModal onClose={() => setM(null)} />}
      {m === "how" && <HowToPlayModal onClose={() => setM(null)} />}
      {m === "about" && <AboutModal onClose={() => setM(null)} />}
    </div>
  );
}
