// Static game data for "Rise of Kingdoms" (Three.js / WebGL browser game)
export type Lang = "ar" | "en";
export type LS = string | { ar: string; en: string };
export const tr = (l: LS, lang: Lang): string => (typeof l === "string" ? l : l[lang]);

export type Res = "gold" | "wood" | "stone" | "food";
export const RES: Res[] = ["gold", "wood", "stone", "food"];
export const RES_EMOJI: Record<Res, string> = { gold: "🪙", wood: "🪵", stone: "🪨", food: "🌾" };
export const RES_NAME: Record<Res, { ar: string; en: string }> = {
  gold: { ar: "الذهب", en: "Gold" },
  wood: { ar: "الخشب", en: "Wood" },
  stone: { ar: "الحجر", en: "Stone" },
  food: { ar: "الطعام", en: "Food" },
};
export type Cost = Partial<Record<Res, number>>;

export type BType =
  | "castle" | "academy" | "house" | "farm" | "lumber" | "quarry" | "market" | "warehouse"
  | "school" | "library" | "research" | "road" | "tower" | "fountain" | "garden";

export interface BDef {
  id: BType;
  emoji: string;
  name: { ar: string; en: string };
  desc: { ar: string; en: string };
  unlock: number; // kingdom level
  max: number;
  cost: Cost;
  cm: number; // cost growth per level
  prod?: Partial<Record<Res | "rp", number>>; // per second at level 1
  pop?: number;
  storage?: number;
  edu?: number;
  defense?: number;
  prestige?: number;
  road?: number;
  xp: number;
  unique?: boolean;
}

export const lvlMul = (l: number) => l * (1 + 0.2 * (l - 1));

