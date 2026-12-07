"use client";
import { useState } from "react";
import { Bar, Btn, Modal, useC, fmt } from "./ui";
import { DIFFS, Difficulty, KINGDOMS, RES, RES_EMOJI, RES_NAME, Res, SITES, BUILDINGS, BType } from "@/game/data";
import { buyPrice, buyRes, countB, marketLevel, rates, sellPrice, sellRes, startExped, workersFree, workersTotal } from "@/game/engine";
import { victoryProgress } from "@/game/engine";

// ----- shared pickers
export function LevelPicker({ value, onChange }: { value: 1 | 2; onChange: (v: 1 | 2) => void }) {
  const { t } = useC();
  const items: [1 | 2, string, string, string, string, string, string][] = [
    [1, "🧒", "المرحلة 1: الصفوف 1–3", "Level 1: Grades 1–3", "رياضيات (جمع، طرح، ضرب، قسمة، التعرف على الأعداد) ولغة عربية (حروف جر، أشكال الحروف، الأضداد، المعاني، إكمال الجمل، المفردات) بصور وألوان.", "Math (add, subtract, multiply, divide, numbers) and Arabic (prepositions, letter shapes, opposites, meanings, sentences, vocabulary) with pictures.", "🔢📜"],
    [2, "🎓", "المرحلة 2: الصف التاسع (المنهاج الفلسطيني)", "Level 2: Grade 9 (Palestinian curriculum)", "لغة عربية (وزن الفعل، الإطناب، المجرد، اسم الفاعل واسم المفعول، الصيغ النحوية) وعلوم (الكهرباء وقانون أوم: V = I × R).", "Arabic (verb patterns, elaboration, basic forms, active/passive participles, grammar) and Science (electricity & Ohm's law: V = I × R).", "📜⚡"],
  ];
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {items.map(([id, e, ar, en, dar, den, sub]) => (
        <button key={id} onClick={() => onChange(id)} className={`rounded-xl border-2 p-3 text-start transition ${value === id ? "border-amber-300 bg-amber-300/15" : "border-white/15 bg-white/5 hover:bg-white/10"}`}>
          <div className="flex items-center gap-2 text-lg font-extrabold"><span className="text-3xl">{e}</span>{t(ar, en)}</div>
          <p className="mt-1 text-xs opacity-80">{t(dar, den)}</p>
          <div className="mt-1 text-xl">{sub} {value === id && <span className="text-sm text-amber-300">✔</span>}</div>
        </button>
      ))}
    </div>
  );
}
export function DiffPicker({ value, onChange }: { value: Difficulty; onChange: (v: Difficulty) => void }) {
  const { t } = useC();
  const items: [Difficulty, string, string, string][] = [["easy", "🌱", "سهل", "Easy"], ["normal", "⚔️", "عادي", "Normal"], ["hard", "🔥", "صعب", "Hard"]];
  return (
    <div className="flex gap-2">
      {items.map(([id, e, ar, en]) => (
        <button key={id} onClick={() => onChange(id)} className={`flex-1 rounded-xl border-2 p-2 text-center font-extrabold transition ${value === id ? "border-amber-300 bg-amber-300/15" : "border-white/15 bg-white/5 hover:bg-white/10"}`}>
          <div className="text-2xl">{e}</div>{t(ar, en)}<div className="text-[10px] font-normal opacity-70">AI ×{DIFFS[id].ai}</div>
        </button>
      ))}
    </div>
  );
}

