"use client";
import { useEffect, useState } from "react";
import { Bar, Btn, CostRow, Panel, fmt, fmtRate, useC } from "./ui";
import {
  BRANCHES, BUILDINGS, BUILD_ORDER, BType, KINGDOMS, MISSIONS, RES, RESEARCH, RES_EMOJI, RES_NAME, Res, SITES, TIER_REQ, lvlMul, plotTier, xpNeed, MAX_LEVEL,
} from "@/game/data";
import {
  acceptOffer, accuracy, activeMissions, build, buyResearch, canResearch, claimMission, declineOffer, demolish, exchange, expandTier, freePlots,
  giveGift, investInfluence, metric, playerCost, proposeAlliance, quote, rankOf, rates, requestRoute, scoreOf, sendEnvoy, signTrade, tierStatus, upgrade, victoryProgress, canAfford, workersTotal,
} from "@/game/engine";
import { SUBJECTS } from "@/game/questions";

// ---------------------------------------------------------------- TOP BAR
export function TopBar({ onMenu, onSettings, onSave, speed, setSpeed, onToggleLang }: { onMenu: () => void; onSettings: () => void; onSave: () => void; speed: number; setSpeed: (n: number) => void; onToggleLang: () => void }) {
  const { g, t, ls, lang } = useC();
  if (!g) return null;
  const k = g.k[0], r = rates(g, 0);
  const need = xpNeed(g.level);
  return (
    <div className="pointer-events-auto flex flex-nowrap items-center gap-1.5 overflow-x-auto rounded-xl border border-amber-200/20 bg-slate-900/85 p-1.5 text-amber-50 shadow-lg backdrop-blur-md sm:flex-wrap sm:gap-2 sm:overflow-visible sm:p-2 [&>*]:shrink-0">
      <div className="flex min-w-[120px] items-center gap-2 rounded-lg bg-black/30 px-2 py-1">
        <div className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-b from-amber-300 to-amber-600 text-sm font-extrabold text-amber-950">{g.level}</div>
        <div className="min-w-[70px] flex-1">
          <div className="text-[11px] font-bold leading-tight">{ls(KINGDOMS[0].name)}</div>
          <Bar v={g.level >= MAX_LEVEL ? 1 : g.xp} max={g.level >= MAX_LEVEL ? 1 : need} color="bg-violet-400" h="h-1.5" />
          <div className="text-[10px] opacity-70">{t("المستوى", "Level")} {g.level} · {g.level >= MAX_LEVEL ? "MAX" : `${Math.floor(g.xp)}/${need}`}</div>
        </div>
      </div>
      {RES.map((res) => {
        const net = r[res];
        return (
          <div key={res} title={`${t(RES_NAME[res].ar, RES_NAME[res].en)} — ${t("السعة", "Capacity")} ${fmt(r.storage)}`} className="flex items-center gap-1.5 rounded-lg bg-black/30 px-2 py-1">
            <span className="text-xl leading-none">{RES_EMOJI[res]}</span>
            <div className="leading-tight">
              <div className="text-sm font-extrabold tabular-nums">{fmt(k.res[res])}</div>
              <div className={`text-[10px] tabular-nums ${net >= 0 ? "text-emerald-300" : "text-rose-300"}`} dir="ltr">{fmtRate(net)}/s</div>
            </div>
          </div>
        );
      })}
      <div className="flex items-center gap-1.5 rounded-lg bg-black/30 px-2 py-1" title={t("السكان / السعة", "Population / capacity")}>
        <span className="text-xl leading-none">👥</span>
        <div className="leading-tight"><div className="text-sm font-extrabold tabular-nums">{Math.floor(k.pop)}<span className="text-[10px] opacity-70">/{Math.floor(r.popCap)}</span></div><div className="text-[10px] opacity-70">👷 {workersTotal(g)}</div></div>
      </div>
      <div className="flex items-center gap-1.5 rounded-lg bg-black/30 px-2 py-1" title={t("نقاط البحث", "Research points")}>
        <span className="text-xl leading-none">🔬</span>
        <div className="leading-tight"><div className="text-sm font-extrabold tabular-nums">{Math.floor(g.rp)}</div><div className="text-[10px] text-sky-300" dir="ltr">{fmtRate(r.rp)}/s</div></div>
      </div>
      {(g.buffs.scholar > 0 || g.buffs.discount > 0 || g.stats.vouchers > 0) && (
        <div className="flex flex-wrap items-center gap-1 text-[11px] font-bold">
          {g.buffs.scholar > 0 && <span className="rounded-full bg-amber-400/25 px-2 py-0.5" title={t("دفعة العلماء +25% إنتاج", "Scholar boost +25% production")}>✨ {g.buffs.scholar}s</span>}
          {g.buffs.discount > 0 && <span className="rounded-full bg-emerald-400/25 px-2 py-0.5" title={t("خصم بناء 15%", "15% build discount")}>🏗️ {g.buffs.discount}s</span>}
          {g.stats.vouchers > 0 && <span className="rounded-full bg-fuchsia-400/25 px-2 py-0.5" title={t("قسائم ترقية مجانية", "Free upgrade vouchers")}>🎟️ {g.stats.vouchers}</span>}
        </div>
      )}
      <div className="ms-auto flex items-center gap-1">
        {[0, 1, 2, 3].map((s) => (
          <button key={s} onClick={() => setSpeed(s)} className={`h-8 min-w-8 rounded-md px-1.5 text-xs font-extrabold ${speed === s ? "bg-amber-400 text-amber-950" : "bg-white/10 hover:bg-white/20"}`}>{s === 0 ? "⏸" : `${s}x`}</button>
        ))}
        <button onClick={onSave} title={t("حفظ", "Save")} className="h-8 w-8 rounded-md bg-white/10 hover:bg-white/20">💾</button>
        <button onClick={onToggleLang} title="Language" className="h-8 rounded-md bg-white/10 px-2 text-xs font-extrabold hover:bg-white/20">{lang === "ar" ? "EN" : "ع"}</button>
        <button onClick={onSettings} title={t("الإعدادات", "Settings")} className="h-8 w-8 rounded-md bg-white/10 hover:bg-white/20">⚙️</button>
        <button onClick={onMenu} title={t("القائمة", "Menu")} className="h-8 w-8 rounded-md bg-white/10 hover:bg-white/20">🏠</button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- LEFT PANEL
export function LeftPanel({ onAcademy }: { onAcademy: () => void }) {
  const { g, t, ls, act, refresh } = useC();
  if (!g) return null;
  const ms = activeMissions(g), ts = tierStatus(g);
  return (
    <div className="pointer-events-auto flex max-h-full w-[min(310px,88vw)] flex-col gap-2 overflow-y-auto pb-1">
      <Panel title={`📜 ${t("مهام المملكة", "Kingdom Missions")}`}>
        {ms.length === 0 && <p className="text-xs opacity-70">{t("أنجزت كل المهام! 👑", "All missions completed! 👑")}</p>}
        <div className="space-y-2">
          {ms.map((m) => {
            const cur = Math.min(m.target, metric(g, m.metric)), done = cur >= m.target;
            return (
              <div key={m.id} className={`rounded-lg border p-2 ${done ? "border-emerald-300/60 bg-emerald-500/15" : "border-white/10 bg-black/20"}`}>
                <div className="text-xs font-bold">{ls(m.text)}</div>
                <div className="my-1 flex items-center gap-2"><Bar v={cur} max={m.target} color={done ? "bg-emerald-400" : "bg-amber-400"} /><span className="text-[10px] tabular-nums opacity-80">{fmt(cur)}/{fmt(m.target)}</span></div>
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] opacity-90">{(["gold", "wood", "stone", "food"] as Res[]).filter((r) => m.reward[r]).map((r) => `${RES_EMOJI[r]}${m.reward[r]} `)}{m.reward.rp ? `🔬${m.reward.rp} ` : ""}{m.reward.xp ? `⭐${m.reward.xp}` : ""}</span>
                  <Btn small variant="green" disabled={!done} onClick={() => act(claimMission(g, m.id), "collect")}>{t("استلام", "Claim")}</Btn>
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-1 text-[10px] opacity-60">{g.claimed.length}/{MISSIONS.length}</div>
      </Panel>

      <Panel title={`🗺️ ${t("أهداف التوسع", "Expansion Objectives")}`}>
        {!ts ? <p className="text-xs">{t("وصلت لأقصى توسع للأراضي!", "Maximum territory reached!")}</p> : (
          <>
            <div className="mb-1 text-xs font-bold">{t("التوسع إلى المستوى", "Expand to level")} {ts.next}</div>
            <ul className="space-y-0.5 text-xs">
              {ts.reqs.map((r, i) => <li key={i} className={r.ok ? "text-emerald-300" : "text-rose-200"}>{r.ok ? "✔" : "✖"} {ls(r.label)}</li>)}
              <li className={ts.afford ? "text-emerald-300" : "text-rose-200"}>{ts.afford ? "✔" : "✖"} <CostRow cost={ts.req.cost} res={g.k[0].res} /></li>
            </ul>
            <div className="mt-2"><Btn small disabled={!ts.ok} onClick={() => act(expandTier(g), "build")}>🏰 {t("وسّع الأراضي", "Expand territory")}</Btn></div>
          </>
        )}
      </Panel>

      <Panel title={`🎓 ${t("التحديات التعليمية", "Educational Challenges")}`}>
        <div className="grid grid-cols-3 gap-1 text-center text-[11px]">
          <div className="rounded bg-black/25 p-1"><div className="text-base font-extrabold">{g.stats.correct}</div>{t("صحيحة", "Correct")}</div>
          <div className="rounded bg-black/25 p-1"><div className="text-base font-extrabold">{accuracy(g)}%</div>{t("الدقة", "Accuracy")}</div>
          <div className="rounded bg-black/25 p-1"><div className="text-base font-extrabold">🔥{g.stats.streak}</div>{t("متتالية", "Streak")}</div>
        </div>
        <div className="mt-2 space-y-1 text-[11px]">
          {Object.entries(g.stats.bySubject).map(([s, v]) => (
            <div key={s} className="flex items-center gap-2"><span className="w-20 truncate">{SUBJECTS[s as keyof typeof SUBJECTS].emoji} {t(SUBJECTS[s as keyof typeof SUBJECTS].ar, SUBJECTS[s as keyof typeof SUBJECTS].en)}</span><Bar v={v.c} max={v.c + v.w} /><span className="tabular-nums">{v.c}/{v.c + v.w}</span></div>
          ))}
        </div>
        <p className="mt-2 text-[11px] opacity-80">{t("كل 3 إجابات متتالية = دفعة إنتاج، كل 5 = خصم بناء، كل 10 = قسيمة ترقية.", "Every 3 streak = production boost, every 5 = build discount, every 10 = free upgrade voucher.")}</p>
        <div className="mt-2"><Btn onClick={onAcademy} className="w-full">🎓 {t("ادخل الأكاديمية الملكية", "Enter the Royal Academy")}</Btn></div>
      </Panel>
      <button className="hidden" onClick={refresh} />
    </div>
  );
}

// ---------------------------------------------------------------- RIGHT PANEL
export type Tab = "build" | "research" | "diplomacy" | "kingdom";
export function RightPanel({ tab, setTab, selPlot, setSelPlot, onFocusPlot, selKingdom, onDuel, onFocus, onClose }: {
  tab: Tab; setTab: (t: Tab) => void; selPlot: number | null; setSelPlot: (p: number | null) => void; onFocusPlot: (p: number) => void;
  selKingdom: number | null; onDuel: (sid: number) => void; onFocus: (x: number, z: number) => void; onClose: () => void;
}) {
  const { t, g } = useC();
  const tabs: [Tab, string, string, string][] = [["build", "🏗️", "البناء", "Build"], ["research", "🔬", "الأبحاث", "Research"], ["diplomacy", "🤝", "الدبلوماسية", "Diplomacy"], ["kingdom", "👑", "المملكة", "Kingdom"]];
  const offers = g?.offers.length ?? 0;
  return (
    <div className="pointer-events-auto flex max-h-full w-[min(380px,94vw)] flex-col overflow-hidden rounded-xl border border-amber-200/20 bg-slate-900/90 text-amber-50 shadow-xl backdrop-blur-md">
      <div className="flex items-center gap-1 border-b border-white/10 bg-black/30 p-1">
        {tabs.map(([id, e, ar, en]) => (
          <button key={id} onClick={() => setTab(id)} className={`relative flex-1 rounded-lg px-1 py-1.5 text-[11px] font-extrabold sm:text-xs ${tab === id ? "bg-amber-400 text-amber-950" : "hover:bg-white/10"}`}>
            <span className="block text-base leading-none">{e}</span>{t(ar, en)}
            {id === "diplomacy" && offers > 0 && <span className="absolute -top-1 end-1 rounded-full bg-rose-500 px-1.5 text-[10px] text-white">{offers}</span>}
          </button>
        ))}
        <button onClick={onClose} className="h-9 w-8 rounded-lg hover:bg-white/10 md:hidden">✕</button>
      </div>
      <div className="overflow-y-auto p-2.5">
        {tab === "build" && <BuildTab selPlot={selPlot} setSelPlot={setSelPlot} onFocusPlot={onFocusPlot} />}
        {tab === "research" && <ResearchTab />}
        {tab === "diplomacy" && <DiplomacyTab selKingdom={selKingdom} onDuel={onDuel} onFocus={onFocus} />}
        {tab === "kingdom" && <KingdomTab onFocus={onFocus} />}
      </div>
    </div>
  );
}

function effectLines(type: BType, level: number, t: (a: string, b: string) => string): string[] {
  const d = BUILDINGS[type], lm = lvlMul(level), out: string[] = [];
  if (d.prod) for (const key in d.prod) { const v = (d.prod[key as keyof typeof d.prod] ?? 0) * lm; out.push(`${key === "rp" ? "🔬" : RES_EMOJI[key as Res]} +${v.toFixed(2)}/s`); }
  if (d.pop) out.push(`👥 +${Math.round(d.pop * lm)}`);
  if (d.storage) out.push(`📦 +${Math.round(d.storage * lm)}`);
  if (d.edu) out.push(`🎓 +${Math.round(d.edu * lm * 100)}% ${t("مكافآت", "rewards")}`);
  if (d.defense) out.push(`🛡️ +${d.defense * level}`);
  if (d.prestige) out.push(`🏅 +${d.prestige * level}`);
  if (d.road) out.push(`🛤️ +${(d.road * level * 0.7 * 100).toFixed(1)}%`);
  return out;
}

function BuildTab({ selPlot, setSelPlot, onFocusPlot }: { selPlot: number | null; setSelPlot: (p: number | null) => void; onFocusPlot: (p: number) => void }) {
  const { g, t, ls, act, toast } = useC();
  if (!g) return null;
  const k = g.k[0];
  const pl = selPlot !== null ? k.plots[selPlot] : undefined;
  const d = pl ? BUILDINGS[pl.type] : null;
  const doBuild = (type: BType) => {
    let target = selPlot !== null && !k.plots[selPlot] && plotTier(selPlot) <= k.tier ? selPlot : null;
    if (target === null) { const f = freePlots(k); if (!f.length) { toast(t("لا توجد أراضٍ فارغة. وسّع أراضيك!", "No free land. Expand your territory!"), "warn"); return; } target = f[0]; }
    if (act(build(g, target, type), "build")) { setSelPlot(target); onFocusPlot(target); }
  };
  return (
    <div className="space-y-2.5">
      {selPlot !== null && (
        <div className="rounded-xl border border-amber-300/30 bg-black/25 p-2.5">
          {pl && d ? (
            <>
              <div className="flex items-center gap-2"><span className="text-3xl">{d.emoji}</span><div><div className="font-extrabold">{ls(d.name)}</div><div className="text-xs text-amber-300">{t("المستوى", "Level")} {pl.level}/{d.max}</div></div></div>
              <p className="mt-1 text-xs opacity-80">{ls(d.desc)}</p>
              <div className="mt-1 flex flex-wrap gap-1.5 text-xs">{effectLines(pl.type, pl.level, t).map((e, i) => <span key={i} className="rounded-full bg-white/10 px-2 py-0.5">{e}</span>)}</div>
              {pl.level < d.max ? (
                <div className="mt-2 rounded-lg bg-white/5 p-2">
                  <div className="text-xs font-bold">⬆️ {t("ترقية إلى المستوى", "Upgrade to level")} {pl.level + 1}</div>
                  <div className="my-1 flex flex-wrap gap-1.5 text-[11px] opacity-90">{effectLines(pl.type, pl.level + 1, t).map((e, i) => <span key={i} className="rounded-full bg-emerald-400/15 px-2 py-0.5">{e}</span>)}</div>
                  <CostRow cost={playerCost(g, pl.type, pl.level + 1)} res={k.res} />
                  {g.level < d.unlock + pl.level * 2 && <div className="text-[11px] text-rose-300">🔒 {t("يتطلب مستوى المملكة", "Requires kingdom level")} {d.unlock + pl.level * 2}</div>}
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    <Btn small variant="green" onClick={() => act(upgrade(g, selPlot), "build")}>{t("ترقية", "Upgrade")}</Btn>
                    {g.stats.vouchers > 0 && <Btn small variant="blue" onClick={() => act(upgrade(g, selPlot, true), "build")}>🎟️ {t("استخدم قسيمة", "Use voucher")}</Btn>}
                  </div>
                </div>
              ) : <p className="mt-2 text-xs text-emerald-300">⭐ {t("أعلى مستوى!", "Max level!")}</p>}
              {!d.unique && <div className="mt-2"><Btn small variant="red" onClick={() => act(demolish(g, selPlot), "click")}>🧱 {t("هدم (استرداد 50%)", "Demolish (50% refund)")}</Btn></div>}
            </>
          ) : plotTier(selPlot) > k.tier ? (
            <p className="text-sm">🔒 {t(`هذه الأرض تُفتح عند توسيع الأراضي إلى المستوى ${plotTier(selPlot)}.`, `This land unlocks at territory level ${plotTier(selPlot)}.`)}</p>
          ) : (
            <p className="text-sm">🟩 {t("أرض فارغة — اختر مبنى من القائمة لبنائه هنا.", "Empty land — pick a building below to place it here.")}</p>
          )}
        </div>
      )}
      {selPlot === null && <p className="rounded-lg bg-white/5 p-2 text-xs opacity-80">{t("اضغط على أرض في الخريطة أو اختر مبنى لبنائه في أول أرض فارغة.", "Tap a plot on the map, or pick a building to place on the first free plot.")}</p>}
      <div className="space-y-1.5">
        {BUILD_ORDER.map((type) => {
          const b = BUILDINGS[type], cost = playerCost(g, type, 1), locked = g.level < b.unlock, aff = canAfford(k.res, cost);
          return (
            <button key={type} disabled={locked} onClick={() => doBuild(type)} className={`flex w-full items-start gap-2 rounded-lg border p-2 text-start transition ${locked ? "border-white/5 bg-black/30 opacity-50" : aff ? "border-emerald-300/30 bg-white/5 hover:bg-white/15" : "border-white/10 bg-white/5 hover:bg-white/10"}`}>
              <span className="text-2xl">{b.emoji}</span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2"><span className="text-sm font-extrabold">{ls(b.name)}</span><span className="text-[10px] opacity-70">{k && Object.values(k.plots).filter((p) => p.type === type).length}×</span></span>
                <span className="block text-[11px] leading-snug opacity-75">{ls(b.desc)}</span>
                {locked ? <span className="text-[11px] text-rose-300">🔒 {t("يُفتح عند المستوى", "Unlocks at level")} {b.unlock}</span> : <CostRow cost={cost} res={k.res} />}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ResearchTab() {
  const { g, t, ls, act } = useC();
  if (!g) return null;
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between rounded-lg bg-sky-500/15 p-2 text-sm font-bold"><span>🔬 {t("نقاط البحث", "Research points")}</span><span className="text-lg">{Math.floor(g.rp)}</span></div>
      <p className="text-xs opacity-75">{t("اكسب نقاط البحث من الأكاديمية والمكتبات والمدارس ومراكز الأبحاث.", "Earn research points from the Academy, libraries, schools and research centers.")}</p>
      {BRANCHES.map((b) => (
        <div key={b.id}>
          <div className="mb-1 text-sm font-extrabold text-amber-300">{b.emoji} {t(b.name.ar, b.name.en)}</div>
          <div className="space-y-1.5">
            {RESEARCH.filter((n) => n.branch === b.id).map((n) => {
              const s = canResearch(g, n);
              return (
                <div key={n.id} className={`flex items-center gap-2 rounded-lg border p-2 ${s === "done" ? "border-emerald-300/50 bg-emerald-500/15" : s === "locked" ? "border-white/5 bg-black/30 opacity-55" : "border-white/10 bg-white/5"}`}>
                  <span className="text-2xl">{n.emoji}</span>
                  <div className="min-w-0 flex-1"><div className="text-xs font-extrabold">{ls(n.name)} <span className="opacity-60">T{n.tier}</span></div><div className="text-[11px] opacity-80">{ls(n.desc)}</div></div>
                  {s === "done" ? <span className="text-lg">✅</span> : s === "locked" ? <span>🔒</span> : <Btn small variant={s === "ok" ? "green" : "ghost"} onClick={() => act(buyResearch(g, n.id), "levelup")}>🔬 {n.cost}</Btn>}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

function DiplomacyTab({ selKingdom, onDuel, onFocus }: { selKingdom: number | null; onDuel: (sid: number) => void; onFocus: (x: number, z: number) => void }) {
  const { g, t, ls, act } = useC();
  const [open, setOpen] = useState<number | null>(selKingdom);
  const [give, setGive] = useState<Res>("wood");
  const [want, setWant] = useState<Res>("food");
  const [amt, setAmt] = useState(50);
  useEffect(() => { if (selKingdom) setOpen(selKingdom); }, [selKingdom]);
  if (!g) return null;
  const me = g.k[0];
  const relColor = (v: number) => (v >= 55 ? "bg-emerald-400" : v >= 20 ? "bg-amber-400" : "bg-rose-400");
  return (
    <div className="space-y-3">
      {g.offers.length > 0 && (
        <div>
          <div className="mb-1 text-sm font-extrabold text-amber-300">📨 {t("عروض واردة", "Incoming offers")}</div>
          <div className="space-y-1.5">
            {g.offers.map((o) => (
              <div key={o.id} className="rounded-lg border border-amber-300/40 bg-amber-400/10 p-2 text-xs">
                <div className="font-bold">{KINGDOMS[o.k].emoji} {ls(KINGDOMS[o.k].name)}</div>
                {o.kind === "alliance" ? <div>{t("تقترح عليك تحالفاً!", "proposes an alliance!")}</div> : <div>{t("تعطيك", "gives you")} {RES_EMOJI[o.give]} {o.gAmt} {t("مقابل", "for")} {RES_EMOJI[o.want]} {o.wAmt}</div>}
                <div className="mt-1 flex items-center gap-1.5"><Btn small variant="green" onClick={() => act(acceptOffer(g, o.id), "collect")}>✔ {t("قبول", "Accept")}</Btn><Btn small variant="ghost" onClick={() => declineOffer(g, o.id)}>✖</Btn><span className="ms-auto opacity-60">{o.left}s</span></div>
              </div>
            ))}
          </div>
        </div>
      )}
      <div>
        <div className="mb-1 text-sm font-extrabold text-amber-300">🏰 {t("الممالك", "Kingdoms")}</div>
        <div className="space-y-1.5">
          {g.k.slice(1).map((k) => {
            const kd = KINGDOMS[k.id], isOpen = open === k.id, rel = Math.round(k.relation);
            return (
              <div key={k.id} className={`rounded-lg border ${isOpen ? "border-amber-300/50 bg-white/10" : "border-white/10 bg-white/5"}`}>
                <button className="flex w-full items-center gap-2 p-2 text-start" onClick={() => { setOpen(isOpen ? null : k.id); onFocus(kd.pos[0], kd.pos[1]); }}>
                  <span className="grid h-8 w-8 place-items-center rounded-full text-lg" style={{ background: "#" + kd.color.toString(16).padStart(6, "0") }}>{kd.emoji}</span>
                  <span className="min-w-0 flex-1"><span className="block text-sm font-extrabold">{ls(kd.name)}</span><span className="flex items-center gap-1.5"><Bar v={rel + 100} max={200} color={relColor(rel)} h="h-1.5" /><span className="text-[10px] tabular-nums">{rel}</span></span></span>
                  <span className="text-xs">{k.ally ? "🤝" : ""}{k.route ? "🛤️" : ""}{k.trade ? "📜" : ""}</span>
                </button>
                {isOpen && (
                  <div className="space-y-2 border-t border-white/10 p-2 text-xs">
                    <p className="opacity-80">{ls(kd.desc)}</p>
                    <p>🧠 {t("تفعل الآن:", "Doing now:")} <b>{ls(k.last)}</b></p>
                    <p className="opacity-80">⭐ {scoreOf(g, k.id)} · 👥 {Math.floor(k.pop)} · 🗺️ {k.tier}</p>
                    <div className="flex flex-wrap gap-1.5">
                      <Btn small variant="blue" onClick={() => act(sendEnvoy(g, k.id), "click")}>📨 {t("مبعوث (40🪙)", "Envoy (40🪙)")}</Btn>
                      <Btn small variant="ghost" onClick={() => act(giveGift(g, k.id, "food", 40), "collect")}>🎁 {t("هدية 40🌾", "Gift 40🌾")}</Btn>
                      <Btn small variant="ghost" onClick={() => act(giveGift(g, k.id, "wood", 40), "collect")}>🎁 {t("هدية 40🪵", "Gift 40🪵")}</Btn>
                      <Btn small variant="green" disabled={k.trade} onClick={() => act(signTrade(g, k.id), "coin")}>📜 {k.trade ? t("اتفاقية موقعة", "Trade signed") : t("اتفاقية تجارة (100🪙)", "Trade deal (100🪙)")}</Btn>
                      <Btn small variant="green" disabled={k.route || !k.trade} onClick={() => act(requestRoute(g, k.id), "coin")}>🛤️ {k.route ? t("الطريق مفتوح", "Route open") : t("طلب طريق تجاري", "Request trade route")}</Btn>
                      <Btn small variant="gold" disabled={k.ally} onClick={() => act(proposeAlliance(g, k.id), "levelup")}>🤝 {k.ally ? t("متحالفان", "Allied") : t("اقتراح تحالف", "Propose alliance")}</Btn>
                    </div>
                    <div className="rounded-lg bg-black/25 p-2">
                      <div className="mb-1 font-bold">🔁 {t("تبادل الموارد", "Exchange resources")}</div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <select value={give} onChange={(e) => setGive(e.target.value as Res)} className="rounded bg-slate-700 p-1">{RES.map((r) => <option key={r} value={r}>{RES_EMOJI[r]} {t(RES_NAME[r].ar, RES_NAME[r].en)}</option>)}</select>
                        <select value={amt} onChange={(e) => setAmt(Number(e.target.value))} className="rounded bg-slate-700 p-1">{[20, 50, 100, 200].map((a) => <option key={a} value={a}>{a}</option>)}</select>
                        <span>→</span>
                        <select value={want} onChange={(e) => setWant(e.target.value as Res)} className="rounded bg-slate-700 p-1">{RES.map((r) => <option key={r} value={r}>{RES_EMOJI[r]} {t(RES_NAME[r].ar, RES_NAME[r].en)}</option>)}</select>
                        <b dir="ltr">≈ {give === want ? "-" : quote(g, k.id, give, want, amt)}</b>
                      </div>
                      <div className="mt-1.5"><Btn small disabled={me.res[give] < amt || give === want} onClick={() => act(exchange(g, k.id, give, want, amt), "coin")}>{t("اقبل الصفقة", "Accept deal")}</Btn></div>
                      <p className="mt-1 opacity-60">{t("السعر يتحسن مع العلاقات والاتفاقيات والطرق التجارية.", "Rates improve with relations, agreements and routes.")}</p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      <div>
        <div className="mb-1 text-sm font-extrabold text-amber-300">🚩 {t("المناطق المحايدة", "Neutral Territories")}</div>
        <div className="space-y-1.5">
          {SITES.map((s) => {
            const owner = g.sites[s.id].owner, my = Math.min(100, Math.round(me.influence[s.id] ?? 0));
            const top = g.k.filter((k) => k.id).map((k) => ({ id: k.id, v: Math.round(k.influence[s.id] ?? 0) })).sort((a, b) => b.v - a.v)[0];
            return (
              <div key={s.id} className="rounded-lg border border-white/10 bg-white/5 p-2 text-xs">
                <div className="flex items-center justify-between gap-2"><button className="text-sm font-extrabold" onClick={() => onFocus(s.pos[0], s.pos[1])}>{s.emoji} {ls(s.name)}</button><span className="text-[10px] opacity-70">Lv {s.level}</span></div>
                <div className="my-0.5 opacity-80">{Object.entries(s.bonus).map(([r, v]) => `${r === "all" ? "✨" : RES_EMOJI[r as Res]} +${Math.round((v as number) * 100)}%`).join("  ")}</div>
                {owner === -1 ? (
                  <>
                    <div className="flex items-center gap-2"><span>{t("نفوذك", "You")}</span><Bar v={my} max={100} color="bg-sky-400" /><span className="tabular-nums">{my}/100</span></div>
                    {top && top.v > 0 && <div className="flex items-center gap-2"><span>{KINGDOMS[top.id].emoji}</span><Bar v={top.v} max={100} color="bg-rose-400" /><span className="tabular-nums">{top.v}</span></div>}
                    <div className="mt-1"><Btn small variant="blue" onClick={() => act(investInfluence(g, s.id), "coin")}>📨 {t("ابعث وفداً (60🪙 30🌾)", "Send envoy (60🪙 30🌾)")}</Btn></div>
                  </>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className="font-bold">{owner === 0 ? `✅ ${t("تحت سيطرتك", "Yours")}` : `${KINGDOMS[owner].emoji} ${ls(KINGDOMS[owner].name)}`}</span>
                    {owner !== 0 && <Btn small variant="red" disabled={g.level < s.level || me.res.gold < 100} onClick={() => onDuel(s.id)}>⚔️ {t("تحدي المعرفة (100🪙)", "Knowledge contest (100🪙)")}</Btn>}
                  </div>
                )}
                {g.level < s.level && owner === -1 && <div className="text-[11px] text-rose-300">🔒 {t("يتطلب مستوى", "Requires level")} {s.level}</div>}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function KingdomTab({ onFocus }: { onFocus: (x: number, z: number) => void }) {
  const { g, t, ls } = useC();
  if (!g) return null;
  const r = rates(g, 0), rank = rankOf(g), vp = victoryProgress(g), maxS = rank[0].s;
  const mine = Object.values(g.k[0].plots).length;
  return (
    <div className="space-y-3">
      <div>
        <div className="mb-1 text-sm font-extrabold text-amber-300">🏆 {t("ترتيب الممالك", "Kingdom Ranking")}</div>
        <div className="space-y-1">
          {rank.map((x, i) => (
            <button key={x.id} onClick={() => onFocus(KINGDOMS[x.id].pos[0], KINGDOMS[x.id].pos[1])} className={`flex w-full items-center gap-2 rounded-lg p-1.5 text-start text-xs ${x.id === 0 ? "bg-amber-400/20 ring-1 ring-amber-300/50" : "bg-white/5"}`}>
              <span className="w-5 text-center font-extrabold">{i + 1}</span><span>{KINGDOMS[x.id].emoji}</span>
              <span className="w-24 truncate font-bold">{ls(KINGDOMS[x.id].name)}</span>
              <Bar v={x.s} max={maxS} color={x.id === 0 ? "bg-amber-400" : "bg-slate-400"} /><span className="w-10 text-end tabular-nums">{x.s}</span>
            </button>
          ))}
        </div>
      </div>
      <div>
        <div className="mb-1 text-sm font-extrabold text-amber-300">👑 {t("طرق الفوز", "Ways to win")}</div>
        <div className="space-y-1.5">
          {vp.map((v) => (
            <div key={v.key} className="rounded-lg bg-white/5 p-2 text-xs"><div className="font-bold">{v.emoji} {t(v.ar, v.en)}</div><div className="mt-1 flex items-center gap-2"><Bar v={v.cur} max={v.target} color="bg-fuchsia-400" /><span className="tabular-nums">{Math.floor(v.cur)}/{v.target}</span></div></div>
          ))}
        </div>
      </div>
      <div>
        <div className="mb-1 text-sm font-extrabold text-amber-300">📊 {t("معلومات المملكة", "Kingdom Info")}</div>
        <div className="grid grid-cols-2 gap-1.5 text-xs">
          {[
            [`🗺️ ${t("مستوى الأراضي", "Territory")}`, `${g.k[0].tier}/${Object.keys(TIER_REQ).length + 1}`],
            [`🏠 ${t("المباني", "Buildings")}`, String(mine)],
            [`📦 ${t("التخزين", "Storage")}`, fmt(r.storage)],
            [`🛡️ ${t("الدفاع", "Defense")}`, String(Math.round(r.defense))],
            [`🏅 ${t("الهيبة", "Prestige")}`, String(Math.round(r.prestige))],
            [`🎓 ${t("مكافأة التعليم", "Edu bonus")}`, `+${Math.round(r.edu * 100)}%`],
            [`🤝 ${t("التحالفات", "Alliances")}`, String(g.k.filter((k) => k.id && k.ally).length)],
            [`🔁 ${t("الصفقات", "Trades")}`, String(g.stats.trades)],
          ].map(([a, b], i) => <div key={i} className="flex justify-between rounded bg-white/5 px-2 py-1"><span>{a}</span><b>{b}</b></div>)}
        </div>
      </div>
      <div>
        <div className="mb-1 text-sm font-extrabold text-amber-300">📰 {t("سجل الأحداث", "Event log")}</div>
        <div className="max-h-48 space-y-1 overflow-y-auto text-[11px]">
          {[...g.log].reverse().slice(0, 14).map((l) => <div key={l.id} className={`rounded px-2 py-1 ${l.kind === "good" ? "bg-emerald-500/15" : l.kind === "warn" ? "bg-rose-500/15" : l.kind === "ai" ? "bg-sky-500/15" : "bg-white/5"}`}>{ls(l.text)}</div>)}
        </div>
      </div>
    </div>
  );
}