export const BUILDINGS: Record<BType, BDef> = {
  castle: { id: "castle", emoji: "🏰", name: { ar: "القلعة", en: "Castle" }, desc: { ar: "قلب المملكة: سكان وتخزين وذهب إضافي.", en: "Heart of the kingdom: population, storage and extra gold." }, unlock: 1, max: 4, cost: { wood: 200, stone: 200, gold: 100 }, cm: 2.3, prod: { gold: 0.25 }, pop: 8, storage: 400, defense: 10, prestige: 20, xp: 80, unique: true },
  academy: { id: "academy", emoji: "🎓", name: { ar: "الأكاديمية الملكية", en: "Royal Academy" }, desc: { ar: "ادخلها لحل التحديات التعليمية. كل مستوى يزيد المكافآت.", en: "Enter to solve educational challenges. Each level boosts rewards." }, unlock: 1, max: 3, cost: { wood: 150, stone: 150, gold: 100 }, cm: 2.2, prod: { rp: 0.15 }, edu: 0.12, prestige: 15, xp: 60, unique: true },
  house: { id: "house", emoji: "🏠", name: { ar: "منزل", en: "House" }, desc: { ar: "يزيد عدد السكان الأقصى.", en: "Raises maximum population." }, unlock: 1, max: 3, cost: { wood: 40, stone: 10 }, cm: 2, pop: 5, xp: 12 },
  farm: { id: "farm", emoji: "🌾", name: { ar: "مزرعة", en: "Farm" }, desc: { ar: "تنتج الطعام لإطعام المواطنين.", en: "Produces food to feed citizens." }, unlock: 1, max: 3, cost: { wood: 45, stone: 5 }, cm: 2, prod: { food: 0.7 }, xp: 12 },
  lumber: { id: "lumber", emoji: "🪓", name: { ar: "معمل الخشب", en: "Lumber Mill" }, desc: { ar: "ينتج الخشب من الغابات.", en: "Produces wood from the forest." }, unlock: 1, max: 3, cost: { wood: 30, stone: 15 }, cm: 2, prod: { wood: 0.7 }, xp: 12 },
  quarry: { id: "quarry", emoji: "⛏️", name: { ar: "محجر", en: "Stone Quarry" }, desc: { ar: "ينتج الحجر.", en: "Produces stone." }, unlock: 1, max: 3, cost: { wood: 50, stone: 10 }, cm: 2, prod: { stone: 0.55 }, xp: 14 },
  market: { id: "market", emoji: "🏪", name: { ar: "سوق", en: "Market" }, desc: { ar: "يولّد الذهب ويفتح التجارة وتحسين الأسعار.", en: "Generates gold, enables trade and better prices." }, unlock: 2, max: 3, cost: { wood: 80, stone: 60, gold: 40 }, cm: 2, prod: { gold: 0.5 }, xp: 25 },
  road: { id: "road", emoji: "🛤️", name: { ar: "طريق", en: "Road" }, desc: { ar: "يزيد الإنتاج الكلي قليلاً (حتى 12 طريقاً).", en: "Slightly boosts all production (up to 12 roads)." }, unlock: 2, max: 2, cost: { wood: 5, stone: 12 }, cm: 2, road: 0.02, xp: 4 },
  warehouse: { id: "warehouse", emoji: "📦", name: { ar: "مستودع", en: "Warehouse" }, desc: { ar: "يزيد سعة التخزين.", en: "Increases storage capacity." }, unlock: 3, max: 3, cost: { wood: 100, stone: 80 }, cm: 2, storage: 500, xp: 20 },
  school: { id: "school", emoji: "🏫", name: { ar: "مدرسة", en: "School" }, desc: { ar: "تزيد مكافآت الإجابات الصحيحة وتنتج نقاط بحث.", en: "Boosts quiz rewards and makes research points." }, unlock: 3, max: 3, cost: { wood: 120, stone: 100, gold: 80 }, cm: 2, prod: { rp: 0.08 }, edu: 0.05, prestige: 6, xp: 30 },
  tower: { id: "tower", emoji: "🗼", name: { ar: "برج دفاع", en: "Watch Tower" }, desc: { ar: "يحمي المملكة من اللصوص والأحداث السيئة.", en: "Protects the kingdom from bandits and bad events." }, unlock: 4, max: 3, cost: { stone: 120, wood: 60 }, cm: 2, defense: 12, prestige: 4, xp: 25 },
  library: { id: "library", emoji: "📚", name: { ar: "مكتبة", en: "Library" }, desc: { ar: "تفتح مكافآت بحث وتعليم أكبر.", en: "Unlocks bigger research and education bonuses." }, unlock: 4, max: 3, cost: { wood: 150, stone: 150, gold: 150 }, cm: 2, prod: { rp: 0.25 }, edu: 0.08, prestige: 10, xp: 40 },
  research: { id: "research", emoji: "🔭", name: { ar: "مركز الأبحاث", en: "Research Center" }, desc: { ar: "ينتج نقاط بحث باستمرار.", en: "Continuously produces research points." }, unlock: 5, max: 3, cost: { stone: 250, wood: 200, gold: 300 }, cm: 2, prod: { rp: 0.7 }, prestige: 12, xp: 60 },
  fountain: { id: "fountain", emoji: "⛲", name: { ar: "نافورة", en: "Fountain" }, desc: { ar: "زينة تزيد هيبة المملكة.", en: "Decoration that raises kingdom prestige." }, unlock: 6, max: 2, cost: { stone: 200, gold: 100 }, cm: 2, prestige: 25, xp: 30 },
  garden: { id: "garden", emoji: "🌷", name: { ar: "حديقة ملكية", en: "Royal Garden" }, desc: { ar: "زينة جميلة تزيد الهيبة وقليلاً من الطعام.", en: "Beautiful decoration: prestige and a little food." }, unlock: 7, max: 2, cost: { wood: 100, gold: 60 }, cm: 2, prod: { food: 0.2 }, prestige: 15, xp: 20 },
};
export const BUILD_ORDER: BType[] = ["house", "farm", "lumber", "quarry", "market", "road", "warehouse", "school", "tower", "library", "research", "fountain", "garden"];

