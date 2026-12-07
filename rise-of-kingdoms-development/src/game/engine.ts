import {
  ALL_PLOTS, BType, BUILDINGS, CASTLE_PLOT, Cost, DIFFS, Difficulty, KINGDOMS, LS, MISSIONS, RES, RESEARCH, Res, SITES,
  TIER_REQ, costOf, lvlMul, plotGX, plotGZ, plotTier, xpNeed, MAX_LEVEL, RNode, tr, Lang,
} from "./data";
import { Q, Subject, nextQuestion, LEVEL_SUBJECTS } from "./questions";

export interface Plot { type: BType; level: number }
export interface KRun {
  id: number; tier: number; plots: Record<number, Plot>; res: Record<Res, number>; pop: number; timer: number;
  relation: number; trade: boolean; route: boolean; ally: boolean; influence: Record<number, number>; allies: number[]; last: LS; rp: number;
}
export interface LogEntry { id: number; t: number; text: LS; kind: "info" | "good" | "warn" | "ai" }
export interface Offer { id: number; k: number; kind: "trade" | "alliance"; give: Res; gAmt: number; want: Res; wAmt: number; left: number }
export interface Exped { type: "wood" | "stone" | "food" | "explore"; left: number; total: number }
export interface Stats {
  correct: number; wrong: number; streak: number; best: number; trades: number; exped: number; gold: number; vouchers: number;
  bySubject: Record<string, { c: number; w: number }>; recent: string[]; duels: number;
}
export interface Game {
  v: number; time: number; diff: Difficulty; eduLevel: 1 | 2; speed: number;
  k: KRun[]; sites: { owner: number }[];
  xp: number; level: number; rp: number; research: string[]; claimed: string[];
  buffs: { scholar: number; discount: number }; exped: Exped[]; stats: Stats;
  offers: Offer[]; log: LogEntry[]; logSeq: number; offerSeq: number; eventTimer: number; won: string | null; wonShown: boolean; popFrac: number;
}

export const BASE_STORAGE = 600;
const SAVE_KEY = "rok-save-v1";
const L = (ar: string, en: string): LS => ({ ar, en });
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const rint = (a: number, b: number) => Math.floor(rnd(a, b + 1));
const kName = (id: number): { ar: string; en: string } => KINGDOMS[id].name;

export function sortedPlots(tier: number): number[] {
  return ALL_PLOTS.filter((p) => p !== CASTLE_PLOT && plotTier(p) <= tier).sort((a, b) => plotTier(a) - plotTier(b) || Math.hypot(plotGX(a), plotGZ(a)) - Math.hypot(plotGX(b), plotGZ(b)));
}
export const freePlots = (k: KRun) => sortedPlots(k.tier).filter((p) => !k.plots[p]);

export function say(g: Game, text: LS, kind: LogEntry["kind"] = "info") {
  g.log.push({ id: ++g.logSeq, t: g.time, text, kind });
  if (g.log.length > 40) g.log.shift();
}

function emptyK(id: number): KRun {
  return { id, tier: 1, plots: { [CASTLE_PLOT]: { type: "castle", level: 1 } }, res: { gold: 0, wood: 0, stone: 0, food: 0 }, pop: 8, timer: 5 + id * 1.3, relation: KINGDOMS[id].baseRel, trade: false, route: false, ally: false, influence: {}, allies: [], last: L("تستعد للنمو", "Preparing to grow"), rp: 0 };
}

export function newGame(diff: Difficulty, eduLevel: 1 | 2): Game {
  const ks: KRun[] = [];
  const p = emptyK(0);
  p.res = { gold: 150, wood: 220, stone: 120, food: 150 };
  p.plots[17] = { type: "academy", level: 1 };
  p.plots[23] = { type: "house", level: 1 }; p.plots[25] = { type: "house", level: 1 };
  p.plots[30] = { type: "farm", level: 1 }; p.plots[32] = { type: "farm", level: 1 };
  p.plots[31] = { type: "lumber", level: 1 };
  ks.push(p);
  for (let id = 1; id <= 7; id++) {
    const k = emptyK(id), P = KINGDOMS[id].persona;
    k.tier = P.startTier;
    const free = sortedPlots(k.tier);
    P.startBuild.forEach(([t, lv], i) => { if (free[i] !== undefined) k.plots[free[i]] = { type: t, level: lv }; });
    k.res = { gold: P.startRes, wood: P.startRes, stone: P.startRes * 0.7, food: P.startRes };
    k.pop = 8 + Object.keys(k.plots).length * 1.6;
    ks.push(k);
  }
  const g: Game = {
    v: 1, time: 0, diff, eduLevel, speed: 1, k: ks, sites: SITES.map(() => ({ owner: -1 })),
    xp: 0, level: 1, rp: 0, research: [], claimed: [], buffs: { scholar: 0, discount: 0 }, exped: [],
    stats: { correct: 0, wrong: 0, streak: 0, best: 0, trades: 0, exped: 0, gold: 0, vouchers: 0, bySubject: {}, recent: [], duels: 0 },
    offers: [], log: [], logSeq: 0, offerSeq: 0, eventTimer: 90, won: null, wonShown: false, popFrac: 0,
  };
  say(g, L("مرحباً أيها الحاكم! ابنِ مملكتك بالموارد وقوِّها بالمعرفة.", "Welcome, ruler! Build your kingdom with resources, strengthen it with knowledge."), "good");
  return g;
}