// ----- resources
export function ResourcesModal({ onClose }: { onClose: () => void }) {
  const { g, t, ls, act } = useC();
  const [tab, setTab] = useState<"overview" | "market" | "workers">("overview");
  if (!g) return null;
  const k = g.k[0], r = rates(g, 0), ml = marketLevel(g);
  const WK: [("wood" | "stone" | "food" | "explore"), string, string, string][] = [["wood", "🪵", "قطع الأخشاب", "Chop wood"], ["stone", "🪨", "جمع الحجارة", "Gather stone"], ["food", "🌾", "جمع الطعام", "Forage food"], ["explore", "🧭", "استكشاف المناطق", "Explore nearby"]];
  return (
    <Modal wide title={`📦 ${t("الموارد", "Resources")}`} onClose={onClose}>
      <div className="mb-3 flex gap-2">
        {([["overview", "📊", "نظرة عامة", "Overview"], ["market", "🏪", "السوق", "Market"], ["workers", "👷", "العمال", "Workers"]] as const).map(([id, e, ar, en]) => (
          <Btn key={id} small variant={tab === id ? "gold" : "ghost"} onClick={() => setTab(id)}>{e} {t(ar, en)}</Btn>
        ))}
      </div>
      {tab === "overview" && (
        <div className="grid gap-2 sm:grid-cols-2">
          {RES.map((res) => (
            <div key={res} className="rounded-xl bg-white/5 p-3">
              <div className="flex items-center justify-between"><span className="text-lg font-extrabold">{RES_EMOJI[res]} {t(RES_NAME[res].ar, RES_NAME[res].en)}</span><span className="text-xl font-extrabold tabular-nums">{fmt(k.res[res])}</span></div>
              <Bar v={k.res[res]} max={r.storage} color="bg-amber-400" h="h-2.5" />
              <div className="mt-1 flex justify-between text-xs opacity-85"><span>{t("السعة", "Capacity")} {fmt(r.storage)}</span><span dir="ltr" className={r[res] >= 0 ? "text-emerald-300" : "text-rose-300"}>{r[res] >= 0 ? "+" : ""}{r[res].toFixed(2)}/s</span></div>
              <div className="text-xs opacity-75">{t("مضاعف الإنتاج", "Production multiplier")}: ×{r.mult[res].toFixed(2)}{res === "food" && ` · ${t("الاستهلاك", "Consumption")} ${r.foodUse.toFixed(2)}/s`}</div>
              <div className="mt-1 text-xs opacity-75">{(Object.keys(BUILDINGS) as BType[]).filter((b) => BUILDINGS[b].prod?.[res]).map((b) => `${BUILDINGS[b].emoji}×${countB(k, b)}`).join("  ")}</div>
            </div>
          ))}
          <p className="text-xs opacity-70 sm:col-span-2">{t("ارفع الإنتاج ببناء وترقية المنشآت، البحث العلمي، الطرق، المناطق المحايدة، والإجابات الصحيحة. المستودعات تزيد السعة.", "Raise production with buildings & upgrades, research, roads, neutral sites and correct answers. Warehouses raise capacity.")}</p>
        </div>
      )}
      {tab === "market" && (
        ml < 1 ? <p className="rounded-xl bg-rose-500/15 p-4 text-center">🏪 {t("ابنِ سوقاً لفتح التجارة (المستوى 2 للمملكة).", "Build a market to enable trading (kingdom level 2).")}</p> : (
          <div className="space-y-2">
            <p className="text-xs opacity-75">{t("مستوى الأسواق", "Market levels")}: {ml} — {t("الأسعار تتحسن مع كل ترقية وبحث الاقتصاد.", "prices improve with upgrades and Economy research.")}</p>
            {(["wood", "stone", "food"] as Res[]).map((res) => (
              <div key={res} className="flex flex-wrap items-center gap-2 rounded-xl bg-white/5 p-2">
                <span className="w-28 font-extrabold">{RES_EMOJI[res]} {t(RES_NAME[res].ar, RES_NAME[res].en)} <span className="text-xs opacity-70">({fmt(k.res[res])})</span></span>
                <span className="text-xs">{t("بيع", "Sell")} 🪙{sellPrice(g, res).toFixed(2)}</span>
                {[10, 50, 100].map((a) => <Btn key={"s" + a} small variant="green" disabled={k.res[res] < a} onClick={() => act(sellRes(g, res, a), "coin")}>{t("بيع", "Sell")} {a}</Btn>)}
                <span className="ms-2 text-xs">{t("شراء", "Buy")} 🪙{buyPrice(g, res).toFixed(2)}</span>
                {[10, 50, 100].map((a) => <Btn key={"b" + a} small variant="blue" disabled={k.res.gold < Math.ceil(a * buyPrice(g, res))} onClick={() => act(buyRes(g, res, a), "coin")}>{t("شراء", "Buy")} {a}</Btn>)}
              </div>
            ))}
            <p className="text-xs opacity-70">💡 {t("بدّل الفائض بما تحتاجه، أو تفاوض مع الممالك في قائمة الدبلوماسية للحصول على صفقات أفضل.", "Trade surplus for what you need, or negotiate with kingdoms in Diplomacy for better deals.")}</p>
          </div>
        )
      )}
      {tab === "workers" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between rounded-xl bg-white/5 p-3"><span className="font-extrabold">👷 {t("العمال المتاحون", "Free workers")}</span><span className="text-xl font-extrabold">{workersFree(g)} / {workersTotal(g)}</span></div>
          <p className="text-xs opacity-75">{t("كل 4 مواطنين = عامل. كل رحلة تحتاج عاملين وتستغرق 20 ثانية.", "Every 4 citizens = 1 worker. Each trip needs 2 workers and takes 20 seconds.")}</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {WK.map(([ty, e, ar, en]) => <Btn key={ty} variant={ty === "explore" ? "blue" : "green"} disabled={workersFree(g) < 2} onClick={() => act(startExped(g, ty), "click")}>{e} {t(ar, en)}</Btn>)}
          </div>
          {g.exped.length > 0 && (
            <div className="space-y-1.5">{g.exped.map((e, i) => (
              <div key={i} className="flex items-center gap-2 rounded-lg bg-white/5 p-2 text-sm"><span>{e.type === "explore" ? "🧭" : RES_EMOJI[e.type]}</span><Bar v={e.total - e.left} max={e.total} color="bg-sky-400" /><span className="w-8 text-end tabular-nums">{e.left}s</span></div>
            ))}</div>
          )}
          <p className="text-xs opacity-70">🧭 {t("الاستكشاف قد يجد كنوزاً أو مخطوطات أو يكسبك نفوذاً في المناطق المحايدة.", "Exploring may find treasure, scrolls, or win you influence in neutral territories.")}</p>
        </div>
      )}
      <span className="hidden">{ls("")}</span>
    </Modal>
  );
}