export function costOf(def: BDef, toLevel: number): Cost {
  const f = Math.pow(def.cm, toLevel - 1);
  const c: Cost = {};
  for (const r of RES) if (def.cost[r]) c[r] = Math.round((def.cost[r] as number) * f);
  return c;
}

// ---------- Plot grid ----------
export const PLOT_N = 7;
export const PLOT_SP = 3.4;
export const CASTLE_PLOT = 24;
export const plotGX = (i: number) => (i % PLOT_N) - 3;
export const plotGZ = (i: number) => Math.floor(i / PLOT_N) - 3;
export function plotTier(i: number): number {
  if (i === CASTLE_PLOT) return 0;
  const d = Math.hypot(plotGX(i), plotGZ(i));
  if (d <= 2.01) return 1;
  if (d <= 2.3) return 2;
  if (d <= 3.01) return 3;
  if (d <= 3.7) return 4;
  return 5;
}
export const ALL_PLOTS = Array.from({ length: PLOT_N * PLOT_N }, (_, i) => i);
export const TERRITORY_R = [0, 9, 10.5, 12, 13.8, 15.8];

export interface TierReq { level: number; pop: number; cost: Cost; research?: number; sites?: number }
export const TIER_REQ: Record<number, TierReq> = {
  2: { level: 3, pop: 18, cost: { wood: 250, stone: 150, gold: 100 } },
  3: { level: 5, pop: 40, cost: { wood: 500, stone: 350, gold: 300 } },
  4: { level: 8, pop: 70, cost: { wood: 900, stone: 700, gold: 700 }, research: 3 },
  5: { level: 11, pop: 110, cost: { wood: 1500, stone: 1200, gold: 1500 }, research: 6, sites: 1 },
};