// ---------------- Production ----------------
const RMAP = new Map<string, RNode>(RESEARCH.map((n) => [n.id, n]));
export function fx(g: Game, key: string): number {
  let s = 0;
  for (const id of g.research) s += RMAP.get(id)?.fx[key] ?? 0;
  return s;
}
export interface Rates {
  gold: number; wood: number; stone: number; food: number; foodProd: number; foodUse: number; rp: number; popCap: number;
  storage: number; edu: number; defense: number; prestige: number; mult: Record<Res, number>;
}
export function rates(g: Game, id: number): Rates {
  const k = g.k[id], isP = id === 0, P = KINGDOMS[id].persona, df = DIFFS[g.diff];
  const base = { gold: 0, wood: 0, stone: 0, food: 0, rp: 0 };
  let popCap = 0, storage = BASE_STORAGE, edu = 0, defense = 0, prestige = 0, roads = 0;
  for (const key in k.plots) {
    const pl = k.plots[key as unknown as number], d = BUILDINGS[pl.type], lm = lvlMul(pl.level);
    if (d.prod) for (const r in d.prod) base[r as keyof typeof base] += (d.prod[r as keyof typeof d.prod] ?? 0) * lm;
    popCap += (d.pop ?? 0) * lm; storage += (d.storage ?? 0) * lm; edu += (d.edu ?? 0) * lm;
    defense += (d.defense ?? 0) * pl.level; prestige += (d.prestige ?? 0) * pl.level;
    if (d.road) roads += d.road * pl.level * 0.7;
  }
  const roadB = Math.min(0.3, roads);
  let siteAll = 0;
  const siteB: Record<Res, number> = { gold: 0, wood: 0, stone: 0, food: 0 };
  for (const s of SITES) if (g.sites[s.id].owner === id) { siteAll += s.bonus.all ?? 0; for (const r of RES) siteB[r] += s.bonus[r] ?? 0; prestige += 30; }
  const lvlB = isP ? 0.02 * (g.level - 1) : 0.02 * k.tier * 2;
  const allyN = isP ? g.k.filter((x) => x.id !== 0 && x.ally).length : 0;
  const mult = {} as Record<Res, number>;
  for (const r of RES) {
    let m = 1 + lvlB + roadB + siteAll + siteB[r];
    if (isP) m += fx(g, "all") + fx(g, r) + (g.buffs.scholar > 0 ? 0.25 : 0) + Math.min(4, allyN) * 0.04;
    else m *= df.ai * P.growth * (P.mul[r] ?? 1) * (P.mul.all ?? 1);
    mult[r] = m;
  }
  let gold = base.gold * mult.gold, rp = base.rp;
  if (isP) {
    const agr = g.k.filter((x) => x.id !== 0 && x.trade).length, rt = g.k.filter((x) => x.id !== 0 && x.route).length;
    gold += agr * 0.4 + rt * 0.35;
    rp = (rp + allyN * 0.15) * (1 + fx(g, "rp"));
  } else rp *= (P.mul.rp ?? 1) * df.ai * P.growth;
  const foodProd = base.food * mult.food, foodUse = k.pop * 0.05;
  const st = storage * (1 + (isP ? fx(g, "storage") : 0));
  return { gold, wood: base.wood * mult.wood, stone: base.stone * mult.stone, food: foodProd - foodUse, foodProd, foodUse, rp, popCap, storage: st, edu: isP ? edu + fx(g, "edu") : 0, defense, prestige, mult };
}
export const marketLevel = (g: Game) => Object.values(g.k[0].plots).filter((p) => p.type === "market").reduce((s, p) => s + p.level, 0);
export const countB = (k: KRun, t: BType) => Object.values(k.plots).filter((p) => p.type === t).length;

export function scoreOf(g: Game, id: number): number {
  const k = g.k[id];
  let s = k.pop * 2 + k.tier * 150 + (k.res.gold + k.res.wood + k.res.stone + k.res.food) / 40;
  for (const key in k.plots) s += k.plots[key as unknown as number].level * 12;
  s += g.sites.filter((x) => x.owner === id).length * 120;
  s += id === 0 ? g.research.length * 40 + g.level * 20 : Math.sqrt(k.rp) * 12;
  return Math.round(s);
}
export const rankOf = (g: Game) => g.k.map((k) => ({ id: k.id, s: scoreOf(g, k.id) })).sort((a, b) => b.s - a.s);

// ---------------- Costs ----------------
export function playerCost(g: Game, type: BType, toLevel: number): Cost {
  const d = BUILDINGS[type], raw = costOf(d, toLevel), up = toLevel > 1;
  let disc = up ? fx(g, "upgrade") : fx(g, "build");
  if (g.buffs.discount > 0) disc += 0.15;
  disc = Math.min(0.6, disc);
  const c: Cost = {};
  for (const r of RES) if (raw[r]) c[r] = Math.max(1, Math.round((raw[r] as number) * (1 - disc)));
  return c;
}
export const canAfford = (res: Record<Res, number>, c: Cost) => RES.every((r) => (c[r] ?? 0) <= res[r] + 1e-6);
export function pay(res: Record<Res, number>, c: Cost) { for (const r of RES) res[r] -= c[r] ?? 0; }
export function gain(g: Game, c: Partial<Record<Res, number>>) { for (const r of RES) if (c[r]) { g.k[0].res[r] += c[r] as number; if (r === "gold") g.stats.gold += c[r] as number; } }

export type R = { ok: boolean; err?: LS };
const fail = (ar: string, en: string): R => ({ ok: false, err: L(ar, en) });

export function addXp(g: Game, n: number) {
  g.xp += n;
  while (g.level < MAX_LEVEL && g.xp >= xpNeed(g.level)) {
    g.xp -= xpNeed(g.level);
    g.level++;
    say(g, L(`🎉 ارتقت مملكتك إلى المستوى ${g.level}! فُتحت مزايا جديدة.`, `🎉 Your kingdom reached level ${g.level}! New features unlocked.`), "good");
    g.k[0].res.gold += 50 * g.level;
    g.stats.gold += 50 * g.level;
    levelUpHook?.(g.level);
  }
  if (g.level >= MAX_LEVEL) g.xp = Math.min(g.xp, xpNeed(g.level));
}
export let levelUpHook: ((lvl: number) => void) | null = null;
export const setLevelUpHook = (f: ((lvl: number) => void) | null) => { levelUpHook = f; };