// ----- map
export function MapModal({ onClose, onGo }: { onClose: () => void; onGo: (x: number, z: number) => void }) {
  const { g, t, ls } = useC();
  if (!g) return null;
  const hex = (c: number) => "#" + c.toString(16).padStart(6, "0");
  return (
    <Modal wide title={`🗺️ ${t("خريطة العالم", "World Map")}`} onClose={onClose}>
      <svg viewBox="-100 -100 200 200" className="mx-auto aspect-square w-full max-w-[520px] rounded-xl bg-[#7bb85a]">
        <polygon points="0,-32 32,0 0,32 -32,0" fill="none" stroke="#4aa8ea" strokeWidth="5" strokeLinejoin="round" opacity="0.9" />
        {g.k.map((k) => {
          const kd = KINGDOMS[k.id], [x, z] = kd.pos;
          return (
            <g key={k.id} className="cursor-pointer" onClick={() => { onGo(x, z); onClose(); }}>
              <circle cx={x * 0.95} cy={z * 0.95} r={8 + k.tier * 1.5} fill={hex(kd.color)} opacity="0.35" />
              <circle cx={x * 0.95} cy={z * 0.95} r="6" fill={hex(kd.color)} stroke="#fff" strokeWidth="1" />
              <text x={x * 0.95} y={z * 0.95 + 2.5} textAnchor="middle" fontSize="7">{kd.emoji}</text>
              <text x={x * 0.95} y={z * 0.95 + 16} textAnchor="middle" fontSize="5" fill="#fff" stroke="#000" strokeWidth="0.3">{ls(kd.name)}</text>
            </g>
          );
        })}
        {SITES.map((s) => {
          const o = g.sites[s.id].owner;
          return (
            <g key={s.id} className="cursor-pointer" onClick={() => { onGo(s.pos[0], s.pos[1]); onClose(); }}>
              <rect x={s.pos[0] * 0.95 - 5} y={s.pos[1] * 0.95 - 5} width="10" height="10" rx="2" fill={o < 0 ? "#999" : hex(KINGDOMS[o].color)} stroke="#fff" strokeWidth="1" />
              <text x={s.pos[0] * 0.95} y={s.pos[1] * 0.95 + 3} textAnchor="middle" fontSize="7">{s.emoji}</text>
              <text x={s.pos[0] * 0.95} y={s.pos[1] * 0.95 + 13} textAnchor="middle" fontSize="4.5" fill="#fff" stroke="#000" strokeWidth="0.3">{ls(s.name)}</text>
            </g>
          );
        })}
      </svg>
      <p className="mt-2 text-center text-xs opacity-75">{t("اضغط على مملكة أو منطقة للانتقال إليها. 🔵 النهر · ⬜ المناطق المحايدة", "Tap a kingdom or territory to jump there. 🔵 River · ⬜ Neutral territories")}</p>
    </Modal>
  );
}

