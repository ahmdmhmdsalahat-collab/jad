"use client";
import { useCallback, useEffect, useState } from "react";
import { Btn, Modal, useC } from "./ui";
import { accuracy, duelFinished, pickQuestion, recordAnswer, subjectsFor, type Reward } from "@/game/engine";
import { Q, SUBJECTS, Subject, shuffle } from "@/game/questions";
import { RES_EMOJI, SITES } from "@/game/data";

type Phase = "ask" | "right" | "wrong";

export function QuizModal({ mode, siteId, onClose }: { mode: "academy" | "duel"; siteId?: number; onClose: () => void }) {
  const { g, t, ls, refresh, sfx, toast, lang } = useC();
  const [subject, setSubject] = useState<Subject | "all">("all");
  const [q, setQ] = useState<Q | null>(null);
  const [phase, setPhase] = useState<Phase>("ask");
  const [wrongSet, setWrongSet] = useState<number[]>([]);
  const [hint, setHint] = useState(false);
  const [retry, setRetry] = useState(false);
  const [val, setVal] = useState("");
  const [reward, setReward] = useState<Reward | null>(null);
  const [duel, setDuel] = useState({ n: 0, wins: 0, done: false });
  const [selL, setSelL] = useState<number | null>(null);
  const [matched, setMatched] = useState<number[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [rightOrder, setRightOrder] = useState<number[]>([]);
  const [shake, setShake] = useState<number | null>(null);

  const load = useCallback((sub: Subject | "all") => {
    if (!g) return;
    const nq = pickQuestion(g, sub);
    setQ(nq); setPhase("ask"); setWrongSet([]); setHint(false); setRetry(false); setVal(""); setReward(null);
    setSelL(null); setMatched([]); setMistakes(0);
    setRightOrder(nq.pairs ? shuffle(nq.pairs.map((_, i) => i)) : []);
  }, [g]);

  useEffect(() => { load("all"); }, [load]);

  if (!g) return null;
  const isDuel = mode === "duel";
  const subs = subjectsFor(g);

  const right = () => {
    if (!q) return;
    const mult = (retry ? 0.5 : 1) * (hint ? 0.75 : 1) * (isDuel ? 0.5 : 1);
    const rw = recordAnswer(g, q, true, mult);
    setReward(rw); setPhase("right"); sfx("correct");
    if (isDuel) setDuel((d) => ({ ...d, wins: d.wins + 1 }));
    refresh();
  };
  const wrong = () => {
    if (!q) return;
    if (!retry) recordAnswer(g, q, false);
    setRetry(true); setPhase("wrong"); sfx("wrong");
    refresh();
  };
  const pickOpt = (i: number) => {
    if (!q || phase !== "ask" || q.answer === undefined) return;
    if (i === q.answer) right();
    else { setWrongSet((w) => [...w, i]); wrong(); }
  };
  const submitNum = () => {
    if (!q || phase !== "ask" || val.trim() === "") return;
    if (Number(val.replace(",", ".")) === q.num) right(); else wrong();
  };
  const clickLeft = (i: number) => { if (phase === "ask" && !matched.includes(i)) { sfx("click"); setSelL(i); } };
  const clickRight = (j: number) => {
    if (phase !== "ask" || selL === null || !q?.pairs || matched.includes(j)) return;
    if (j === selL) {
      const m = [...matched, j];
      setMatched(m); setSelL(null); sfx("collect");
      if (m.length === q.pairs.length) { if (mistakes <= 1) right(); else wrong(); }
    } else { setMistakes((x) => x + 1); setShake(j); setTimeout(() => setShake(null), 400); sfx("error"); }
  };
  const again = () => {
    setPhase("ask"); setVal(""); setSelL(null); setMatched([]); setMistakes(0);
    if (q?.pairs) setRightOrder(shuffle(q.pairs.map((_, i) => i)));
  };
  const next = () => {
    if (isDuel) {
      const n = duel.n + 1;
      if (n >= 3) {
        const win = duel.wins >= 2;
        if (siteId !== undefined) duelFinished(g, siteId, win);
        setDuel({ ...duel, n, done: true });
        sfx(win ? "levelup" : "wrong");
        refresh();
        return;
      }
      setDuel({ ...duel, n });
    }
    load(subject);
  };

  if (isDuel && duel.done) {
    const win = duel.wins >= 2;
    return (
      <Modal title={`⚔️ ${t("منافسة المعرفة", "Knowledge Contest")}`} onClose={onClose}>
        <div className="py-6 text-center">
          <div className="text-6xl">{win ? "🏆" : "📚"}</div>
          <p className="mt-3 text-xl font-extrabold">{win ? t("فزت بالمنافسة!", "You won the contest!") : t("لم تفز هذه المرة", "Not this time")}</p>
          <p className="mt-1 text-sm opacity-80">{duel.wins} / 3 {t("إجابات صحيحة", "correct answers")}</p>
          {win && siteId !== undefined && <p className="mt-2 text-emerald-300">{SITES[siteId].emoji} {t("سيطرت على", "You took")} {ls(SITES[siteId].name)}</p>}
          <div className="mt-5"><Btn onClick={onClose}>{t("متابعة", "Continue")}</Btn></div>
        </div>
      </Modal>
    );
  }

  const stars = q ? "⭐".repeat(q.diff) : "";
  const lastWrongFinal = phase === "wrong" && isDuel;

  return (
    <Modal wide title={isDuel ? `⚔️ ${t("منافسة المعرفة", "Knowledge Contest")} — ${duel.n + 1}/3` : `🎓 ${t("الأكاديمية الملكية", "Royal Academy")}`} onClose={() => { if (isDuel && duel.n > 0 && !duel.done) duelFinished(g, siteId ?? 0, false); onClose(); }}>
      {!isDuel && (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Btn small variant={subject === "all" ? "gold" : "ghost"} onClick={() => { setSubject("all"); load("all"); }}>🎲 {t("الكل", "All")}</Btn>
          {subs.map((s) => (
            <Btn key={s} small variant={subject === s ? "gold" : "ghost"} onClick={() => { setSubject(s); load(s); }}>{SUBJECTS[s].emoji} {SUBJECTS[s][lang]}</Btn>
          ))}
          <div className="ms-auto flex flex-wrap gap-3 text-xs">
            <span>🔥 {g.stats.streak}</span><span>✅ {g.stats.correct}</span><span>🎯 {accuracy(g)}%</span><span>🎟️ {g.stats.vouchers}</span>
          </div>
        </div>
      )}
      {isDuel && <p className="mb-3 rounded-lg bg-white/10 p-2 text-sm">{t("أجب عن 3 أسئلة وفز بـ 2 منها على الأقل للسيطرة على المنطقة!", "Answer 3 questions and win at least 2 to take the territory!")}</p>}
      {q && (
        <div className="rounded-xl bg-black/25 p-4">
          <div className="mb-2 flex items-center justify-between text-xs opacity-80">
            <span>{SUBJECTS[q.subject].emoji} {SUBJECTS[q.subject][lang]}</span><span>{stars}</span>
          </div>
          <p dir="auto" className="text-lg font-bold leading-relaxed sm:text-xl">{ls(q.q)}</p>
          {q.visual && <div dir="auto" className="my-3 whitespace-pre-line rounded-xl bg-white/10 p-3 text-center text-3xl font-extrabold leading-snug sm:text-4xl">{q.visual}</div>}

          {q.type === "mcq" && q.options && (
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {q.options.map((o, i) => {
                const isWrong = wrongSet.includes(i), isRight = phase === "right" && i === q.answer, reveal = lastWrongFinal && i === q.answer;
                return (
                  <button key={i} dir="auto" disabled={phase !== "ask" || isWrong} onClick={() => pickOpt(i)}
                    className={`rounded-xl border-2 px-3 py-3 text-center text-lg font-bold transition ${isRight || reveal ? "border-emerald-300 bg-emerald-500/40" : isWrong ? "border-rose-400/50 bg-rose-500/20 line-through opacity-60" : "border-white/20 bg-white/10 hover:border-amber-300 hover:bg-amber-300/20"}`}>
                    {o}
                  </button>
                );
              })}
            </div>
          )}

          {q.type === "input" && (
            <div className="mt-3 flex gap-2">
              <input dir="ltr" inputMode="numeric" value={val} disabled={phase !== "ask"} onChange={(e) => setVal(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submitNum()}
                placeholder="?" className="w-32 rounded-xl border-2 border-white/20 bg-white/10 px-3 py-2 text-center text-2xl font-extrabold outline-none focus:border-amber-300" />
              <Btn onClick={submitNum} disabled={phase !== "ask" || val === ""}>{t("تحقق", "Check")}</Btn>
            </div>
          )}

          {q.type === "match" && q.pairs && (
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div className="space-y-2">
                {q.pairs.map((p, i) => (
                  <button key={i} disabled={matched.includes(i) || phase !== "ask"} onClick={() => clickLeft(i)} dir="auto"
                    className={`w-full rounded-xl border-2 px-3 py-3 text-lg font-bold transition ${matched.includes(i) ? "border-emerald-300 bg-emerald-500/30" : selL === i ? "border-amber-300 bg-amber-300/30" : "border-white/20 bg-white/10 hover:bg-white/20"}`}>{p[0]}</button>
                ))}
              </div>
              <div className="space-y-2">
                {rightOrder.map((j) => (
                  <button key={j} disabled={matched.includes(j) || phase !== "ask"} onClick={() => clickRight(j)} dir="auto"
                    className={`w-full rounded-xl border-2 px-3 py-3 text-lg font-bold transition ${matched.includes(j) ? "border-emerald-300 bg-emerald-500/30" : shake === j ? "shake border-rose-400 bg-rose-500/30" : "border-white/20 bg-white/10 hover:bg-white/20"}`}>{q.pairs![j][1]}</button>
                ))}
              </div>
            </div>
          )}

          {hint && phase === "ask" && <p className="mt-3 rounded-lg bg-sky-500/20 p-2 text-sm text-sky-100">💡 {ls(q.hint)}</p>}

          {phase !== "ask" && (
            <div className={`pop-in mt-4 rounded-xl border-2 p-3 ${phase === "right" ? "border-emerald-300/60 bg-emerald-500/15" : "border-amber-300/50 bg-amber-500/10"}`}>
              <p className="text-lg font-extrabold">{phase === "right" ? `🎉 ${t("إجابة صحيحة! أحسنت!", "Correct! Well done!")}` : `💪 ${t("ليست صحيحة، لا بأس!", "Not quite — that's okay!")}`}</p>
              <p dir="auto" className="mt-1 text-sm opacity-90">📖 {ls(q.explain)}</p>
              {reward && (
                <div className="mt-2 flex flex-wrap gap-2 text-sm font-bold">
                  <span className="rounded-full bg-amber-400/25 px-2 py-0.5">🪙 +{reward.gold}</span>
                  <span className="rounded-full bg-sky-400/25 px-2 py-0.5">🔬 +{reward.rp}</span>
                  <span className="rounded-full bg-violet-400/25 px-2 py-0.5">⭐ +{reward.xp} XP</span>
                  {reward.res && <span className="rounded-full bg-emerald-400/25 px-2 py-0.5">{RES_EMOJI[reward.res]} +{reward.resAmt}</span>}
                </div>
              )}
              {reward?.notes.map((n, i) => <p key={i} className="mt-1 text-sm text-amber-200">{ls(n)}</p>)}
            </div>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            {phase === "ask" && !hint && <Btn variant="blue" onClick={() => setHint(true)}>💡 {t("تلميح", "Hint")}</Btn>}
            {phase === "wrong" && !isDuel && <Btn variant="green" onClick={again}>🔁 {t("حاول مجدداً", "Try again")}</Btn>}
            {phase !== "ask" && <Btn onClick={next}>{isDuel && duel.n >= 2 ? t("النتيجة", "Result") : t("السؤال التالي ◀", "Next question ▶")}</Btn>}
            {!isDuel && phase === "ask" && <Btn variant="ghost" onClick={() => { toast(t("تم تخطي السؤال", "Question skipped"), "info"); load(subject); }}>⏭️ {t("تخطي", "Skip")}</Btn>}
          </div>
        </div>
      )}
    </Modal>
  );
}