// ---------------- Player actions ----------------
export function build(g: Game, plot: number, type: BType): R {
  const k = g.k[0], d = BUILDINGS[type];
  if (plotTier(plot) > k.tier) return fail("هذه الأرض مقفلة. وسّع الأراضي أولاً.", "This land is locked. Expand your territory first.");
  if (k.plots[plot]) return fail("المكان مشغول.", "Plot is occupied.");
  if (d.unique) return fail("لا يمكن بناء هذا المبنى.", "Cannot build this.");
  if (g.level < d.unlock) return fail(`يُفتح عند مستوى ${d.unlock}.`, `Unlocks at level ${d.unlock}.`);
  const c = playerCost(g, type, 1);
  if (!canAfford(k.res, c)) return fail("موارد غير كافية.", "Not enough resources.");
  pay(k.res, c);
  k.plots[plot] = { type, level: 1 };
  addXp(g, d.xp);
  say(g, L(`🔨 تم بناء ${d.name.ar}.`, `🔨 ${d.name.en} constructed.`), "good");
  return { ok: true };
}
export function upgrade(g: Game, plot: number, useVoucher = false): R {
  const k = g.k[0], pl = k.plots[plot];
  if (!pl) return fail("لا يوجد مبنى.", "No building here.");
  const d = BUILDINGS[pl.type];
  if (pl.level >= d.max) return fail("وصل المبنى إلى أعلى مستوى.", "Already max level.");
  const need = d.unlock + pl.level * 2;
  if (g.level < need) return fail(`يتطلب مستوى المملكة ${need}.`, `Requires kingdom level ${need}.`);
  const c = playerCost(g, pl.type, pl.level + 1);
  if (useVoucher) {
    if (g.stats.vouchers < 1) return fail("لا توجد قسائم.", "No vouchers.");
    g.stats.vouchers--;
  } else {
    if (!canAfford(k.res, c)) return fail("موارد غير كافية.", "Not enough resources.");
    pay(k.res, c);
  }
  pl.level++;
  addXp(g, d.xp * pl.level);
  say(g, L(`⬆️ تمت ترقية ${d.name.ar} إلى المستوى ${pl.level}.`, `⬆️ ${d.name.en} upgraded to level ${pl.level}.`), "good");
  return { ok: true };
}
export function demolish(g: Game, plot: number): R {
  const k = g.k[0], pl = k.plots[plot];
  if (!pl || BUILDINGS[pl.type].unique) return fail("لا يمكن هدم هذا المبنى.", "Cannot demolish this.");
  const raw = costOf(BUILDINGS[pl.type], 1);
  for (const r of RES) if (raw[r]) k.res[r] += Math.floor((raw[r] as number) * 0.5);
  delete k.plots[plot];
  say(g, L("🧱 تم الهدم واسترداد نصف التكلفة.", "🧱 Demolished, half cost refunded."), "info");
  return { ok: true };
}
export function tierStatus(g: Game) {
  const k = g.k[0], next = k.tier + 1, req = TIER_REQ[next];
  if (!req) return null;
  const sites = g.sites.filter((s) => s.owner === 0).length;
  const reqs: { label: LS; ok: boolean }[] = [
    { label: L(`مستوى المملكة ${req.level}`, `Kingdom level ${req.level}`), ok: g.level >= req.level },
    { label: L(`عدد السكان ${req.pop}`, `Population ${req.pop}`), ok: k.pop >= req.pop },
  ];
  if (req.research) reqs.push({ label: L(`${req.research} أبحاث منجزة`, `${req.research} researches done`), ok: g.research.length >= req.research });
  if (req.sites) reqs.push({ label: L(`السيطرة على ${req.sites} منطقة محايدة`, `Control ${req.sites} neutral site`), ok: sites >= req.sites });
  const afford = canAfford(k.res, req.cost);
  return { next, req, reqs, afford, ok: reqs.every((r) => r.ok) && afford };
}
export function expandTier(g: Game): R {
  const st = tierStatus(g);
  if (!st) return fail("وصلت لأقصى توسع.", "Maximum territory reached.");
  if (!st.ok) return fail("لم تكتمل الشروط.", "Requirements not met.");
  pay(g.k[0].res, st.req.cost);
  g.k[0].tier = st.next;
  addXp(g, 100 * st.next);
  say(g, L(`🗺️ توسعت أراضيك إلى المستوى ${st.next}! أراضٍ جديدة للبناء.`, `🗺️ Territory expanded to level ${st.next}! New land to build on.`), "good");
  return { ok: true };
}

// missions
export function metric(g: Game, m: string): number {
  const k = g.k[0];
  if (m.startsWith("b:")) return countB(k, m.slice(2) as BType);
  switch (m) {
    case "correct": return g.stats.correct;
    case "streak": return g.stats.best;
    case "pop": return Math.floor(k.pop);
    case "lvl": return g.level;
    case "exped": return g.stats.exped;
    case "trades": return g.stats.trades;
    case "tier": return k.tier;
    case "sites": return g.sites.filter((s) => s.owner === 0).length;
    case "allies": return g.k.filter((x) => x.id && x.ally).length;
    case "agreements": return g.k.filter((x) => x.id && x.trade).length;
    case "research": return g.research.length;
    case "castle": return k.plots[CASTLE_PLOT]?.level ?? 1;
    case "gold": return Math.floor(g.stats.gold);
  }
  return 0;
}
export const activeMissions = (g: Game) => MISSIONS.filter((m) => !g.claimed.includes(m.id)).slice(0, 4);
export function claimMission(g: Game, id: string): R {
  const m = MISSIONS.find((x) => x.id === id);
  if (!m || g.claimed.includes(id)) return fail("غير متاح.", "Unavailable.");
  if (metric(g, m.metric) < m.target) return fail("لم تكتمل المهمة.", "Mission incomplete.");
  g.claimed.push(id);
  gain(g, m.reward);
  g.rp += m.reward.rp ?? 0;
  addXp(g, m.reward.xp ?? 0);
  say(g, L("🏆 أُنجزت مهمة! استلمت المكافأة.", "🏆 Mission complete! Reward collected."), "good");
  return { ok: true };
}

// research
export function canResearch(g: Game, n: RNode): "done" | "locked" | "poor" | "ok" {
  if (g.research.includes(n.id)) return "done";
  const prev = RESEARCH.find((x) => x.branch === n.branch && x.tier === n.tier - 1);
  if (prev && !g.research.includes(prev.id)) return "locked";
  return g.rp >= n.cost ? "ok" : "poor";
}
export function buyResearch(g: Game, id: string): R {
  const n = RMAP.get(id);
  if (!n) return fail("غير موجود.", "Not found.");
  const s = canResearch(g, n);
  if (s === "done") return fail("تم بالفعل.", "Already researched.");
  if (s === "locked") return fail("أنجز البحث السابق أولاً.", "Finish the previous research first.");
  if (s === "poor") return fail("نقاط البحث غير كافية. حل الأسئلة لكسب المزيد!", "Not enough research points. Solve questions to earn more!");
  g.rp -= n.cost;
  g.research.push(id);
  addXp(g, 25 * n.tier);
  say(g, L(`🔬 تم إنجاز البحث: ${n.name.ar}`, `🔬 Research complete: ${n.name.en}`), "good");
  return { ok: true };
}