// ----- settings
export function SettingsModal({ onClose }: { onClose: () => void }) {
  const { settings, setSettings, t } = useC();
  const sl = (label: string, key: "master" | "music" | "sfx" | "amb") => (
    <label className="flex items-center gap-3 text-sm"><span className="w-28">{label}</span>
      <input type="range" min={0} max={1} step={0.05} value={settings.vol[key]} onChange={(e) => setSettings({ vol: { ...settings.vol, [key]: Number(e.target.value) } })} className="flex-1 accent-amber-400" />
      <span className="w-8 text-end tabular-nums">{Math.round(settings.vol[key] * 100)}</span></label>
  );
  return (
    <Modal title={`⚙️ ${t("الإعدادات", "Settings")}`} onClose={onClose}>
      <div className="space-y-4">
        <div><div className="mb-1 text-sm font-bold text-amber-300">🌐 {t("اللغة", "Language")}</div>
          <div className="flex gap-2"><Btn small variant={settings.lang === "ar" ? "gold" : "ghost"} onClick={() => setSettings({ lang: "ar" })}>العربية</Btn><Btn small variant={settings.lang === "en" ? "gold" : "ghost"} onClick={() => setSettings({ lang: "en" })}>English</Btn></div></div>
        <div><div className="mb-1 text-sm font-bold text-amber-300">🤖 {t("صعوبة ذكاء الممالك", "AI difficulty")}</div><DiffPicker value={settings.diff} onChange={(diff) => setSettings({ diff })} /></div>
        <div><div className="mb-1 text-sm font-bold text-amber-300">🎓 {t("المستوى التعليمي", "Educational level")}</div><LevelPicker value={settings.edu} onChange={(edu) => setSettings({ edu })} /></div>
        <div><div className="mb-1 text-sm font-bold text-amber-300">🖥️ {t("جودة الرسوميات", "Graphics quality")}</div>
          <div className="flex flex-wrap gap-2">{(["auto", "low", "medium", "high"] as const).map((q) => <Btn key={q} small variant={settings.quality === q ? "gold" : "ghost"} onClick={() => setSettings({ quality: q })}>{q === "auto" ? t("تلقائي", "Auto") : q === "low" ? t("منخفضة", "Low") : q === "medium" ? t("متوسطة", "Medium") : t("عالية", "High")}</Btn>)}</div>
          <p className="mt-1 text-xs opacity-70">{t("التلقائي يختار حسب قدرة جهازك ويخفض الجودة إذا انخفض الأداء.", "Auto picks by your device and lowers quality if performance drops.")}</p></div>
        <div className="space-y-2"><div className="text-sm font-bold text-amber-300">🔊 {t("الصوت", "Audio")}</div>
          {sl(t("الصوت العام", "Master"), "master")}{sl(t("الموسيقى", "Music"), "music")}{sl(t("المؤثرات", "Effects"), "sfx")}{sl(t("أجواء الطبيعة", "Ambience"), "amb")}</div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={settings.autosave} onChange={(e) => setSettings({ autosave: e.target.checked })} className="h-4 w-4 accent-amber-400" />{t("حفظ تلقائي كل 20 ثانية", "Autosave every 20 seconds")}</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={settings.music} onChange={(e) => setSettings({ music: e.target.checked })} className="h-4 w-4 accent-amber-400" />{t("تشغيل الموسيقى", "Play music")}</label>
      </div>
    </Modal>
  );
}