// ---------- Research ----------
export type Branch = "economy" | "agriculture" | "engineering" | "education";
export interface RNode { id: string; branch: Branch; tier: number; cost: number; emoji: string; name: { ar: string; en: string }; desc: { ar: string; en: string }; fx: Record<string, number> }
export const BRANCHES: { id: Branch; emoji: string; name: { ar: string; en: string } }[] = [
  { id: "economy", emoji: "💰", name: { ar: "الاقتصاد", en: "Economy" } },
  { id: "agriculture", emoji: "🌱", name: { ar: "الزراعة", en: "Agriculture" } },
  { id: "engineering", emoji: "🏗️", name: { ar: "الهندسة", en: "Engineering" } },
  { id: "education", emoji: "📖", name: { ar: "التعليم", en: "Education" } },
];
const rn = (id: string, branch: Branch, tier: number, cost: number, emoji: string, ar: string, en: string, dar: string, den: string, fx: Record<string, number>): RNode => ({ id, branch, tier, cost, emoji, name: { ar, en }, desc: { ar: dar, en: den }, fx });
export const RESEARCH: RNode[] = [
  rn("e1", "economy", 1, 15, "🪙", "أساسيات التجارة", "Trade Basics", "+10% إنتاج الذهب", "+10% gold production", { gold: 0.1 }),
  rn("e2", "economy", 2, 35, "⚖️", "قانون السوق", "Market Law", "أسعار بيع أفضل +10% و+5% ذهب", "+10% sell prices, +5% gold", { sell: 0.1, gold: 0.05 }),
  rn("e3", "economy", 3, 70, "🏦", "المصرف الملكي", "Royal Bank", "+15% إنتاج الذهب", "+15% gold production", { gold: 0.15 }),
  rn("e4", "economy", 4, 130, "🌍", "التجارة العالمية", "Global Commerce", "+10% لكل الإنتاج و+10% أسعار البيع", "+10% all production, +10% sell prices", { all: 0.1, sell: 0.1 }),
  rn("a1", "agriculture", 1, 15, "🌽", "تدوير المحاصيل", "Crop Rotation", "+15% إنتاج الطعام", "+15% food production", { food: 0.15 }),
  rn("a2", "agriculture", 2, 35, "💧", "الري الحديث", "Irrigation", "+10% طعام ونمو سكاني أسرع", "+10% food, faster population growth", { food: 0.1, grow: 0.5 }),
  rn("a3", "agriculture", 3, 70, "🧺", "التسميد", "Fertilizer", "+20% إنتاج الطعام", "+20% food production", { food: 0.2 }),
  rn("a4", "agriculture", 4, 130, "🌾", "المخازن الكبرى", "Great Granaries", "+15% طعام و+20% تخزين", "+15% food, +20% storage", { food: 0.15, storage: 0.2 }),
  rn("g1", "engineering", 1, 15, "🔨", "أدوات أفضل", "Better Tools", "-10% تكلفة البناء", "-10% construction cost", { build: 0.1 }),
  rn("g2", "engineering", 2, 35, "🧱", "فن البناء بالحجر", "Stonemasonry", "+15% حجر و+10% خشب", "+15% stone, +10% wood", { stone: 0.15, wood: 0.1 }),
  rn("g3", "engineering", 3, 70, "📐", "الهندسة المعمارية", "Architecture", "-10% بناء و-10% ترقية", "-10% build, -10% upgrade cost", { build: 0.1, upgrade: 0.1 }),
  rn("g4", "engineering", 4, 130, "🏛️", "كبار البنائين", "Master Builders", "-15% ترقية و+25% تخزين", "-15% upgrade cost, +25% storage", { upgrade: 0.15, storage: 0.25 }),
  rn("d1", "education", 1, 15, "📝", "حلقة القراءة", "Reading Circle", "+15% مكافآت الأسئلة", "+15% quiz rewards", { edu: 0.15 }),
  rn("d2", "education", 2, 35, "🧠", "تحديات متقدمة", "Advanced Challenges", "يفتح أسئلة متوسطة الصعوبة و+10% مكافآت", "Unlocks medium questions, +10% rewards", { edu: 0.1, diff: 1 }),
  rn("d3", "education", 3, 70, "🎖️", "نقابة العلماء", "Scholars' Guild", "+20% مكافآت و+10% نقاط بحث", "+20% rewards, +10% research points", { edu: 0.2, rp: 0.1 }),
  rn("d4", "education", 4, 130, "🌟", "الحكمة العظمى", "Grand Wisdom", "يفتح أسئلة متقدمة و+25% مكافآت", "Unlocks hard questions, +25% rewards", { edu: 0.25, diff: 1 }),
];