// market
const VAL: Record<Res, number> = { gold: 1, wood: 0.6, stone: 0.9, food: 0.5 };
export function sellPrice(g: Game, r: Res) { return VAL[r] * Math.min(1.2, 0.65 + marketLevel(g) * 0.05 + fx(g, "sell")); }
export function buyPrice(g: Game, r: Res) { return VAL[r] * Math.max(1.1, 1.6 - marketLevel(g) * 0.03 - fx(g, "sell") * 0.5); }
export function sellRes(g: Game, r: Res, amt: number): R {
  if (r === "gold") return fail("لا يمكن بيع الذهب.", "Cannot sell gold.");
  if (marketLevel(g) < 1) return fail("ابنِ سوقاً أولاً.", "Build a market first.");
  const k = g.k[0];
  if (k.res[r] < amt) return fail("كمية غير كافية.", "Not enough stock.");
  k.res[r] -= amt;
  gain(g, { gold: Math.floor(amt * sellPrice(g, r)) });
  g.stats.trades++;
  return { ok: true };
}
export function buyRes(g: Game, r: Res, amt: number): R {
  if (r === "gold") return fail("لا يمكن شراء الذهب.", "Cannot buy gold.");
  if (marketLevel(g) < 1) return fail("ابنِ سوقاً أولاً.", "Build a market first.");
  const k = g.k[0], cost = Math.ceil(amt * buyPrice(g, r));
  if (k.res.gold < cost) return fail("ذهب غير كافٍ.", "Not enough gold.");
  k.res.gold -= cost;
  k.res[r] += amt;
  g.stats.trades++;
  return { ok: true };
}

// expeditions
export const workersTotal = (g: Game) => Math.floor(g.k[0].pop / 4);
export const workersFree = (g: Game) => workersTotal(g) - g.exped.length * 2;
export function startExped(g: Game, type: Exped["type"]): R {
  if (workersFree(g) < 2) return fail("لا يوجد عمال متاحون (كل 4 مواطنين = عامل).", "No free workers (every 4 citizens = 1 worker).");
  g.exped.push({ type, left: 20, total: 20 });
  return { ok: true };
}
function finishExped(g: Game, e: Exped) {
  g.stats.exped++;
  const k = g.k[0];
  if (e.type !== "explore") {
    const amt = Math.round((35 + g.level * 6 + k.pop * 0.6) * rnd(0.85, 1.35) * (1 + fx(g, e.type)));
    k.res[e.type] += amt;
    say(g, L(`👷 عاد العمال بـ ${amt} من ${RES_AR[e.type]}.`, `👷 Workers returned with ${amt} ${e.type}.`), "good");
  } else {
    const roll = Math.random();
    if (roll < 0.45) { const a = 40 + g.level * 8; gain(g, { gold: a }); say(g, L(`🧭 اكتشف المستكشفون كنزاً: ${a} ذهب!`, `🧭 Explorers found treasure: ${a} gold!`), "good"); }
    else if (roll < 0.7) { g.rp += 6; say(g, L("🧭 وجد المستكشفون مخطوطة قديمة: +6 نقاط بحث.", "🧭 Explorers found an old scroll: +6 research points."), "good"); }
    else { const r = (["wood", "stone", "food"] as Res[])[rint(0, 2)]; const a = 60 + g.level * 10; k.res[r] += a; say(g, L(`🧭 وجد المستكشفون ${a} من ${RES_AR[r]}.`, `🧭 Explorers found ${a} ${r}.`), "good"); }
    const free = g.sites.map((s, i) => (s.owner === -1 ? i : -1)).filter((i) => i >= 0);
    if (free.length && Math.random() < 0.4) { const i = free[rint(0, free.length - 1)]; k.influence[i] = (k.influence[i] ?? 0) + 6; say(g, L(`🗺️ كسبت نفوذاً في ${SITES[i].name.ar}.`, `🗺️ Gained influence in ${SITES[i].name.en}.`), "info"); checkSite(g, i); }
    addXp(g, 15);
  }
  addXp(g, 5);
}
export const RES_AR: Record<string, string> = { gold: "الذهب", wood: "الخشب", stone: "الحجر", food: "الطعام" };

// ---------------- Education ----------------
export const eduMult = (g: Game) => 1 + rates(g, 0).edu + Math.min(0.5, g.stats.streak * 0.04);
export function maxDiff(g: Game) { return Math.min(3, 1 + fx(g, "diff") + (g.eduLevel === 1 ? 1 : 0)); }
export function pickQuestion(g: Game, subject: Subject | "all"): Q {
  const md = maxDiff(g);
  const target = Math.min(md, 1 + Math.floor(g.stats.correct / 12));
  const q = nextQuestion({ level: g.eduLevel, subject, maxDiff: md, target, recent: g.stats.recent });
  g.stats.recent.push(q.id);
  if (g.stats.recent.length > 28) g.stats.recent.shift();
  return q;
}
export interface Reward { gold: number; rp: number; xp: number; res?: Res; resAmt?: number; notes: LS[] }
export function rewardFor(g: Game, q: Q, mult: number): Reward {
  const m = eduMult(g) * mult;
  const bonusRes = (["wood", "stone", "food"] as Res[])[rint(0, 2)];
  return { gold: Math.round(18 * q.diff * m), rp: Math.round(2.5 * q.diff * m * 10) / 10, xp: Math.round(9 * q.diff * m), res: bonusRes, resAmt: Math.round(22 * q.diff * m), notes: [] };
}
export function recordAnswer(g: Game, q: Q, correct: boolean, mult = 1): Reward | null {
  const s = g.stats;
  const bs = (s.bySubject[q.subject] ??= { c: 0, w: 0 });
  if (!correct) {
    s.wrong++; bs.w++; s.streak = 0;
    addXp(g, 2);
    return null;
  }
  const rw = rewardFor(g, q, mult);
  s.correct++; bs.c++; s.streak++; s.best = Math.max(s.best, s.streak);
  gain(g, { gold: rw.gold, [rw.res as Res]: rw.resAmt });
  g.rp += rw.rp;
  addXp(g, rw.xp);
  if (s.streak % 3 === 0) { g.buffs.scholar = Math.min(600, g.buffs.scholar + 90); rw.notes.push(L("✨ دفعة العلماء: +25% إنتاج لمدة 90 ثانية", "✨ Scholar boost: +25% production for 90s")); }
  if (s.correct % 5 === 0) { g.buffs.discount = Math.min(600, g.buffs.discount + 120); rw.notes.push(L("🏗️ خصم بناء 15% لمدة دقيقتين", "🏗️ 15% construction discount for 2 minutes")); }
  if (s.correct % 10 === 0) { s.vouchers++; rw.notes.push(L("🎟️ قسيمة ترقية مجانية!", "🎟️ Free upgrade voucher!")); }
  return rw;
}
export const accuracy = (g: Game) => { const t = g.stats.correct + g.stats.wrong; return t ? Math.round((g.stats.correct / t) * 100) : 0; };

