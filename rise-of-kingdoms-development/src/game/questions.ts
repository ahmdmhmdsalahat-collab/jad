import type { LS } from "./data";

export type Subject = "math" | "arabic" | "science";
export type QType = "mcq" | "input" | "match";
export interface Q {
  id: string;
  subject: Subject;
  level: 1 | 2;
  diff: 1 | 2 | 3;
  type: QType;
  q: LS;
  visual?: string; // big visual (emoji / expression) shown in LTR
  options?: string[];
  answer?: number;
  num?: number;
  pairs?: [string, string][];
  hint: LS;
  explain: LS;
}

export const SUBJECTS: Record<Subject, { emoji: string; ar: string; en: string }> = {
  math: { emoji: "🔢", ar: "الرياضيات", en: "Math" },
  arabic: { emoji: "📜", ar: "اللغة العربية", en: "Arabic" },
  science: { emoji: "⚡", ar: "العلوم", en: "Science" },
};
export const LEVEL_SUBJECTS: Record<1 | 2, Subject[]> = { 1: ["math", "arabic"], 2: ["arabic", "science"] };

const rint = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));
const pick = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)];
export function shuffle<T>(a: T[]): T[] {
  const r = a.slice();
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

let sid = 0;
const REGISTRY: Q[] = [];
const mc = (subject: Subject, level: 1 | 2, diff: 1 | 2 | 3, q: LS, correct: string, wrongs: string[], hint: LS, explain: LS, visual?: string): Q => {
  const item: Q = { id: "s" + sid++, subject, level, diff, type: "mcq", q, visual, options: [correct, ...wrongs], answer: 0, hint, explain };
  REGISTRY.push(item);
  return item;
};

// ===================== LEVEL 1 : GRADES 1-3 =====================
const PREP: [string, string, string[], string, string][] = [
  ["ذهب أحمد ___ المدرسة.", "إلى", ["عن", "على", "في"], "🏫", "نستعمل (إلى) للدلالة على الاتجاه نحو مكان."],
  ["الكتاب ___ الطاولة.", "على", ["إلى", "عن", "من"], "📖", "الكتاب فوق الطاولة، فنقول (على)."],
  ["السمكة تعيش ___ الماء.", "في", ["إلى", "عن", "حتى"], "🐟", "السمكة داخل الماء، فنقول (في)."],
  ["أخذتُ الهدية ___ أمي.", "من", ["إلى", "على", "في"], "🎁", "بدأ الأخذ من الأم، فنقول (من)."],
  ["جلس الطفل ___ الكرسي.", "على", ["من", "عن", "إلى"], "🪑", "جلس فوق الكرسي، فنقول (على)."],
  ["لعبتُ ___ أصدقائي في الحديقة.", "مع", ["على", "عن", "في"], "⚽", "اللعب برفقة الأصدقاء، فنقول (مع)."],
  ["وضعتُ القلم ___ الحقيبة.", "في", ["عن", "من", "حتى"], "🎒", "القلم داخل الحقيبة، فنقول (في)."],
  ["سافر أبي ___ المدينة.", "إلى", ["عن", "على", "بـ"], "🚌", "السفر باتجاه المدينة، فنقول (إلى)."],
];
PREP.forEach(([s, c, w, v, e]) => mc("arabic", 1, 1, { ar: "اختر حرف الجر الصحيح:", en: "Choose the correct preposition:" }, c, w, { ar: "فكّر في مكان الشيء أو اتجاه الحركة.", en: "Think about where it is or where it goes." }, e, v + "  " + s));

const SENT: [string, string, string[], string, string][] = [
  ["الشمس ___ في الصباح.", "تشرق", ["تسبح", "تطير", "تأكل"], "☀️", "الشمس تشرق صباحاً."],
  ["القطة تشرب ___.", "الحليب", ["الكتاب", "الحجر", "السيارة"], "🐱", "القطة تشرب الحليب."],
  ["العصفور ___ في السماء.", "يطير", ["يسبح", "ينام تحت الماء", "يجري تحت الأرض"], "🐦", "العصفور له جناحان ويطير."],
  ["نذهب إلى ___ لنتعلم.", "المدرسة", ["السوق", "المطعم", "المطار"], "🏫", "نتعلم في المدرسة."],
  ["أنام في ___ ليلاً.", "السرير", ["النهر", "السيارة", "المدرسة"], "🛏️", "ننام على السرير في الليل."],
  ["السمكة تسبح في ___.", "الماء", ["الهواء", "الرمل", "السماء"], "🐠", "السمكة تسبح في الماء."],
  ["أغسل يدي بالماء و___.", "الصابون", ["الكرسي", "القلم", "الحقيبة"], "🧼", "نغسل أيدينا بالماء والصابون."],
  ["القمر يظهر في ___.", "الليل", ["النهار", "الظهيرة", "الصباح"], "🌙", "القمر يظهر ليلاً."],
];
SENT.forEach(([s, c, w, v, e]) => mc("arabic", 1, 1, { ar: "أكمل الجملة:", en: "Complete the sentence:" }, c, w, { ar: "اقرأ الجملة بصوت عالٍ واختر ما يناسب المعنى.", en: "Read it aloud and pick what makes sense." }, e, v + "  " + s));

// Arabic letter forms
const LETTERS: Record<string, { forms: [string, string, string, string]; words: [string, string, string] }> = {
  "ب": { forms: ["ب", "بـ", "ـبـ", "ـب"], words: ["بيت", "كبير", "قلب"] },
  "ج": { forms: ["ج", "جـ", "ـجـ", "ـج"], words: ["جمل", "نجم", "تاج"] },
  "ع": { forms: ["ع", "عـ", "ـعـ", "ـع"], words: ["عين", "شعر", "سمع"] },
  "م": { forms: ["م", "مـ", "ـمـ", "ـم"], words: ["مدرسة", "قمر", "نجم"] },
  "ه": { forms: ["ه", "هـ", "ـهـ", "ـه"], words: ["هلال", "نهر", "وجه"] },
  "ك": { forms: ["ك", "كـ", "ـكـ", "ـك"], words: ["كتاب", "مكتب", "سمك"] },
  "ن": { forms: ["ن", "نـ", "ـنـ", "ـن"], words: ["نهر", "منزل", "عين"] },
  "س": { forms: ["س", "سـ", "ـسـ", "ـس"], words: ["سمك", "مسجد", "شمس"] },
};
const POS_NAME = [{ ar: "في أول الكلمة", en: "at the beginning of a word" }, { ar: "في وسط الكلمة", en: "in the middle of a word" }, { ar: "في آخر الكلمة", en: "at the end of a word" }];
function genLetter(): Q {
  const l = pick(Object.keys(LETTERS));
  const pos = rint(0, 2);
  const L = LETTERS[l];
  const correct = L.forms[pos + 1];
  const wrongs = L.forms.filter((_, i) => i !== pos + 1);
  return {
    id: `g-letter-${l}-${pos}`, subject: "arabic", level: 1, diff: 2, type: "mcq",
    q: { ar: `اختر الشكل الصحيح لحرف (${l}) ${POS_NAME[pos].ar}:`, en: `Choose the correct shape of the letter (${l}) ${POS_NAME[pos].en}:` },
    visual: `${l}  →  ${L.words[pos]}`, options: [correct, ...wrongs], answer: 0,
    hint: { ar: `انظر إلى الكلمة: ${L.words[pos]}`, en: `Look at the word: ${L.words[pos]}` },
    explain: { ar: `الشكل الصحيح للحرف ${POS_NAME[pos].ar} هو ( ${correct} ) كما في كلمة ${L.words[pos]}.`, en: `The correct shape is ( ${correct} ), as in the word ${L.words[pos]}.` },
  };
}

const OPP: [string, string][] = [["كبير", "صغير"], ["طويل", "قصير"], ["حار", "بارد"], ["ليل", "نهار"], ["فوق", "تحت"], ["سريع", "بطيء"], ["جميل", "قبيح"], ["قوي", "ضعيف"], ["مفتوح", "مغلق"], ["قديم", "جديد"], ["أمام", "خلف"], ["داخل", "خارج"], ["سعيد", "حزين"], ["نظيف", "وسخ"], ["ثقيل", "خفيف"], ["غني", "فقير"]];
function genOpp(): Q {
  const i = rint(0, OPP.length - 1);
  const dir = rint(0, 1);
  const w = OPP[i][dir], c = OPP[i][1 - dir];
  const others = shuffle(OPP.filter((_, j) => j !== i).map((p) => p[rint(0, 1)])).slice(0, 3);
  return {
    id: `g-opp-${w}`, subject: "arabic", level: 1, diff: 1, type: "mcq",
    q: { ar: `ما عكس كلمة (${w})؟`, en: `What is the opposite of the word (${w})?` }, options: [c, ...others], answer: 0,
    hint: { ar: `تبدأ الكلمة بحرف (${c[0]})`, en: `The word starts with the letter (${c[0]})` },
    explain: { ar: `عكس ${w} هو ${c}.`, en: `The opposite of ${w} is ${c}.` },
  };
}
function genMatchOpp(): Q {
  const n = rint(3, 4);
  const pairs = shuffle(OPP).slice(0, n).map((p) => (rint(0, 1) ? p : ([p[1], p[0]] as [string, string])));
  return { id: `g-mopp-${pairs.map((p) => p[0]).join("")}`, subject: "arabic", level: 1, diff: n === 3 ? 1 : 2, type: "match", q: { ar: "صِل كل كلمة بعكسها:", en: "Match each word with its opposite:" }, pairs, hint: { ar: "اضغط على كلمة ثم على عكسها.", en: "Tap a word, then tap its opposite." }, explain: { ar: pairs.map((p) => `${p[0]} ↔ ${p[1]}`).join("  |  "), en: pairs.map((p) => `${p[0]} ↔ ${p[1]}`).join("  |  ") } };
}
const MEAN: [string, string][] = [["قمر", "🌙"], ["شمس", "☀️"], ["كتاب", "📖"], ["قلم", "✏️"], ["تفاحة", "🍎"], ["بيت", "🏠"], ["سيارة", "🚗"], ["شجرة", "🌳"], ["سمكة", "🐟"], ["قطة", "🐱"], ["وردة", "🌹"], ["كرة", "⚽"], ["موزة", "🍌"], ["طائرة", "✈️"], ["نجمة", "⭐"], ["حصان", "🐴"]];
function genMatchMean(): Q {
  const pairs = shuffle(MEAN).slice(0, 3);
  return { id: `g-mmean-${pairs.map((p) => p[0]).join("")}`, subject: "arabic", level: 1, diff: 1, type: "match", q: { ar: "صِل كل كلمة بمعناها (الصورة):", en: "Match each word with its picture:" }, pairs, hint: { ar: "انظر إلى الصور جيداً.", en: "Look at the pictures carefully." }, explain: { ar: pairs.map((p) => `${p[0]} = ${p[1]}`).join("  |  "), en: pairs.map((p) => `${p[0]} = ${p[1]}`).join("  |  ") } };
}
function genVocab(): Q {
  const i = rint(0, MEAN.length - 1);
  const others = shuffle(MEAN.filter((_, j) => j !== i)).slice(0, 3).map((p) => p[0]);
  return { id: `g-vocab-${MEAN[i][0]}`, subject: "arabic", level: 1, diff: 1, type: "mcq", q: { ar: "ماذا ترى في الصورة؟ اختر الكلمة الصحيحة:", en: "What do you see? Choose the right word:" }, visual: MEAN[i][1], options: [MEAN[i][0], ...others], answer: 0, hint: { ar: `تبدأ الكلمة بحرف (${MEAN[i][0][0]})`, en: `It starts with (${MEAN[i][0][0]})` }, explain: { ar: `هذه الصورة تعني: ${MEAN[i][0]}.`, en: `This picture means: ${MEAN[i][0]}.` } };
}

// math
const EM = ["🍎", "⭐", "🐟", "🎈", "🍪", "🌸", "🐥"];
const AR_NUM = ["صفر", "واحد", "اثنان", "ثلاثة", "أربعة", "خمسة", "ستة", "سبعة", "ثمانية", "تسعة", "عشرة"];
function numQ(id: string, diff: 1 | 2 | 3, q: LS, visual: string | undefined, ans: number, hint: LS, explain: LS, forceMcq?: boolean): Q {
  const asInput = !forceMcq && Math.random() < 0.45;
  if (asInput) return { id, subject: "math", level: 1, diff, type: "input", q, visual, num: ans, hint, explain };
  const set = new Set<number>([ans]);
  let guard = 0;
  while (set.size < 4 && guard++ < 50) {
    const v = ans + rint(-4, 4);
    if (v >= 0 && v !== ans) set.add(v);
  }
  let k = 1;
  while (set.size < 4) set.add(ans + 5 + k++);
  return { id, subject: "math", level: 1, diff, type: "mcq", q, visual, options: [...set].map(String), answer: [...set].indexOf(ans), hint, explain };
}
function genAdd(): Q {
  const diff = pick([1, 1, 2, 3]) as 1 | 2 | 3;
  let a: number, b: number;
  if (diff === 1) { a = rint(1, 8); b = rint(1, 9 - a); } else if (diff === 2) { a = rint(5, 15); b = rint(3, 15); } else { a = rint(10, 60); b = rint(5, 39); }
  const e = pick(EM);
  const vis = diff === 1 ? `${e.repeat(a)} + ${e.repeat(b)}\n${a} + ${b} = ?` : `${a} + ${b} = ?`;
  return numQ(`g-add-${a}-${b}`, diff, { ar: "أكمل الجمع:", en: "Complete the addition:" }, vis, a + b, { ar: "عُدّ الأشياء كلها معاً.", en: "Count all the things together." }, { ar: `${a} + ${b} = ${a + b}`, en: `${a} + ${b} = ${a + b}` });
}
function genSub(): Q {
  const diff = pick([1, 1, 2, 3]) as 1 | 2 | 3;
  let a: number, b: number;
  if (diff === 1) { a = rint(3, 10); b = rint(1, a - 1); } else if (diff === 2) { a = rint(10, 20); b = rint(2, a - 1); } else { a = rint(30, 100); b = rint(5, a - 1); }
  const e = pick(EM);
  const vis = diff === 1 ? `${e.repeat(a)}  − ${b}\n${a} − ${b} = ?` : `${a} − ${b} = ?`;
  return numQ(`g-sub-${a}-${b}`, diff, { ar: "أكمل الطرح:", en: "Complete the subtraction:" }, vis, a - b, { ar: "ابدأ من العدد الأكبر وعُدّ للخلف.", en: "Start from the bigger number and count back." }, { ar: `${a} − ${b} = ${a - b}`, en: `${a} − ${b} = ${a - b}` });
}
function genMul(): Q {
  const diff = pick([2, 2, 3]) as 2 | 3;
  const a = diff === 2 ? rint(2, 5) : rint(2, 10), b = diff === 2 ? rint(1, 5) : rint(2, 10);
  const e = pick(EM);
  const vis = diff === 2 && a <= 4 && b <= 5 ? `${Array.from({ length: a }, () => e.repeat(b)).join(" | ")}\n${a} × ${b} = ?` : `${a} × ${b} = ?`;
  return numQ(`g-mul-${a}-${b}`, diff, { ar: "أكمل الضرب:", en: "Complete the multiplication:" }, vis, a * b, { ar: `اجمع العدد ${b} عدداً من المرات يساوي ${a}.`, en: `Add ${b} together ${a} times.` }, { ar: `${a} × ${b} = ${a * b}`, en: `${a} × ${b} = ${a * b}` });
}
function genDiv(): Q {
  const d = rint(2, 5), r = rint(1, 6), n = d * r;
  return numQ(`g-div-${n}-${d}`, 3, { ar: "أكمل القسمة:", en: "Complete the division:" }, `${n} ÷ ${d} = ?`, r, { ar: `فكّر: ما العدد الذي إذا ضربته في ${d} أعطاك ${n}؟`, en: `Think: what times ${d} gives ${n}?` }, { ar: `${n} ÷ ${d} = ${r} لأن ${r} × ${d} = ${n}`, en: `${n} ÷ ${d} = ${r} because ${r} × ${d} = ${n}` });
}
function genNumRec(): Q {
  const k = rint(0, 2);
  if (k === 0) {
    const n = rint(1, 10);
    const set = new Set<number>([n]);
    while (set.size < 4) set.add(rint(1, 10));
    return { id: `g-numw-${n}`, subject: "math", level: 1, diff: 1, type: "mcq", q: { ar: `أيّ رقم يمثل العدد (${AR_NUM[n]})؟`, en: `Which number is "${AR_NUM[n]}"?` }, options: [...set].map(String), answer: [...set].indexOf(n), hint: { ar: "عُدّ على أصابعك.", en: "Count on your fingers." }, explain: { ar: `${AR_NUM[n]} = ${n}`, en: `${AR_NUM[n]} = ${n}` } };
  }
  if (k === 1) {
    const s = new Set<number>();
    while (s.size < 4) s.add(rint(1, 30));
    const arr = [...s];
    const m = Math.max(...arr);
    return { id: `g-big-${arr.join("-")}`, subject: "math", level: 1, diff: 1, type: "mcq", q: { ar: "اختر العدد الأكبر:", en: "Choose the biggest number:" }, options: arr.map(String), answer: arr.indexOf(m), hint: { ar: "قارن بين الأعداد.", en: "Compare the numbers." }, explain: { ar: `العدد الأكبر هو ${m}.`, en: `The biggest number is ${m}.` } };
  }
  const n = rint(1, 15);
  return numQ(`g-next-${n}`, 1, { ar: `ما العدد الذي يأتي بعد ${n}؟`, en: `What number comes after ${n}?` }, `${n - 1 > 0 ? n - 1 + ", " : ""}${n}, ?`, n + 1, { ar: "أضف واحداً.", en: "Add one." }, { ar: `بعد ${n} يأتي ${n + 1}.`, en: `After ${n} comes ${n + 1}.` });
}

// ===================== LEVEL 2 : GRADE 9 (Palestinian curriculum inspired) =====================
const PATTERNS: [string, string, 1 | 2 | 3][] = [
  ["كَتَبَ", "فَعَلَ", 1], ["أَكْرَمَ", "أَفْعَلَ", 1], ["عَلَّمَ", "فَعَّلَ", 1], ["قَاتَلَ", "فَاعَلَ", 1],
  ["تَعَلَّمَ", "تَفَعَّلَ", 2], ["تَقَاتَلَ", "تَفَاعَلَ", 2], ["انْكَسَرَ", "انْفَعَلَ", 1], ["اجْتَمَعَ", "افْتَعَلَ", 1],
  ["اسْتَخْرَجَ", "اسْتَفْعَلَ", 1], ["احْمَرَّ", "افْعَلَّ", 2], ["دَحْرَجَ", "فَعْلَلَ", 2], ["تَدَحْرَجَ", "تَفَعْلَلَ", 3], ["اخْشَوْشَنَ", "افْعَوْعَلَ", 3],
];
const ALL_PAT = [...new Set(PATTERNS.map((p) => p[1]))];
function genPattern(): Q {
  const [v, p, d] = pick(PATTERNS);
  const wrongs = shuffle(ALL_PAT.filter((x) => x !== p)).slice(0, 3);
  return { id: `g-pat-${v}`, subject: "arabic", level: 2, diff: d, type: "mcq", q: { ar: `ما وزن الفعل (${v})؟`, en: `What is the morphological pattern (وزن) of the verb (${v})?` }, options: [p, ...wrongs], answer: 0, hint: { ar: "جرّد الفعل من الزيادة وقابل حروفه بـ (ف ع ل).", en: "Match the letters of the verb with (ف ع ل)." }, explain: { ar: `وزن الفعل ${v} هو ${p}.`, en: `The pattern of ${v} is ${p}.` } };
}
const MUJ: [string, string, string, 1 | 2 | 3][] = [
  ["اسْتَخْرَجَ", "خرج", "ثلاثي", 1], ["انْكَسَرَ", "كسر", "ثلاثي", 1], ["اجْتَمَعَ", "جمع", "ثلاثي", 1], ["قَاتَلَ", "قتل", "ثلاثي", 1],
  ["اسْتَغْفَرَ", "غفر", "ثلاثي", 1], ["انْتَصَرَ", "نصر", "ثلاثي", 1], ["اكْتَشَفَ", "كشف", "ثلاثي", 1], ["اسْتَعْمَلَ", "عمل", "ثلاثي", 2],
  ["ابْتَسَمَ", "بسم", "ثلاثي", 2], ["أَخْرَجَ", "خرج", "ثلاثي", 1], ["تَدَحْرَجَ", "دحرج", "رباعي", 3], ["تَعَلَّمَ", "علم", "ثلاثي", 1],
];
function genMuj(): Q {
  const [v, m, kind, d] = pick(MUJ);
  const wrongs = shuffle([...new Set(MUJ.map((x) => x[1]))].filter((x) => x !== m)).slice(0, 3);
  return { id: `g-muj-${v}`, subject: "arabic", level: 2, diff: d, type: "mcq", q: { ar: `ما الفعل المجرد من الفعل (${v})؟`, en: `What is the basic (مجرد) form of the verb (${v})?` }, options: [m, ...wrongs], answer: 0, hint: { ar: "احذف أحرف الزيادة (سألتمونيها) وأبقِ الأصول.", en: "Remove the extra letters and keep the root letters." }, explain: { ar: `المجرد من ${v} هو ${m} (فعل ${kind} مجرد).`, en: `The basic form of ${v} is ${m}.` } };
}
const ACTIVE: [string, string, string[], 1 | 2 | 3][] = [
  ["كَتَبَ", "كَاتِب", ["مَكْتُوب", "كِتَاب", "يَكْتُب"], 1], ["دَرَسَ", "دَارِس", ["مَدْرُوس", "دَرْس", "يَدْرُس"], 1], ["فَتَحَ", "فَاتِح", ["مَفْتُوح", "مِفْتَاح", "فَتْح"], 1],
  ["قَرَأَ", "قَارِئ", ["مَقْرُوء", "قِرَاءَة", "اقْرَأ"], 1], ["أَكْرَمَ", "مُكْرِم", ["مُكْرَم", "مَكْرُوم", "كَارِم"], 2], ["اسْتَخْرَجَ", "مُسْتَخْرِج", ["مُسْتَخْرَج", "مُخْرِج", "خَارِج"], 2],
  ["عَلَّمَ", "مُعَلِّم", ["مُعَلَّم", "عَالِم", "مَعْلُوم"], 2], ["انْطَلَقَ", "مُنْطَلِق", ["مُنْطَلَق", "طَالِق", "مَطْلُوق"], 2], ["تَعَلَّمَ", "مُتَعَلِّم", ["مُتَعَلَّم", "عَالِم", "مُعَلِّم"], 3],
];
const PASSIVE: [string, string, string[], 1 | 2 | 3][] = [
  ["كَتَبَ", "مَكْتُوب", ["كَاتِب", "مُكَتِّب", "كِتَاب"], 1], ["فَتَحَ", "مَفْتُوح", ["فَاتِح", "مِفْتَاح", "فُتُوح"], 1], ["نَصَرَ", "مَنْصُور", ["نَاصِر", "نَصْر", "مُنْتَصِر"], 1],
  ["عَلِمَ", "مَعْلُوم", ["عَالِم", "عِلْم", "مُعَلِّم"], 1], ["أَكْرَمَ", "مُكْرَم", ["مُكْرِم", "كَرِيم", "مَكْرُوم"], 2], ["اسْتَخْرَجَ", "مُسْتَخْرَج", ["مُسْتَخْرِج", "خَارِج", "مَخْرُوج"], 2],
  ["احْتَرَمَ", "مُحْتَرَم", ["مُحْتَرِم", "حَرَام", "مَحْرُوم"], 3], ["انْتَظَرَ", "مُنْتَظَر", ["مُنْتَظِر", "نَاظِر", "مَنْظُور"], 3],
];
ACTIVE.forEach(([v, c, w, d]) => mc("arabic", 2, d, { ar: `اختر اسم الفاعل الصحيح من الفعل (${v}):`, en: `Choose the correct active participle (اسم الفاعل) of (${v}):` }, c, w, { ar: "من الثلاثي: على وزن فاعل. من غير الثلاثي: مضارعه مع إبدال حرف المضارعة ميماً مضمومة وكسر ما قبل الآخر.", en: "Triliteral: pattern فاعل. Others: present tense with a damma-meem and kasra before the last letter." }, { ar: `اسم الفاعل من ${v} هو ${c}.`, en: `The active participle of ${v} is ${c}.` }));
PASSIVE.forEach(([v, c, w, d]) => mc("arabic", 2, d, { ar: `اختر اسم المفعول الصحيح من الفعل (${v}):`, en: `Choose the correct passive participle (اسم المفعول) of (${v}):` }, c, w, { ar: "من الثلاثي: على وزن مفعول. من غير الثلاثي: ميم مضمومة وفتح ما قبل الآخر.", en: "Triliteral: pattern مفعول. Others: damma-meem and fatha before the last letter." }, { ar: `اسم المفعول من ${v} هو ${c}.`, en: `The passive participle of ${v} is ${c}.` }));

const ITNAB = ["ذكر الخاص بعد العام", "ذكر العام بعد الخاص", "الإيضاح بعد الإبهام", "التكرار", "الاعتراض", "التذييل"];
const ITNAB_SENT: [string, number, string, 2 | 3][] = [
  ["﴿حَافِظُوا عَلَى الصَّلَوَاتِ وَالصَّلَاةِ الْوُسْطَى﴾", 0, "ذُكرت الصلاة الوسطى (خاص) بعد الصلوات (عام) للتنبيه على فضلها.", 2],
  ["﴿رَبِّ اغْفِرْ لِي وَلِوَالِدَيَّ وَلِلْمُؤْمِنِينَ وَالْمُؤْمِنَاتِ﴾", 1, "ذُكر المؤمنون والمؤمنات (عام) بعد النفس والوالدين (خاص) لشمول الدعاء.", 2],
  ["﴿وَقَضَيْنَا إِلَيْهِ ذَلِكَ الْأَمْرَ أَنَّ دَابِرَ هَؤُلَاءِ مَقْطُوعٌ مُصْبِحِينَ﴾", 2, "(ذلك الأمر) مبهم ثم فسّره بقوله (أن دابر هؤلاء مقطوع).", 3],
  ["﴿كَلَّا سَوْفَ تَعْلَمُونَ ثُمَّ كَلَّا سَوْفَ تَعْلَمُونَ﴾", 3, "كُررت الجملة لتأكيد التحذير والتهديد.", 2],
  ["﴿فَلَا أُقْسِمُ بِمَوَاقِعِ النُّجُومِ وَإِنَّهُ لَقَسَمٌ لَوْ تَعْلَمُونَ عَظِيمٌ﴾", 4, "جملة (لو تعلمون) جاءت اعتراضاً بين الموصوف (قَسَم) وصفته (عظيم).", 3],
  ["﴿وَقُلْ جَاءَ الْحَقُّ وَزَهَقَ الْبَاطِلُ إِنَّ الْبَاطِلَ كَانَ زَهُوقًا﴾", 5, "الجملة الأخيرة تذييل يؤكد معنى ما قبلها وهو حكمة عامة.", 3],
  ["﴿تَنَزَّلُ الْمَلَائِكَةُ وَالرُّوحُ فِيهَا﴾", 0, "الروح (جبريل عليه السلام) خاص ذُكر بعد الملائكة (عام) لشرفه.", 2],
];
function genItnab(): Q {
  const [s, t, e, d] = pick(ITNAB_SENT);
  const wrongs = shuffle(ITNAB.filter((_, i) => i !== t)).slice(0, 3);
  return { id: `g-itn-${t}-${s.length}`, subject: "arabic", level: 2, diff: d, type: "mcq", q: { ar: "ما نوع الإطناب في الجملة الآتية؟", en: "What type of elaboration (الإطناب) is used in this sentence?" }, visual: s, options: [ITNAB[t], ...wrongs], answer: 0, hint: { ar: "ابحث عن الكلمة أو الجملة الزائدة وفكّر في غرضها.", en: "Look for the extra word or sentence and think of its purpose." }, explain: { ar: `${ITNAB[t]}: ${e}`, en: `${ITNAB[t]}: ${e}` } };
}

// grammar (static)
const G9 = (q: string, c: string, w: string[], h: string, e: string, d: 1 | 2 | 3 = 1) => mc("arabic", 2, d, q, c, w, h, e);
G9("أكمل بالصيغة الصحيحة: جاء ___ (جمع مذكر سالم) إلى المدرسة.", "المعلمون", ["المعلمين", "المعلمات", "المعلمُ"], "الفاعل مرفوع، وعلامة رفع جمع المذكر السالم الواو.", "الفاعل مرفوع وعلامة رفعه الواو لأنه جمع مذكر سالم: المعلمون.");
G9("أكمل بالصيغة الصحيحة: رأيتُ ___ في الحديقة (جمع مذكر سالم).", "المعلمين", ["المعلمون", "المعلمان", "المعلمُ"], "المفعول به منصوب، وعلامة نصب جمع المذكر السالم الياء.", "المفعول به منصوب وعلامة نصبه الياء: المعلمين.");
G9("أكمل: إنَّ ___ مجتهدٌ.", "الطالبَ", ["الطالبُ", "الطالبِ", "الطالبان"], "(إنّ) تنصب المبتدأ وترفع الخبر.", "اسم إنّ منصوب: إنَّ الطالبَ مجتهدٌ.");
G9("أكمل: كان الجوُّ ___.", "جميلاً", ["جميلٌ", "جميلِ", "جميلون"], "خبر كان منصوب.", "خبر كان منصوب وعلامة نصبه الفتحة: جميلاً.");
G9("ما صيغة الفعل المبني للمجهول من الفعل (كَتَبَ)؟", "كُتِبَ", ["كَتَبَ", "يَكْتُبُ", "اكْتُبْ"], "نضم أول الفعل الماضي ونكسر ما قبل آخره.", "الماضي المبني للمجهول: كُتِبَ.", 2);
G9("أيّ الجمل الآتية سليمة لغوياً؟", "حضرَ الطالباتُ إلى الصف", ["حضروا الطالباتُ إلى الصف", "حضرَ الطالباتُ إلى الصفِّ ٍ", "الطالباتُ حضرنَ إلى الصفَ"], "الفعل مع الفاعل الظاهر يبقى مفرداً.", "إذا تقدم الفعل على الفاعل الظاهر بقي مفرداً: حضرَ الطالباتُ.", 3);
G9("ما جمع المؤنث السالم لكلمة (معلمة)؟", "معلمات", ["معلمون", "معالم", "معلمين"], "نزيد ألفاً وتاءً.", "جمع المؤنث السالم يكون بزيادة ألف وتاء: معلمات.");

// science
const SC = (q: LS, c: string, w: string[], h: LS, e: LS, d: 1 | 2 | 3 = 1) => mc("science", 2, d, q, c, w, h, e);
const E = (ar: string, en: string): LS => ({ ar, en });
SC(E("ما صيغة المقاومة الكهربائية حسب قانون أوم؟", "Which formula gives electrical resistance (Ohm's law)?"), "R = V ÷ I", ["R = V × I", "R = I ÷ V", "R = V + I"], E("المقاومة = فرق الجهد ÷ شدة التيار.", "Resistance = potential difference ÷ current."), E("R = V / I : المقاومة تساوي فرق الجهد مقسوماً على شدة التيار.", "R = V / I : resistance equals voltage divided by current."));
SC(E("ما صيغة شدة التيار الكهربائي حسب قانون أوم؟", "Which formula gives the electric current intensity?"), "I = V ÷ R", ["I = V × R", "I = R ÷ V", "I = V + R"], E("التيار = الجهد ÷ المقاومة.", "Current = voltage ÷ resistance."), E("I = V / R : شدة التيار تساوي فرق الجهد مقسوماً على المقاومة.", "I = V / R : current equals voltage divided by resistance."));
SC(E("ما صيغة فرق الجهد الكهربائي؟", "Which formula gives the potential difference?"), "V = I × R", ["V = I ÷ R", "V = R ÷ I", "V = I + R"], E("الجهد = التيار × المقاومة.", "Voltage = current × resistance."), E("V = I × R : فرق الجهد يساوي شدة التيار مضروباً في المقاومة.", "V = I × R : voltage equals current times resistance."));
SC(E("عند ثبوت المقاومة، ماذا يحدث لشدة التيار إذا زاد فرق الجهد؟", "With constant resistance, what happens to the current if the voltage increases?"), "تزداد (علاقة طردية) / Increases", ["تقل (علاقة عكسية) / Decreases", "تبقى ثابتة / Stays the same", "تصبح صفراً / Becomes zero"], E("استخدم I = V ÷ R.", "Use I = V ÷ R."), E("التيار يتناسب طردياً مع فرق الجهد عند ثبوت المقاومة.", "Current is directly proportional to voltage when resistance is constant."));
SC(E("عند ثبوت فرق الجهد، ماذا يحدث لشدة التيار إذا زادت المقاومة؟", "With constant voltage, what happens to the current if resistance increases?"), "تقل (علاقة عكسية) / Decreases", ["تزداد (علاقة طردية) / Increases", "تبقى ثابتة / Stays the same", "تتضاعف دائماً / Always doubles"], E("المقاومة في المقام: I = V ÷ R.", "R is in the denominator: I = V ÷ R."), E("التيار يتناسب عكسياً مع المقاومة.", "Current is inversely proportional to resistance."), 2);
SC(E("ما وحدة قياس المقاومة الكهربائية؟", "What is the unit of electrical resistance?"), "الأوم (Ω) / Ohm", ["الأمبير (A) / Ampere", "الفولت (V) / Volt", "الواط (W) / Watt"], E("سُمّيت باسم العالم جورج أوم.", "Named after Georg Ohm."), E("وحدة المقاومة هي الأوم ويرمز لها بالرمز Ω.", "The unit of resistance is the ohm (Ω)."));
SC(E("ما الجهاز المستخدم لقياس شدة التيار الكهربائي؟", "Which instrument measures electric current?"), "الأميتر / Ammeter", ["الفولتميتر / Voltmeter", "الترمومتر / Thermometer", "البارومتر / Barometer"], E("اسمه مرتبط بوحدة الأمبير.", "Its name is linked with the ampere."), E("الأميتر يقيس شدة التيار بوحدة الأمبير.", "The ammeter measures current in amperes."));
SC(E("ما الجهاز المستخدم لقياس فرق الجهد؟", "Which instrument measures potential difference?"), "الفولتميتر / Voltmeter", ["الأميتر / Ammeter", "الترمومتر / Thermometer", "المخبار المدرج / Measuring cylinder"], E("اسمه مرتبط بوحدة الفولت.", "Its name is linked with the volt."), E("الفولتميتر يقيس فرق الجهد بوحدة الفولت.", "The voltmeter measures voltage in volts."));
SC(E("ما وحدة قياس شدة التيار الكهربائي؟", "What is the unit of electric current?"), "الأمبير (A) / Ampere", ["الفولت (V) / Volt", "الأوم (Ω) / Ohm", "الجول (J) / Joule"], E("يرمز لها بالحرف A.", "Its symbol is A."), E("شدة التيار تُقاس بالأمبير.", "Current is measured in amperes."));
SC(E("ما وحدة قياس فرق الجهد الكهربائي؟", "What is the unit of potential difference?"), "الفولت (V) / Volt", ["الأمبير (A) / Ampere", "الأوم (Ω) / Ohm", "النيوتن (N) / Newton"], E("يرمز لها بالحرف V.", "Its symbol is V."), E("فرق الجهد يُقاس بالفولت.", "Potential difference is measured in volts."));
SC(E("كيف يوصل الأميتر في الدائرة الكهربائية؟", "How is an ammeter connected in a circuit?"), "على التوالي / In series", ["على التوازي / In parallel", "عمودياً / Perpendicular", "لا يهم / It does not matter"], E("يمر التيار كله من خلاله.", "All the current passes through it."), E("يوصل الأميتر على التوالي مع الجهاز المراد قياس تياره.", "The ammeter is connected in series."));
SC(E("كيف يوصل الفولتميتر في الدائرة الكهربائية؟", "How is a voltmeter connected in a circuit?"), "على التوازي / In parallel", ["على التوالي / In series", "قبل البطارية فقط / Only before the battery", "لا يوصل أبداً / Never connected"], E("يوصل بين طرفي الجهاز.", "It is connected across the component."), E("يوصل الفولتميتر على التوازي مع الجهاز المراد قياس فرق الجهد بين طرفيه.", "The voltmeter is connected in parallel."), 2);
SC(E("ماذا يحدث لمقاومة سلك إذا زاد طوله (مع بقاء بقية العوامل ثابتة)؟", "What happens to the resistance of a wire if its length increases?"), "تزداد / Increases", ["تقل / Decreases", "لا تتغير / No change", "تصبح صفراً / Becomes zero"], E("السلك الأطول يعيق التيار أكثر.", "A longer wire blocks the current more."), E("المقاومة تتناسب طردياً مع طول السلك.", "Resistance is proportional to wire length."), 2);
SC(E("أي المواد الآتية موصلة جيدة للكهرباء؟", "Which material is a good conductor of electricity?"), "النحاس / Copper", ["الخشب / Wood", "المطاط / Rubber", "البلاستيك / Plastic"], E("تُصنع منه الأسلاك الكهربائية.", "Electric wires are made of it."), E("النحاس فلز موصل جيد للكهرباء.", "Copper is a metal and a good conductor."));
SC(E("في دائرة التوالي، أيّ العبارات الآتية صحيحة؟", "In a series circuit, which statement is correct?"), "شدة التيار واحدة في كل أجزاء الدائرة / Same current everywhere", ["فرق الجهد واحد على كل مقاومة دائماً / Same voltage on every resistor", "التيار يتجزأ إلى فروع / Current splits into branches", "المقاومة الكلية أصغر من أصغر مقاومة / Total R is smaller than the smallest R"], E("لا توجد فروع في دائرة التوالي.", "A series circuit has no branches."), E("لأن مساراً واحداً فقط للتيار، فشدة التيار نفسها في كل الأجزاء.", "There is only one path, so the current is the same."), 3);
SC(E("في دائرة التوازي، أيّ العبارات الآتية صحيحة؟", "In a parallel circuit, which statement is correct?"), "فرق الجهد متساوٍ بين طرفي كل فرع / Equal voltage across each branch", ["شدة التيار متساوية في كل فرع دائماً / Equal current in each branch", "المقاومة الكلية أكبر من أكبر مقاومة / Total R is larger than the largest R", "إذا احترق فرع توقفت كل الفروع / If one branch fails all stop"], E("كل فرع موصول بطرفي المصدر نفسيهما.", "Each branch is connected across the same source."), E("فروع التوازي موصولة بين النقطتين نفسيهما فجهدها متساوٍ.", "Parallel branches share the same two points, so the voltage is equal."), 3);
SC(E("ما الرمز المستخدم للمقاومة الكهربائية؟", "Which symbol is used for resistance?"), "R", ["I", "V", "Q"], E("أول حرف من كلمة Resistance.", "First letter of Resistance."), E("يرمز للمقاومة بالرمز R.", "Resistance is represented by R."));
SC(E("ما الرمز المستخدم لشدة التيار الكهربائي؟", "Which symbol is used for electric current?"), "I", ["R", "V", "P"], E("من كلمة Intensity.", "From Intensity."), E("يرمز لشدة التيار بالرمز I.", "Current is represented by I."));
SC(E("ما الرمز المستخدم لفرق الجهد؟", "Which symbol is used for potential difference?"), "V", ["R", "I", "A"], E("من كلمة Voltage.", "From Voltage."), E("يرمز لفرق الجهد بالرمز V.", "Potential difference is represented by V."));
SC(E("ينص قانون أوم على أن:", "Ohm's law states that:"), "فرق الجهد يتناسب طردياً مع شدة التيار عند ثبوت درجة الحرارة / V is proportional to I at constant temperature", ["شدة التيار تتناسب عكسياً مع فرق الجهد / I is inversely proportional to V", "المقاومة تتناسب طردياً مع التيار / R is proportional to I", "الجهد يساوي المقاومة دائماً / V always equals R"], E("V ∝ I عند ثبوت R.", "V ∝ I at constant R."), E("V / I = R مقدار ثابت للموصل عند ثبوت درجة الحرارة.", "V / I = R is constant for a conductor at constant temperature."), 2);
SC(E("ما صيغة القدرة الكهربائية؟", "Which formula gives electric power?"), "P = V × I", ["P = V ÷ I", "P = I ÷ V", "P = V + I"], E("وحدتها الواط.", "Its unit is the watt."), E("القدرة = فرق الجهد × شدة التيار وتقاس بالواط.", "Power = voltage × current, in watts."), 3);

function genOhm(): Q {
  const R = pick([2, 3, 4, 5, 6, 10]), I = rint(1, 5), V = R * I;
  const k = rint(0, 2);
  let q: LS, vis: string, ans: number, unit: string, exp: string;
  if (k === 0) { q = E("احسب شدة التيار (I) باستخدام قانون أوم:", "Calculate the current (I) with Ohm's law:"); vis = `V = ${V} V ,  R = ${R} Ω ,  I = ?`; ans = I; unit = "A"; exp = `I = V ÷ R = ${V} ÷ ${R} = ${I} A`; }
  else if (k === 1) { q = E("احسب فرق الجهد (V) باستخدام قانون أوم:", "Calculate the potential difference (V):"); vis = `I = ${I} A ,  R = ${R} Ω ,  V = ?`; ans = V; unit = "V"; exp = `V = I × R = ${I} × ${R} = ${V} V`; }
  else { q = E("احسب المقاومة (R) باستخدام قانون أوم:", "Calculate the resistance (R):"); vis = `V = ${V} V ,  I = ${I} A ,  R = ?`; ans = R; unit = "Ω"; exp = `R = V ÷ I = ${V} ÷ ${I} = ${R} Ω`; }
  const set = new Set<number>([ans]);
  const cands = [V, I, R, ans * 2, ans + 2, ans + 1, Math.max(1, ans - 1), ans + 4];
  for (const c of cands) if (set.size < 4 && c > 0) set.add(c);
  let z = 7;
  while (set.size < 4) set.add(ans + z++);
  const arr = shuffle([...set]);
  return { id: `g-ohm-${k}-${V}-${R}-${I}`, subject: "science", level: 2, diff: 3, type: "mcq", q, visual: vis, options: arr.map((x) => `${x} ${unit}`), answer: arr.indexOf(ans), hint: E("اختر القانون المناسب: V = I × R", "Pick the right form of V = I × R"), explain: E(exp, exp) };
}

interface Gen { level: 1 | 2; subject: Subject; diffs: number[]; fn: () => Q; w: number }
const GENS: Gen[] = [
  { level: 1, subject: "math", diffs: [1, 2, 3], fn: genAdd, w: 5 },
  { level: 1, subject: "math", diffs: [1, 2, 3], fn: genSub, w: 5 },
  { level: 1, subject: "math", diffs: [2, 3], fn: genMul, w: 3 },
  { level: 1, subject: "math", diffs: [3], fn: genDiv, w: 2 },
  { level: 1, subject: "math", diffs: [1], fn: genNumRec, w: 3 },
  { level: 1, subject: "arabic", diffs: [1], fn: genOpp, w: 3 },
  { level: 1, subject: "arabic", diffs: [1, 2], fn: genMatchOpp, w: 2 },
  { level: 1, subject: "arabic", diffs: [1], fn: genMatchMean, w: 2 },
  { level: 1, subject: "arabic", diffs: [1], fn: genVocab, w: 3 },
  { level: 1, subject: "arabic", diffs: [2], fn: genLetter, w: 4 },
  { level: 2, subject: "arabic", diffs: [1, 2, 3], fn: genPattern, w: 5 },
  { level: 2, subject: "arabic", diffs: [1, 2, 3], fn: genMuj, w: 4 },
  { level: 2, subject: "arabic", diffs: [2, 3], fn: genItnab, w: 3 },
  { level: 2, subject: "science", diffs: [3], fn: genOhm, w: 4 },
];

export interface PickOpts { level: 1 | 2; subject: Subject | "all"; maxDiff: number; target: number; recent: string[] }
export function nextQuestion(o: PickOpts): Q {
  const wants = (s: Subject) => (o.subject === "all" ? LEVEL_SUBJECTS[o.level].includes(s) : s === o.subject);
  const dw = (d: number) => (d === o.target ? 4 : d < o.target ? 1.5 : 0.7);
  for (let attempt = 0; attempt < 8; attempt++) {
    const entries: { w: number; make: () => Q; id?: string }[] = [];
    for (const q of STATIC_POOL()) if (q.level === o.level && wants(q.subject) && q.diff <= o.maxDiff && !o.recent.includes(q.id)) entries.push({ w: dw(q.diff), make: () => q, id: q.id });
    for (const g of GENS) if (g.level === o.level && wants(g.subject)) {
      const ds = g.diffs.filter((d) => d <= o.maxDiff);
      if (ds.length) entries.push({ w: g.w * 1.6 * Math.max(...ds.map(dw)), make: g.fn });
    }
    if (!entries.length) break;
    let r = Math.random() * entries.reduce((s, e) => s + e.w, 0);
    let ch = entries[0];
    for (const e of entries) { r -= e.w; if (r <= 0) { ch = e; break; } }
    const q = ch.make();
    if (q.diff <= o.maxDiff && !o.recent.includes(q.id)) return finalize(q);
  }
  // fallback: relax recent
  const pool = STATIC_POOL().filter((q) => q.level === o.level && wants(q.subject) && q.diff <= o.maxDiff);
  return finalize(pool.length ? pick(pool) : genAdd());
}
function finalize(q: Q): Q {
  if (q.type !== "mcq" || !q.options || q.answer === undefined) return q;
  const correct = q.options[q.answer];
  const opts = shuffle(q.options);
  return { ...q, options: opts, answer: opts.indexOf(correct) };
}

function STATIC_POOL(): Q[] {
  return REGISTRY;
}