export function HowToPlayModal({ onClose }: { onClose: () => void }) {
  const { t } = useC();
  const S: [string, string, string, string][] = [
    ["🎯", "الهدف", "Goal", "حوّل مملكتك الصغيرة إلى أقوى مملكة في العالم: ابنِ بالموارد، وقوِّها بالمعرفة. يمكنك الفوز بالاقتصاد (10000 ذهب)، أو التقنية (كل الأبحاث)، أو النفوذ (توسع كامل + 3 مناطق)، أو الدبلوماسية (4 تحالفات)."],
    ["🖱️", "التحكم", "Controls", "الفأرة: اسحب للتحرك، العجلة للتقريب. لوحة المفاتيح: WASD أو الأسهم للتحرك، Q/E للدوران، +/− للتقريب. اللمس: إصبع واحد للسحب، إصبعان للتقريب والتدوير، اضغط على الأرض للبناء."],
    ["🏗️", "البناء", "Building", "اضغط على أرض فارغة ثم اختر مبنى. المزارع للطعام، معامل الخشب للخشب، المحاجر للحجر، الأسواق للذهب، المنازل للسكان، المستودعات للتخزين. رقِّ المباني لتتغير أشكالها وتزيد قوتها."],
    ["🎓", "الأكاديمية الملكية", "Royal Academy", "أجب عن الأسئلة لتكسب ذهباً وموارد ونقاط بحث وخبرة. الإجابات المتتالية تعطي دفعات إنتاج وخصومات وقسائم ترقية مجانية. الخطأ لا يضر مملكتك — يمكنك إعادة المحاولة!"],
    ["🔬", "الأبحاث", "Research", "أنفق نقاط البحث في أربعة فروع: الاقتصاد والزراعة والهندسة والتعليم. كل بحث له أثر واضح."],
    ["🤝", "الدبلوماسية", "Diplomacy", "كوّن علاقات مع 7 ممالك: أرسل مبعوثين وهدايا، وقّع اتفاقيات تجارة، افتح طرقاً تجارية، بادل الموارد، وكوّن تحالفات. تنافس معهم على المناطق المحايدة بإرسال وفود أو بتحدي المعرفة."],
    ["🗺️", "التوسع", "Expansion", "حقق شروط المستوى والسكان والموارد والأبحاث لتوسيع أراضيك وفتح مواقع بناء جديدة."],
    ["💾", "الحفظ", "Saving", "يُحفظ التقدم تلقائياً في متصفحك. استخدم زر 💾 للحفظ اليدوي و«متابعة اللعبة» للعودة."],
  ];
  return (
    <Modal wide title={`❓ ${t("كيف تلعب", "How to Play")}`} onClose={onClose}>
      <div className="space-y-2">{S.map(([e, ar, en, txt]) => (
        <div key={en} className="rounded-xl bg-white/5 p-3"><div className="font-extrabold text-amber-300">{e} {t(ar, en)}</div><p className="mt-1 text-sm leading-relaxed opacity-90">{t(txt, ENTEXT[en])}</p></div>
      ))}</div>
    </Modal>
  );
}
const ENTEXT: Record<string, string> = {
  Goal: "Turn your tiny kingdom into the strongest in the world: build with resources, strengthen it with knowledge. Win through economy (10,000 gold), technology (all research), territory (full expansion + 3 sites) or diplomacy (4 alliances).",
  Controls: "Mouse: drag to pan, wheel to zoom. Keyboard: WASD/arrows to move, Q/E to rotate, +/− to zoom. Touch: one finger to pan, two fingers to zoom and rotate, tap land to build.",
  Building: "Tap an empty plot and pick a building. Farms make food, lumber mills wood, quarries stone, markets gold, houses raise population, warehouses add storage. Upgrade buildings to change their look and boost their power.",
  "Royal Academy": "Answer questions to earn gold, resources, research points and XP. Streaks give production boosts, discounts and free upgrade vouchers. Mistakes never harm your kingdom — just try again!",
  Research: "Spend research points on four branches: Economy, Agriculture, Engineering and Education. Each research has a clear effect.",
  Diplomacy: "Build relations with 7 kingdoms: send envoys and gifts, sign trade agreements, open trade routes, exchange resources and form alliances. Compete for neutral territories with envoys or knowledge contests.",
  Expansion: "Meet level, population, resource and research requirements to expand your land and unlock new building plots.",
  Saving: "Progress autosaves in your browser. Use 💾 for a manual save and “Continue Game” to return.",
};