// ---------------- Sites ----------------
export function checkSite(g: Game, sid: number) {
  if (g.sites[sid].owner !== -1) return;
  let best = -1, bv = 99.99;
  for (const k of g.k) { const v = k.influence[sid] ?? 0; if (v > bv) { bv = v; best = k.id; } }
  if (best < 0) return;
  g.sites[sid].owner = best;
  const nm = SITES[sid].name;
  if (best === 0) say(g, L(`🚩 سيطرت على ${nm.ar}!`, `🚩 You claimed ${nm.en}!`), "good");
  else say(g, L(`🚩 ${kName(best).ar} سيطرت على ${nm.ar}.`, `🚩 ${kName(best).en} claimed ${nm.en}.`), "ai");
}
export function investInfluence(g: Game, sid: number): R {
  const s = SITES[sid], k = g.k[0];
  if (g.sites[sid].owner !== -1) return fail("المنطقة مملوكة بالفعل.", "Already owned.");
  if (g.level < s.level) return fail(`يتطلب مستوى ${s.level}.`, `Requires level ${s.level}.`);
  const c: Cost = { gold: 60, food: 30 };
  if (!canAfford(k.res, c)) return fail("موارد غير كافية (60 ذهب + 30 طعام).", "Not enough resources (60 gold + 30 food).");
  pay(k.res, c);
  k.influence[sid] = (k.influence[sid] ?? 0) + 15;
  addXp(g, 10);
  checkSite(g, sid);
  return { ok: true };
}
export function startDuelCost(): Cost { return { gold: 100 }; }
export function duelFinished(g: Game, sid: number, win: boolean) {
  g.stats.duels++;
  if (win) {
    const prev = g.sites[sid].owner;
    g.sites[sid].owner = 0;
    g.k[0].influence[sid] = 100;
    if (prev > 0) g.k[prev].relation -= 6;
    addXp(g, 120);
    say(g, L(`🏆 فزت بالمنافسة وسيطرت على ${SITES[sid].name.ar}!`, `🏆 You won the contest and took ${SITES[sid].name.en}!`), "good");
  } else say(g, L("لم تفز هذه المرة. حاول مجدداً بعد التعلم!", "No luck this time. Learn more and try again!"), "info");
}

// ---------------- Diplomacy ----------------
export function giveGift(g: Game, kid: number, r: Res, amt: number): R {
  const me = g.k[0], k = g.k[kid];
  if (me.res[r] < amt) return fail("كمية غير كافية.", "Not enough.");
  me.res[r] -= amt; k.res[r] += amt;
  k.relation = Math.min(100, k.relation + Math.min(15, (amt * VAL[r]) / 6));
  say(g, L(`🎁 أهديت ${kName(kid).ar} هدية فتحسنت العلاقات.`, `🎁 You gifted ${kName(kid).en}; relations improved.`), "good");
  return { ok: true };
}
export function sendEnvoy(g: Game, kid: number): R {
  const me = g.k[0];
  if (me.res.gold < 40) return fail("تحتاج 40 ذهب.", "Needs 40 gold.");
  me.res.gold -= 40;
  g.k[kid].relation = Math.min(100, g.k[kid].relation + 8);
  say(g, L(`📨 أرسلت مبعوثاً إلى ${kName(kid).ar}.`, `📨 Envoy sent to ${kName(kid).en}.`), "info");
  return { ok: true };
}
export function signTrade(g: Game, kid: number): R {
  const k = g.k[kid], me = g.k[0];
  if (k.trade) return fail("الاتفاقية موقعة بالفعل.", "Already signed.");
  if (marketLevel(g) < 1) return fail("ابنِ سوقاً أولاً.", "Build a market first.");
  if (k.relation < 20) return fail("العلاقات ضعيفة (تحتاج 20).", "Relations too low (need 20).");
  if (me.res.gold < 100) return fail("تحتاج 100 ذهب.", "Needs 100 gold.");
  me.res.gold -= 100; k.trade = true; k.relation += 5;
  addXp(g, 30);
  say(g, L(`📜 وُقعت اتفاقية تجارة مع ${kName(kid).ar}: دخل ذهب إضافي!`, `📜 Trade agreement signed with ${kName(kid).en}: extra gold income!`), "good");
  return { ok: true };
}
export function requestRoute(g: Game, kid: number): R {
  const k = g.k[kid], me = g.k[0];
  if (!k.trade) return fail("وقّع اتفاقية تجارة أولاً.", "Sign a trade agreement first.");
  if (k.route) return fail("الطريق مفتوح بالفعل.", "Route already open.");
  if (k.relation < 40) return fail("العلاقات ضعيفة (تحتاج 40).", "Relations too low (need 40).");
  const c: Cost = { gold: 150, wood: 100 };
  if (!canAfford(me.res, c)) return fail("تحتاج 150 ذهب و100 خشب.", "Needs 150 gold and 100 wood.");
  pay(me.res, c); k.route = true; k.relation += 4;
  addXp(g, 40);
  say(g, L(`🛤️ فُتح طريق تجاري مع ${kName(kid).ar}: صفقات أفضل ودخل أكبر.`, `🛤️ Trade route opened with ${kName(kid).en}: better deals and income.`), "good");
  return { ok: true };
}
export function proposeAlliance(g: Game, kid: number): R {
  const k = g.k[kid];
  if (k.ally) return fail("متحالفان بالفعل.", "Already allied.");
  if (!k.trade) return fail("وقّع اتفاقية تجارة أولاً.", "Sign a trade agreement first.");
  if (k.relation < 55) return fail("العلاقات ضعيفة (تحتاج 55).", "Relations too low (need 55).");
  if (k.relation >= 62 || Math.random() < 0.5) {
    k.ally = true; k.relation = Math.min(100, k.relation + 8);
    addXp(g, 80);
    say(g, L(`🤝 تحالفت مع ${kName(kid).ar}! إنتاج وبحث إضافي.`, `🤝 You allied with ${kName(kid).en}! Bonus production and research.`), "good");
    return { ok: true };
  }
  k.relation -= 3;
  return fail("طلبك قُوبل بالتردد. حسّن العلاقات وحاول مجدداً.", "They hesitated. Improve relations and try again.");
}
export function quote(g: Game, kid: number, give: Res, want: Res, amt: number): number {
  const k = g.k[kid];
  let f = 0.6 + k.relation / 250 + (k.trade ? 0.1 : 0) + (k.route ? 0.12 : 0);
  if (k.res[want] < 120) f *= 0.8;
  f = Math.max(0.45, Math.min(1.2, f));
  return Math.floor((amt * VAL[give] * f) / VAL[want]);
}
export function exchange(g: Game, kid: number, give: Res, want: Res, amt: number): R {
  if (give === want) return fail("اختر موردين مختلفين.", "Pick two different resources.");
  const me = g.k[0], k = g.k[kid], get = quote(g, kid, give, want, amt);
  if (me.res[give] < amt) return fail("كمية غير كافية.", "Not enough.");
  if (get < 1) return fail("الكمية صغيرة جداً.", "Amount too small.");
  if (k.res[want] < get) return fail("المملكة الأخرى لا تملك هذه الكمية.", "They don't have that much.");
  me.res[give] -= amt; k.res[give] += amt; k.res[want] -= get;
  gain(g, { [want]: get });
  me.res[want] = Math.max(0, me.res[want]);
  k.relation = Math.min(100, k.relation + 1.5);
  g.stats.trades++;
  say(g, L(`🔁 تبادلت ${amt} ${RES_AR[give]} مقابل ${get} ${RES_AR[want]}.`, `🔁 Traded ${amt} ${give} for ${get} ${want}.`), "good");
  return { ok: true };
}
export function acceptOffer(g: Game, id: number): R {
  const o = g.offers.find((x) => x.id === id);
  if (!o) return fail("انتهى العرض.", "Offer expired.");
  const me = g.k[0], k = g.k[o.k];
  if (o.kind === "alliance") {
    k.ally = true; k.relation = Math.min(100, k.relation + 10);
    g.offers = g.offers.filter((x) => x.id !== id);
    addXp(g, 80);
    say(g, L(`🤝 تحالفت مع ${kName(o.k).ar}!`, `🤝 You allied with ${kName(o.k).en}!`), "good");
    return { ok: true };
  }
  if (me.res[o.want] < o.wAmt) return fail("لا تملك الكمية المطلوبة.", "You lack the requested amount.");
  if (k.res[o.give] < o.gAmt) { g.offers = g.offers.filter((x) => x.id !== id); return fail("انسحب العارض.", "The offer was withdrawn."); }
  me.res[o.want] -= o.wAmt; k.res[o.want] += o.wAmt; k.res[o.give] -= o.gAmt;
  gain(g, { [o.give]: o.gAmt });
  k.relation = Math.min(100, k.relation + 4);
  g.stats.trades++;
  g.offers = g.offers.filter((x) => x.id !== id);
  say(g, L(`🤝 قبلت صفقة ${kName(o.k).ar}.`, `🤝 Accepted ${kName(o.k).en}'s deal.`), "good");
  return { ok: true };
}
export function declineOffer(g: Game, id: number) { g.offers = g.offers.filter((x) => x.id !== id); }