// ---------- Kingdoms ----------
export interface Persona {
  pref: Partial<Record<BType, number>>;
  mul: Partial<Record<Res | "rp" | "all", number>>;
  siteRate: number; expandW: number; tradeW: number; costMul: number; growth: number;
  startTier: number; startBuild: [BType, number][]; startRes: number;
}
export interface KDef {
  id: number; name: { ar: string; en: string }; desc: { ar: string; en: string };
  color: number; emoji: string; style: number; persona: Persona; pos: [number, number];
  baseRel: number;
}
const startCommon: [BType, number][] = [["house", 1], ["house", 1], ["farm", 1], ["farm", 1], ["lumber", 1], ["quarry", 1]];
export const KINGDOMS: KDef[] = [
  { id: 0, name: { ar: "مملكتك", en: "Your Kingdom" }, desc: { ar: "قرية صغيرة تحلم بالعظمة.", en: "A small village dreaming of greatness." }, color: 0x2d6cdf, emoji: "👑", style: 0, pos: [0, 64], baseRel: 0,
    persona: { pref: {}, mul: {}, siteRate: 1, expandW: 1, tradeW: 1, costMul: 1, growth: 1, startTier: 1, startBuild: [], startRes: 0 } },
  { id: 1, name: { ar: "مملكة الخضراء", en: "Verdantia" }, desc: { ar: "مزارع واسعة وأطعمة وفيرة.", en: "Vast farmland and plentiful food." }, color: 0x2fa84f, emoji: "🌾", style: 1, pos: [-64, -64], baseRel: 25,
    persona: { pref: { farm: 3, house: 2, lumber: 1, quarry: 1, market: 1, warehouse: 1.2, school: 0.5 }, mul: { food: 1.4 }, siteRate: 1, expandW: 1, tradeW: 1, costMul: 1, growth: 1, startTier: 1, startBuild: [...startCommon, ["farm", 1]], startRes: 200 } },
  { id: 2, name: { ar: "مملكة التجار", en: "Mercantia" }, desc: { ar: "أسواق مزدحمة وثروة هائلة.", en: "Busy markets and great wealth." }, color: 0xf2b705, emoji: "💰", style: 2, pos: [0, -64], baseRel: 15,
    persona: { pref: { market: 3.5, house: 1.5, farm: 1.2, warehouse: 2, lumber: 1, quarry: 1, road: 1 }, mul: { gold: 1.4 }, siteRate: 1, expandW: 1, tradeW: 2.5, costMul: 1, growth: 1, startTier: 1, startBuild: [...startCommon, ["market", 1]], startRes: 200 } },
  { id: 3, name: { ar: "مملكة المعرفة", en: "Sapientia" }, desc: { ar: "علماء ومكتبات ومراصد.", en: "Scholars, libraries and observatories." }, color: 0x8e44ad, emoji: "🔬", style: 3, pos: [64, -64], baseRel: 20,
    persona: { pref: { school: 3, library: 3, research: 3, house: 1.5, farm: 1.2, lumber: 1, quarry: 1, market: 0.8 }, mul: { rp: 1.5 }, siteRate: 0.8, expandW: 0.8, tradeW: 1, costMul: 1, growth: 1, startTier: 1, startBuild: [...startCommon, ["school", 1]], startRes: 200 } },
  { id: 4, name: { ar: "مملكة الأفق", en: "Horizonia" }, desc: { ar: "مستكشفون يوسعون حدودهم دائماً.", en: "Explorers always widening their borders." }, color: 0xd63031, emoji: "🧭", style: 4, pos: [-64, 0], baseRel: 5,
    persona: { pref: { house: 2, farm: 1.5, lumber: 1.5, quarry: 1.5, tower: 1, road: 1.5, market: 1 }, mul: {}, siteRate: 2.2, expandW: 2.5, tradeW: 1, costMul: 1, growth: 1, startTier: 1, startBuild: startCommon, startRes: 220 } },
  { id: 5, name: { ar: "مملكة الوئام", en: "Harmonia" }, desc: { ar: "نمو متوازن في كل المجالات.", en: "Balanced growth in all areas." }, color: 0xe67e22, emoji: "⚖️", style: 5, pos: [64, 0], baseRel: 25,
    persona: { pref: { house: 1.5, farm: 1.5, lumber: 1.5, quarry: 1.5, market: 1.5, school: 1, warehouse: 1, library: 1, tower: 0.6 }, mul: { all: 1.12 }, siteRate: 1.2, expandW: 1.2, tradeW: 1.3, costMul: 1, growth: 1, startTier: 1, startBuild: [...startCommon, ["market", 1]], startRes: 200 } },
  { id: 6, name: { ar: "مملكة البنائين", en: "Constructia" }, desc: { ar: "طرق وأبراج ومبانٍ ضخمة بتكلفة أقل.", en: "Roads, towers and mighty buildings at lower cost." }, color: 0x16a6a6, emoji: "🏗️", style: 6, pos: [-64, 64], baseRel: 20,
    persona: { pref: { road: 2.5, warehouse: 2.5, tower: 2, house: 2, lumber: 1.5, quarry: 2, farm: 1.2, market: 1 }, mul: { stone: 1.2, wood: 1.2 }, siteRate: 1, expandW: 1.4, tradeW: 1, costMul: 0.75, growth: 1, startTier: 1, startBuild: [...startCommon, ["road", 1], ["road", 1]], startRes: 200 } },
  { id: 7, name: { ar: "مملكة التاج القديم", en: "Old Crown" }, desc: { ar: "بدأت قوية لكنها تتطور ببطء.", en: "Started strong but develops slowly." }, color: 0xd9529f, emoji: "👑", style: 7, pos: [64, 64], baseRel: 10,
    persona: { pref: { house: 1.5, farm: 1.2, market: 1.5, lumber: 1, quarry: 1, school: 1, library: 1, tower: 1, fountain: 1 }, mul: {}, siteRate: 0.5, expandW: 0.4, tradeW: 0.7, costMul: 1.3, growth: 0.55, startTier: 2, startBuild: [...startCommon, ["farm", 2], ["house", 2], ["market", 2], ["school", 1], ["tower", 1], ["warehouse", 1], ["lumber", 2], ["quarry", 2], ["house", 1], ["farm", 1]], startRes: 400 } },
];