export function AboutModal({ onClose }: { onClose: () => void }) {
  const { t } = useC();
  return (
    <Modal title={`ℹ️ ${t("عن اللعبة", "About")}`} onClose={onClose}>
      <div className="space-y-3 text-sm leading-relaxed">
        <p><b className="text-amber-300">{t("صعود الممالك", "Rise of Kingdoms")}</b> — {t("ابنِ مملكتك بالموارد. قوِّها بالمعرفة. كن أعظم حاكم في العالم.", "Build your kingdom with resources. Make it stronger with knowledge. Become the greatest ruler in the world.")}</p>
        <p>{t("لعبة استراتيجية تعليمية ثلاثية الأبعاد: 8 ممالك، اقتصاد، أبحاث، دبلوماسية، وأسئلة منهجية للصفوف 1–3 والصف التاسع (المنهاج الفلسطيني).", "A 3D educational strategy game: 8 kingdoms, economy, research, diplomacy and curriculum questions for Grades 1–3 and Grade 9 (Palestinian curriculum).")}</p>
        <div className="rounded-xl border border-amber-300/40 bg-amber-400/10 p-3">
          <b>⚠️ {t("ملاحظة تقنية صريحة", "Honest technical note")}</b>
          <p className="mt-1">{t("هذه النسخة لم تُبنَ بمحرك Unity. بيئة التطوير هنا لا تتيح تصدير Unity WebGL (لا يوجد محرر Unity ولا ترخيص ولا أدوات بناء). لذلك بُنيت اللعبة بتقنيات ويب أصلية: Three.js (WebGL) مع Next.js وReact. تدعم مستويات جودة منخفضة/متوسطة/عالية، وLOD، وتظليلاً محسّناً، وتحكماً بلوحة المفاتيح والفأرة واللمس.", "This version is NOT built with Unity. The development environment cannot export Unity WebGL (no Unity Editor, license or build tools). It is built with native web technology instead: Three.js (WebGL) with Next.js and React. It offers Low/Medium/High graphics, LOD, optimized shadows and keyboard, mouse and touch controls.")}</p>
        </div>
        <p className="text-xs opacity-70">{t("الأسئلة أصلية ومستوحاة من المنهاج وليست منقولة من كتب مدرسية.", "Questions are original and curriculum-inspired, not copied from textbooks.")}</p>
      </div>
    </Modal>
  );
}

export function VictoryModal({ onClose }: { onClose: () => void }) {
  const { g, t } = useC();
  if (!g) return null;
  const v = victoryProgress(g).find((x) => x.key === g.won);
  return (
    <Modal title={`👑 ${t("نصر عظيم!", "Great Victory!")}`} onClose={onClose}>
      <div className="py-4 text-center">
        <div className="text-7xl">🏆</div>
        <p className="mt-3 text-xl font-extrabold text-amber-300">{t("لقد أصبحت أعظم حاكم في العالم!", "You are the greatest ruler in the world!")}</p>
        {v && <p className="mt-2 text-sm">{v.emoji} {t(v.ar, v.en)}</p>}
        <p className="mt-2 text-xs opacity-75">{t("يمكنك متابعة اللعب لتحقيق طرق فوز أخرى.", "You can keep playing to achieve other victories.")}</p>
        <div className="mt-4"><Btn onClick={onClose}>{t("متابعة الحكم", "Keep ruling")}</Btn></div>
      </div>
    </Modal>
  );
}