// ---------------- AI ----------------
function wpick<T>(items: [T, number][]): T | null {
  const tot = items.reduce((s, i) => s + Math.max(0, i[1]), 0);
  if (tot <= 0) return null;
  let r = Math.random() * tot;
  for (const [it, w] of items) { r -= Math.max(0, w); if (r <= 0) return it; }
  return items[0][0];
}
function scaled(c: Cost, m: number): Cost { const o: Cost = {}; for (const r of RES) if (c[r]) o[r] = Math.round((c[r] as number) * m); return o; }
const AI_TYPES: BType[] = ["house", "farm", "lumber", "quarry", "market", "road", "warehouse", "school", "tower", "library", "research", "fountain", "garden"];

function aiBuild(g: Game, k: KRun): boolean {
  const P = KINGDOMS[k.id].persona, r = rates(g, k.id), free = freePlots(k);
  if (!free.length) return false;
  const items: [BType, number][] = [];
  for (const t of AI_TYPES) {
    const d = BUILDINGS[t];
    if (t === "road" && countB(k, "road") >= 8) continue;
    if (t === "tower" && countB(k, "tower") >= 4) continue;
    if (d.unlock > 1 + k.tier * 2) continue;
    const c = scaled(costOf(d, 1), P.costMul);
    if (!canAfford(k.res, c)) continue;
    let w = P.pref[t] ?? 0.3;
    if (t === "house" && k.pop >= r.popCap - 3) w *= 4;
    if (t === "farm" && r.food < 0.3) w *= 4;
    if (t === "lumber" && k.res.wood < 80) w *= 3;
    if (t === "quarry" && k.res.stone < 60) w *= 3;
    items.push([t, w]);
  }
  const t = wpick(items);
  if (!t) return false;
  pay(k.res, scaled(costOf(BUILDINGS[t], 1), P.costMul));
  k.plots[free[0]] = { type: t, level: 1 };
  k.last = L(`بنت ${BUILDINGS[t].name.ar}`, `Built ${BUILDINGS[t].name.en}`);
  return true;
}
function aiUpgrade(g: Game, k: KRun): boolean {
  const P = KINGDOMS[k.id].persona;
  const items: [number, number][] = [];
  for (const key in k.plots) {
    const pl = k.plots[key as unknown as number], d = BUILDINGS[pl.type];
    if (pl.level >= d.max) continue;
    if (pl.type === "castle" && k.tier < pl.level + 1) continue;
    const c = scaled(costOf(d, pl.level + 1), P.costMul);
    if (!canAfford(k.res, c)) continue;
    items.push([Number(key), ((P.pref[pl.type] ?? 1) + 0.4) / pl.level]);
  }
  const key = wpick(items);
  if (key === null) return false;
  const pl = k.plots[key], d = BUILDINGS[pl.type];
  pay(k.res, scaled(costOf(d, pl.level + 1), P.costMul));
  pl.level++;
  k.last = L(`رقّت ${d.name.ar} إلى ${pl.level}`, `Upgraded ${d.name.en} to ${pl.level}`);
  return true;
}
function aiExpand(g: Game, k: KRun): boolean {
  const req = TIER_REQ[k.tier + 1];
  if (!req) return false;
  if (freePlots(k).length > 3 && Math.random() < 0.7) return false;
  if (k.pop < req.pop * 0.8) return false;
  const c = scaled(req.cost, 0.8);
  if (!canAfford(k.res, c)) return false;
  pay(k.res, c);
  k.tier++;
  k.last = L("وسّعت أراضيها", "Expanded its territory");
  say(g, L(`🗺️ ${kName(k.id).ar} وسّعت أراضيها.`, `🗺️ ${kName(k.id).en} expanded its territory.`), "ai");
  return true;
}
function aiSite(g: Game, k: KRun): boolean {
  const P = KINGDOMS[k.id].persona, df = DIFFS[g.diff];
  const free = g.sites.map((s, i) => (s.owner === -1 ? i : -1)).filter((i) => i >= 0);
  if (!free.length || k.tier < 2 && Math.random() < 0.6) return false;
  if (k.res.gold < 40 || k.res.food < 30) return false;
  const sid = wpick(free.map((i) => [i, 1 + (k.influence[i] ?? 0) / 20 + (k.id === 1 && SITES[i].kind === "farm" ? 3 : 0) + (k.id === 3 && SITES[i].kind === "plains" ? 2 : 0) + (k.id === 6 && SITES[i].kind === "mine" ? 3 : 0)] as [number, number]));
  if (sid === null) return false;
  k.res.gold -= 40; k.res.food -= 30;
  k.influence[sid] = (k.influence[sid] ?? 0) + rnd(8, 14) * P.siteRate * df.site;
  k.last = L(`تنافس على ${SITES[sid].name.ar}`, `Competing for ${SITES[sid].name.en}`);
  const my = g.k[0].influence[sid] ?? 0;
  const before = g.sites[sid].owner;
  checkSite(g, sid);
  if (before === -1 && g.sites[sid].owner === k.id && my >= 40) k.relation -= 5;
  return true;
}
function aiTrade(g: Game, k: KRun): boolean {
  const r = rates(g, k.id);
  const list = (["wood", "stone", "food"] as Res[]).sort((a, b) => k.res[b] - k.res[a]);
  const surplus = list[0], low = list[2];
  if (g.offers.length < 3 && k.relation > -10 && Math.random() < 0.4) {
    const amt = Math.round(Math.min(120, Math.max(40, k.res[surplus] * 0.2)) / 10) * 10;
    if (k.res[surplus] > amt + 60) {
      const want: Res = Math.random() < 0.5 ? "gold" : low;
      const wAmt = Math.max(10, Math.round(((amt * VAL[surplus]) / VAL[want]) * 0.9 / 5) * 5);
      g.offers.push({ id: ++g.offerSeq, k: k.id, kind: "trade", give: surplus, gAmt: amt, want, wAmt, left: 140 });
      say(g, L(`📨 ${kName(k.id).ar} تعرض صفقة تجارية.`, `📨 ${kName(k.id).en} proposes a trade deal.`), "ai");
      k.last = L("عرضت صفقة على اللاعب", "Proposed a deal to you");
      return true;
    }
  }
  if (k.res[surplus] > r.storage * 0.55) {
    const amt = Math.floor(k.res[surplus] * 0.3);
    k.res[surplus] -= amt; k.res.gold += amt * VAL[surplus] * 0.8;
    k.last = L("باعت فائض الموارد", "Sold surplus goods");
    return true;
  }
  return false;
}
function aiDiplo(g: Game, k: KRun): boolean {
  if (k.ally && Math.random() < 0.25) {
    const rr = (["wood", "stone", "food"] as Res[])[rint(0, 2)];
    if (k.res[rr] > 120) { k.res[rr] -= 40; gain(g, { [rr]: 40 }); say(g, L(`🎁 حليفتك ${kName(k.id).ar} أرسلت لك 40 ${RES_AR[rr]}.`, `🎁 Your ally ${kName(k.id).en} sent you 40 ${rr}.`), "good"); return true; }
  }
  if (!k.ally && k.relation >= 62 && k.trade && g.offers.length < 3 && !g.offers.some((o) => o.k === k.id && o.kind === "alliance") && Math.random() < 0.4) {
    g.offers.push({ id: ++g.offerSeq, k: k.id, kind: "alliance", give: "gold", gAmt: 0, want: "gold", wAmt: 0, left: 180 });
    say(g, L(`🤝 ${kName(k.id).ar} تقترح عليك تحالفاً!`, `🤝 ${kName(k.id).en} proposes an alliance!`), "ai");
    return true;
  }
  const others = g.k.filter((x) => x.id !== 0 && x.id !== k.id && !k.allies.includes(x.id));
  if (others.length && Math.random() < 0.25) {
    const o = others[rint(0, others.length - 1)];
    k.allies.push(o.id); o.allies.push(k.id);
    say(g, L(`🤝 ${kName(k.id).ar} و${kName(o.id).ar} كوّنتا تحالفاً.`, `🤝 ${kName(k.id).en} and ${kName(o.id).en} formed an alliance.`), "ai");
    k.last = L("كوّنت تحالفاً", "Formed an alliance");
    return true;
  }
  k.relation += rnd(-2, 3);
  return false;
}
function aiThink(g: Game, k: KRun) {
  const P = KINGDOMS[k.id].persona, df = DIFFS[g.diff];
  const acts: [string, number][] = [["build", 5], ["upgrade", 3], ["expand", P.expandW * 2], ["site", P.siteRate * df.site * 1.5], ["trade", P.tradeW * 1.2], ["diplo", 1]];
  for (let i = 0; i < 4; i++) {
    const a = wpick(acts);
    if (!a) break;
    acts.splice(acts.findIndex((x) => x[0] === a), 1);
    const ok = a === "build" ? aiBuild(g, k) : a === "upgrade" ? aiUpgrade(g, k) : a === "expand" ? aiExpand(g, k) : a === "site" ? aiSite(g, k) : a === "trade" ? aiTrade(g, k) : aiDiplo(g, k);
    if (ok) return;
  }
  k.last = L("تدّخر الموارد", "Saving resources");
}