export interface SiteDef { id: number; pos: [number, number]; kind: "forest" | "mine" | "farm" | "lake" | "plains"; emoji: string; name: { ar: string; en: string }; bonus: Partial<Record<Res | "all", number>>; level: number }
export const SITES: SiteDef[] = [
  { id: 0, pos: [-32, -32], kind: "forest", emoji: "🌲", name: { ar: "الغابة الهامسة", en: "Whispering Forest" }, bonus: { wood: 0.25 }, level: 2 },
  { id: 1, pos: [32, -32], kind: "mine", emoji: "⛰️", name: { ar: "تلال الحديد", en: "Iron Hills" }, bonus: { stone: 0.25 }, level: 3 },
  { id: 2, pos: [-32, 32], kind: "farm", emoji: "🌻", name: { ar: "الوادي الذهبي", en: "Golden Valley" }, bonus: { food: 0.25 }, level: 2 },
  { id: 3, pos: [32, 32], kind: "lake", emoji: "🏞️", name: { ar: "بحيرة الفضة", en: "Silver Lake" }, bonus: { gold: 0.2 }, level: 3 },
  { id: 4, pos: [0, 0], kind: "plains", emoji: "🏛️", name: { ar: "سهل التاج", en: "Crown Plains" }, bonus: { all: 0.1 }, level: 5 },
];