// ---------------- Events ----------------
function randomEvent(g: Game) {
  const k = g.k[0], r = rates(g, 0), roll = Math.random();
  if (roll < 0.22) { const a = 60 + g.level * 12; k.res.food += a; say(g, L(`🌽 موسم حصاد وفير! +${a} طعام.`, `🌽 A bountiful harvest! +${a} food.`), "good"); }
  else if (roll < 0.42) { const a = 50 + g.level * 15; gain(g, { gold: a }); say(g, L(`🐪 قافلة تجار زارت مملكتك: +${a} ذهب.`, `🐪 A merchant caravan visited: +${a} gold.`), "good"); }
  else if (roll < 0.58) { g.rp += 8; say(g, L("🎓 زارك علماء متجولون: +8 نقاط بحث.", "🎓 Travelling scholars visited: +8 research points."), "good"); }
  else if (roll < 0.72) { k.pop += 3; say(g, L("🎪 مهرجان في المدينة جذب مواطنين جدداً (+3).", "🎪 A festival attracted new citizens (+3)."), "good"); }
  else if (roll < 0.9) {
    if (r.defense >= 20) { addXp(g, 30); say(g, L("🛡️ أبراجك أبعدت اللصوص بسلام. +30 خبرة.", "🛡️ Your towers peacefully scared off bandits. +30 XP."), "good"); }
    else { const lost = Math.floor(k.res.gold * 0.06); k.res.gold -= lost; say(g, L(`🦝 لصوص صغار سرقوا ${lost} ذهب. ابنِ برج دفاع!`, `🦝 Sneaky bandits took ${lost} gold. Build a watch tower!`), "warn"); }
  } else { const rr = (["wood", "stone"] as Res[])[rint(0, 1)]; k.res[rr] += 80; say(g, L(`🌈 هدية من الطبيعة: +80 ${RES_AR[rr]}.`, `🌈 Gift from nature: +80 ${rr}.`), "good"); }
}

// ---------------- Victory ----------------
export interface VProg { key: string; ar: string; en: string; cur: number; target: number; emoji: string }
export function victoryProgress(g: Game): VProg[] {
  const topAi = Math.max(...g.k.filter((x) => x.id).map((x) => rates(g, x.id).gold));
  return [
    { key: "economy", emoji: "💰", ar: "التفوق الاقتصادي: اكسب 10000 ذهب وتفوّق في الدخل", en: "Economic: earn 10,000 gold and out-earn every rival", cur: g.stats.gold >= 10000 && rates(g, 0).gold > topAi ? 10000 : Math.min(9999, g.stats.gold), target: 10000 },
    { key: "tech", emoji: "🔬", ar: "التقدم التقني: أنجز كل الأبحاث (16)", en: "Technology: complete all 16 researches", cur: g.research.length, target: RESEARCH.length },
    { key: "territory", emoji: "🗺️", ar: "النفوذ الإقليمي: توسع 5 وسيطرة على 3 مناطق", en: "Territory: expansion 5 and 3 neutral sites", cur: g.k[0].tier - 1 + Math.min(3, g.sites.filter((s) => s.owner === 0).length), target: 7 },
    { key: "diplomacy", emoji: "🤝", ar: "الدبلوماسية: كوّن 4 تحالفات", en: "Diplomacy: form 4 alliances", cur: g.k.filter((x) => x.id && x.ally).length, target: 4 },
  ];
}
function checkVictory(g: Game) {
  if (g.won) return;
  const v = victoryProgress(g);
  const hit = v.find((x) => x.cur >= x.target);
  if (hit) { g.won = hit.key; say(g, L("👑 لقد أصبحت أعظم حاكم في العالم!", "👑 You have become the greatest ruler in the world!"), "good"); }
}

// ---------------- Tick ----------------
export function tick(g: Game) {
  g.time++;
  const df = DIFFS[g.diff];
  for (const k of g.k) {
    const r = rates(g, k.id), cap = r.storage;
    for (const res of RES) {
      const net = r[res];
      if (net > 0) { if (k.res[res] < cap) k.res[res] = Math.min(cap, k.res[res] + net); }
      else k.res[res] = Math.max(0, k.res[res] + net);
    }
    if (k.id === 0) { g.stats.gold += Math.max(0, r.gold); g.rp += r.rp; } else k.rp += r.rp;
    // population
    const grow = (0.05 + k.pop * 0.004) * (1 + (k.id === 0 ? fx(g, "grow") : 0)) * (k.id === 0 ? 1 : KINGDOMS[k.id].persona.growth);
    if (k.res.food > 1 && k.pop < r.popCap) k.pop = Math.min(r.popCap, k.pop + grow);
    else if (k.res.food <= 1 && k.pop > 6) k.pop -= 0.03;
    else if (k.pop > r.popCap + 1) k.pop -= 0.05;
    if (k.id === 0) continue;
    k.relation += (KINGDOMS[k.id].baseRel + (k.ally ? 35 : k.trade ? 15 : 0) - k.relation) * 0.002;
    k.relation = Math.max(-100, Math.min(100, k.relation));
    k.timer -= 1;
    if (k.timer <= 0) { aiThink(g, k); k.timer = (df.interval * rnd(0.8, 1.25)) / Math.max(0.5, KINGDOMS[k.id].persona.growth); }
  }
  // player timers
  if (g.buffs.scholar > 0) g.buffs.scholar--;
  if (g.buffs.discount > 0) g.buffs.discount--;
  for (const e of g.exped) e.left--;
  const done = g.exped.filter((e) => e.left <= 0);
  if (done.length) { g.exped = g.exped.filter((e) => e.left > 0); done.forEach((e) => finishExped(g, e)); }
  g.offers.forEach((o) => o.left--);
  g.offers = g.offers.filter((o) => o.left > 0);
  g.eventTimer--;
  if (g.eventTimer <= 0) { randomEvent(g); g.eventTimer = rnd(100, 170); }
  if (g.time % 5 === 0) checkVictory(g);
}

// ---------------- Save / Load ----------------
export function saveGame(g: Game): boolean {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ ...g, savedAt: Date.now() })); return true; } catch { return false; }
}
export function loadGame(): Game | null {
  try {
    const s = localStorage.getItem(SAVE_KEY);
    if (!s) return null;
    const g = JSON.parse(s) as Game;
    if (!g || g.v !== 1 || !g.k || g.k.length !== 8) return null;
    return g;
  } catch { return null; }
}
export function saveInfo(): { level: number; time: number; diff: string; savedAt: number } | null {
  try {
    const s = localStorage.getItem(SAVE_KEY);
    if (!s) return null;
    const g = JSON.parse(s);
    return { level: g.level, time: g.time, diff: g.diff, savedAt: g.savedAt ?? 0 };
  } catch { return null; }
}
export const deleteSave = () => { try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ } };

export function demoGame(): Game {
  const g = newGame("normal", 1);
  for (let i = 0; i < 700; i++) tick(g);
  const p = g.k[0];
  // showcase player kingdom for the menu background
  const free = sortedPlots(3);
  const types: BType[] = ["market", "school", "warehouse", "tower", "road", "house", "farm", "house", "quarry", "library", "fountain", "road"];
  let n = 0;
  for (const f of free) if (!p.plots[f] && n < types.length) p.plots[f] = { type: types[n++], level: 2 };
  p.tier = 3;
  p.plots[CASTLE_PLOT].level = 2;
  return g;
}
export { tr };
export type { Lang };
export const subjectsFor = (g: Game) => LEVEL_SUBJECTS[g.eduLevel];