// ---------- Missions ----------
export interface MissionDef { id: string; metric: string; target: number; text: { ar: string; en: string }; reward: Partial<Record<Res | "xp" | "rp", number>> }
const ms = (id: string, metric: string, target: number, ar: string, en: string, reward: MissionDef["reward"]): MissionDef => ({ id, metric, target, text: { ar, en }, reward });
export const MISSIONS: MissionDef[] = [
  ms("m1", "correct", 3, "أجب عن 3 أسئلة صحيحة في الأكاديمية", "Answer 3 questions correctly in the Academy", { gold: 60, xp: 30, rp: 5 }),
  ms("m2", "b:house", 4, "ابنِ 4 منازل", "Build 4 houses", { wood: 80, xp: 30 }),
  ms("m3", "b:farm", 3, "ابنِ 3 مزارع", "Build 3 farms", { food: 100, xp: 30 }),
  ms("m4", "pop", 15, "بلّغ عدد السكان 15", "Reach a population of 15", { gold: 80, xp: 40 }),
  ms("m5", "exped", 2, "أرسل العمال في رحلتين", "Send workers on 2 expeditions", { stone: 80, xp: 30 }),
  ms("m6", "lvl", 3, "بلّغ مستوى المملكة 3", "Reach kingdom level 3", { gold: 120, wood: 100, xp: 20 }),
  ms("m7", "b:market", 1, "ابنِ سوقاً", "Build a market", { gold: 100, xp: 50 }),
  ms("m8", "trades", 2, "أجرِ صفقتي تجارة", "Make 2 trades", { gold: 100, xp: 40 }),
  ms("m9", "b:quarry", 2, "ابنِ محجرين", "Build 2 quarries", { stone: 120, xp: 40 }),
  ms("m10", "tier", 2, "وسّع أراضي مملكتك", "Expand your territory", { gold: 150, xp: 80 }),
  ms("m11", "b:school", 1, "ابنِ مدرسة", "Build a school", { gold: 150, rp: 15, xp: 60 }),
  ms("m12", "agreements", 1, "وقّع اتفاقية تجارة مع مملكة", "Sign a trade agreement with a kingdom", { gold: 150, xp: 70 }),
  ms("m13", "correct", 20, "أجب عن 20 سؤالاً صحيحاً", "Answer 20 questions correctly", { gold: 200, rp: 20, xp: 100 }),
  ms("m14", "pop", 40, "بلّغ عدد السكان 40", "Reach a population of 40", { wood: 250, stone: 150, xp: 100 }),
  ms("m15", "research", 2, "أنجز بحثين", "Complete 2 research topics", { gold: 250, xp: 100 }),
  ms("m16", "b:warehouse", 2, "ابنِ مستودعين", "Build 2 warehouses", { wood: 200, stone: 200, xp: 80 }),
  ms("m17", "sites", 1, "اسيطر على منطقة محايدة", "Claim a neutral territory", { gold: 400, xp: 150 }),
  ms("m18", "allies", 1, "كوّن تحالفاً", "Form an alliance", { gold: 300, xp: 150 }),
  ms("m19", "b:library", 1, "ابنِ مكتبة", "Build a library", { gold: 300, rp: 30, xp: 120 }),
  ms("m20", "streak", 8, "أجب 8 أسئلة متتالية بشكل صحيح", "Answer 8 questions in a row correctly", { gold: 300, rp: 40, xp: 150 }),
  ms("m21", "castle", 3, "طوّر القلعة إلى المستوى 3", "Upgrade the castle to level 3", { gold: 500, xp: 250 }),
  ms("m22", "research", 8, "أنجز 8 أبحاث", "Complete 8 research topics", { gold: 600, rp: 50, xp: 300 }),
  ms("m23", "tier", 4, "وسّع أراضيك إلى المستوى 4", "Expand to territory level 4", { gold: 800, xp: 400 }),
  ms("m24", "gold", 6000, "اجمع 6000 ذهب إجمالاً", "Earn 6000 gold in total", { wood: 800, stone: 800, xp: 500 }),
];

export const MAX_LEVEL = 15;
export const xpNeed = (lvl: number) => Math.round(50 * Math.pow(lvl, 1.55));

export const DIFFS = {
  easy: { ai: 0.65, interval: 15, site: 0.7 },
  normal: { ai: 1, interval: 10, site: 1 },
  hard: { ai: 1.35, interval: 6.5, site: 1.4 },
} as const;
export type Difficulty = keyof typeof DIFFS;

export interface Style { wall: number; roof: number; trim: number; shape: "hip" | "cone" | "dome" | "flat" | "steep" | "pagoda" }
export const STYLES: Style[] = [
  { wall: 0xeadfc4, roof: 0xb23a2e, trim: 0x8b5a2b, shape: "hip" },
  { wall: 0xf0e2c0, roof: 0x6f9e3f, trim: 0x7a5a2b, shape: "cone" },
  { wall: 0xf3e3b0, roof: 0xd4a017, trim: 0xa0522d, shape: "dome" },
  { wall: 0xd6e4f0, roof: 0x3b6fb6, trim: 0x6b7a8f, shape: "flat" },
  { wall: 0x9aa0a6, roof: 0x6e1f1f, trim: 0x4a4a4a, shape: "steep" },
  { wall: 0xf4d9b5, roof: 0xd35400, trim: 0x8b5a2b, shape: "hip" },
  { wall: 0xc4cacf, roof: 0x2c4a5e, trim: 0x34495e, shape: "pagoda" },
  { wall: 0xf3d6e4, roof: 0x8e44ad, trim: 0xb8860b, shape: "cone" },
];
