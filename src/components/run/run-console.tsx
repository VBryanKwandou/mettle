"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  AlertTriangle,
  ChevronRight,
  Clock,
  ExternalLink,
  Loader2,
  Play,
  Check,
  X,
  Swords,
} from "lucide-react";
import { TRACKS, RUNGS } from "@/lib/curriculum";
import { useWallet } from "@/lib/use-wallet";
import { WalletButton } from "@/components/wallet-button";
import { cn, formatDuration } from "@/lib/utils";
import { TraceRecorder } from "./trace-recorder";
import { ResultSheet, type RunResult } from "./result-sheet";
import { runTestsInBrowser, type ClientRun } from "@/lib/run-tests-client";

type Written = { id: string; prompt: string; options: string[] };
type Build = {
  id: string;
  brief: string;
  entry: string;
  starter: string;
  constraints: string[];
  tests: Array<{ name: string; args: unknown[]; expected: unknown }>;
};
type Paper = {
  seed: string;
  startedAt: number;
  rung: string;
  minutes: number;
  written: Written[];
  build: Build;
  sealed: string;
};

type Stage = "setup" | "written" | "build" | "defence" | "grading" | "result";

const STAGE_LABEL: Record<Stage, string> = {
  setup: "Commission",
  written: "Written",
  build: "Build",
  defence: "Defence",
  grading: "Grading",
  result: "Result",
};

export function RunConsole() {
  const wallet = useWallet();
  const [track, setTrack] = useState(TRACKS[0].slug);
  const [rung, setRung] = useState<string>("Working");

  const [stage, setStage] = useState<Stage>("setup");
  const [paper, setPaper] = useState<Paper | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [code, setCode] = useState("");
  const [exchanges, setExchanges] = useState<Array<{ q: string; a: string }>>([]);
  const [pendingQ, setPendingQ] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const [result, setResult] = useState<RunResult | null>(null);
  const [localRun, setLocalRun] = useState<ClientRun | null>(null);
  const [running, setRunning] = useState(false);
  const [defenceDown, setDefenceDown] = useState<string | null>(null);

  const recorder = useRef(new TraceRecorder());
  // Mirrored into state so the editor's live counter re-renders; reading the
  // ref during render would show whatever the previous pass happened to leave.
  const [eventCount, setEventCount] = useState(0);

  const mark = useCallback((kind: string, meta: Record<string, unknown> = {}) => {
    recorder.current.push(kind, meta);
    setEventCount(recorder.current.count());
  }, []);
  const [remaining, setRemaining] = useState(0);

  const selected = useMemo(() => TRACKS.find((t) => t.slug === track)!, [track]);

  /* ---------------- clock ---------------- */
  useEffect(() => {
    if (!paper || stage === "result" || stage === "grading" || stage === "setup") return;
    const total = paper.minutes * 60;
    const id = setInterval(() => {
      const spent = Math.floor((Date.now() - paper.startedAt) / 1000);
      setRemaining(Math.max(0, total - spent));
    }, 500);
    return () => clearInterval(id);
  }, [paper, stage]);

  /* Focus loss is recorded, never blocked. Blocking is theatre; recording is evidence. */
  useEffect(() => {
    if (stage === "setup" || stage === "result") return;
    const onBlur = () => mark("focus_lost", {});
    const onFocus = () => mark("focus_regained", {});
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    return () => {
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
    };
  }, [stage, mark]);

  /* ---------------- actions ---------------- */

  const commission = useCallback(async () => {
    setLoading(true);
    setError(null);
    recorder.current.reset();
    setEventCount(0);
    try {
      const res = await fetch("/api/run/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ track, rung, wallet: wallet.address }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "The paper could not be written.");
      setPaper(data);
      mark("run_started", { track, rung, seed: data.seed });
      setStage("written");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, [track, rung, wallet.address, mark]);

  const runTests = useCallback(async () => {
    if (!paper) return;
    setRunning(true);
    const run = await runTestsInBrowser(code, paper.build.entry, paper.build.tests);
    setLocalRun(run);
    setRunning(false);
    mark("tests_run", {
      passed: run.results.filter((r) => r.passed).length,
      total: run.results.length,
    });
  }, [paper, code, mark]);

  const askDefence = useCallback(
    async (priorExchanges: Array<{ q: string; a: string }>) => {
      if (!paper) return;
      setLoading(true);
      try {
        const res = await fetch("/api/run/defend", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            brief: paper.build.brief,
            submission: code,
            exchanges: priorExchanges,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "The Adversary went quiet.");
        setPendingQ(data.question);
        setDefenceDown(null);
        mark("defence_question", { n: priorExchanges.length + 1 });
      } catch (err) {
        // The cross-examination carries no score weight, so losing it must not
        // cost a candidate their sitting. The marks are already determined by
        // the key and the tests; say so and let them settle the run.
        setDefenceDown(
          err instanceof Error ? err.message : "The cross-examination is unavailable.",
        );
        mark("defence_unavailable", {});
      } finally {
        setLoading(false);
      }
    },
    [paper, code, mark],
  );

  const enterDefence = useCallback(async () => {
    setStage("defence");
    mark("build_submitted", { length: code.length });
    await askDefence([]);
  }, [askDefence, code.length, mark]);

  const submit = useCallback(
    async (finalExchanges: Array<{ q: string; a: string }>) => {
      if (!paper) return;
      setStage("grading");
      setError(null);
      try {
        const res = await fetch("/api/run/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            track,
            wallet: wallet.address,
            seed: paper.seed,
            sealed: paper.sealed,
            written: answers,
            submission: code,
            defence: finalExchanges,
            trace: recorder.current.summary(),
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Grading failed.");
        setResult(data);
        setStage("result");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Grading failed.");
        setStage("defence");
      }
    },
    [paper, track, wallet.address, answers, code],
  );

  const answerDefence = useCallback(async () => {
    if (!pendingQ || !reply.trim()) return;
    const next = [...exchanges, { q: pendingQ, a: reply.trim() }];
    setExchanges(next);
    setReply("");
    setPendingQ(null);
    mark("defence_answer", { n: next.length, length: reply.length });

    if (next.length >= 3) {
      await submit(next);
    } else {
      await askDefence(next);
    }
  }, [pendingQ, reply, exchanges, askDefence, submit, mark]);

  function restart() {
    recorder.current.reset();
    setEventCount(0);
    setPaper(null);
    setResult(null);
    setAnswers({});
    setCode("");
    setExchanges([]);
    setPendingQ(null);
    setError(null);
    setStage("setup");
  }

  const allAnswered = paper ? paper.written.every((w) => answers[w.id] !== undefined) : false;

  /* ---------------- render ---------------- */

  return (
    <div className="mx-auto max-w-5xl px-5 py-12 sm:px-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-molten">
            Proving Run
          </p>
          <h1 className="mt-3 text-[clamp(1.8rem,4vw,2.6rem)] font-semibold leading-tight tracking-[-0.03em] text-chrome">
            {stage === "setup" ? "Commission a paper" : selected.title}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          {paper && stage !== "setup" && stage !== "result" && (
            <span
              className={cn(
                "tnum inline-flex items-center gap-2 rounded-lg border px-3 py-2 font-mono text-[13px]",
                remaining < 300
                  ? "border-fail/30 bg-fail/[0.08] text-fail"
                  : "border-white/10 text-steel",
              )}
            >
              <Clock size={13} />
              {formatDuration(remaining)}
            </span>
          )}
          <WalletButton
            address={wallet.address}
            available={wallet.available}
            busy={wallet.busy}
            onConnect={wallet.connect}
            onDisconnect={wallet.disconnect}
          />
        </div>
      </header>

      {/* stage rail */}
      <ol className="mt-8 flex flex-wrap items-center gap-1.5">
        {(["setup", "written", "build", "defence", "result"] as Stage[]).map((s, i, arr) => {
          const order = arr.indexOf(stage === "grading" ? "defence" : stage);
          const state = i < order ? "done" : i === order ? "current" : "todo";
          return (
            <li key={s} className="flex items-center gap-1.5">
              <span
                className={cn(
                  "rounded-md px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider transition-colors",
                  state === "current" && "bg-molten/15 text-molten",
                  state === "done" && "text-steel/70",
                  state === "todo" && "text-steel/35",
                )}
              >
                {STAGE_LABEL[s]}
              </span>
              {i < arr.length - 1 && <ChevronRight size={12} className="text-steel/25" />}
            </li>
          );
        })}
      </ol>

      {error && (
        <div className="mt-6 flex items-start gap-3 rounded-xl border border-fail/25 bg-fail/[0.06] p-4">
          <AlertTriangle size={16} className="mt-0.5 shrink-0 text-fail" />
          <div>
            <p className="text-[13.5px] text-chrome">{error}</p>
            <button
              type="button"
              onClick={() => setError(null)}
              className="mt-2 text-[12.5px] text-steel underline underline-offset-4 hover:text-chrome"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <AnimatePresence mode="wait">
        {/* ---------------- setup ---------------- */}
        {stage === "setup" && (
          <motion.section
            key="setup"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.35 }}
            className="mt-8"
          >
            <p className="max-w-[64ch] text-[15px] leading-relaxed text-steel">
              Choose a discipline and a rung. The paper is drawn from the bank, seeded by
              your wallet and the minute you begin, so the person who sat a run a minute ago
              did not sit yours. Every item is published at{" "}
              <Link href="/bank" className="text-chrome underline-offset-4 hover:underline">
                /bank
              </Link>{" "}
              along with its key and its tests: reading them is studying, not cheating, and a
              mark here is a mark a machine can reproduce. Connect a wallet if you want the
              result minted; without one the run still scores, it just goes nowhere.
            </p>

            <div className="mt-8">
              <h2 className="font-mono text-[11px] uppercase tracking-widest text-steel/60">
                Track
              </h2>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {TRACKS.map((t) => (
                  <button
                    key={t.slug}
                    type="button"
                    onClick={() => setTrack(t.slug)}
                    className={cn(
                      "rounded-xl border p-4 text-left transition-all",
                      track === t.slug
                        ? "border-molten/45 bg-molten/[0.06]"
                        : "border-white/[0.08] bg-iron/40 hover:border-white/20",
                    )}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[14.5px] font-medium text-chrome">{t.title}</span>
                      <span className="tnum shrink-0 font-mono text-[11px] text-steel">
                        {t.runMinutes}m
                      </span>
                    </div>
                    <p className="mt-1.5 text-[12.5px] leading-snug text-steel">{t.tagline}</p>
                    <p className="mt-3 tnum font-mono text-[11px] text-steel/60">
                      {Math.round(t.firstPassRate * 100)}% clear it first time
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-8">
              <h2 className="font-mono text-[11px] uppercase tracking-widest text-steel/60">
                Rung
              </h2>
              <div className="mt-3 inline-flex flex-wrap gap-1.5 rounded-xl border border-white/[0.08] bg-iron/40 p-1.5">
                {RUNGS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRung(r)}
                    className={cn(
                      "relative rounded-lg px-4 py-2 text-[13px] transition-colors",
                      rung === r ? "text-ink" : "text-steel hover:text-chrome",
                    )}
                  >
                    {rung === r && (
                      <motion.span
                        layoutId="rung-pill"
                        className="absolute inset-0 rounded-lg bg-gradient-to-b from-[#FF7A3D] to-molten"
                        transition={{ type: "spring", stiffness: 400, damping: 32 }}
                      />
                    )}
                    <span className="relative">{r}</span>
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={commission}
              disabled={loading}
              className="mt-9 inline-flex items-center gap-2 rounded-xl bg-gradient-to-b from-[#FF7A3D] to-molten px-6 py-3 text-[14.5px] font-medium text-ink shadow-[0_10px_30px_-8px_rgba(255,95,31,0.55)] disabled:opacity-60"
            >
              {loading ? <Loader2 size={16} className="animate-spin" /> : <Swords size={16} />}
              {loading ? "The Adversary is writing" : "Begin the run"}
            </button>
            <p className="mt-3 font-mono text-[11.5px] text-steel/60">
              {selected.runMinutes} minutes · 3 written · 1 build · 3 defence questions
            </p>
          </motion.section>
        )}

        {/* ---------------- written ---------------- */}
        {stage === "written" && paper && (
          <motion.section
            key="written"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.35 }}
            className="mt-8 space-y-5"
          >
            {paper.written.map((w, wi) => (
              <div key={w.id} className="rounded-2xl border border-white/[0.08] bg-iron/50 p-6">
                <div className="flex items-baseline gap-3">
                  <span className="tnum font-mono text-[11px] text-molten">
                    {String(wi + 1).padStart(2, "0")}
                  </span>
                  <p className="text-[15px] leading-relaxed text-chrome">{w.prompt}</p>
                </div>
                <div className="mt-5 space-y-2">
                  {w.options.map((opt, oi) => {
                    const picked = answers[w.id] === oi;
                    return (
                      <button
                        key={oi}
                        type="button"
                        onClick={() => {
                          setAnswers((a) => ({ ...a, [w.id]: oi }));
                          mark("written_choice", { item: w.id, option: oi });
                        }}
                        className={cn(
                          "flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition-colors",
                          picked
                            ? "border-molten/45 bg-molten/[0.07]"
                            : "border-white/[0.07] hover:border-white/[0.18] hover:bg-white/[0.02]",
                        )}
                      >
                        <span
                          className={cn(
                            "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border font-mono text-[9px]",
                            picked ? "border-molten text-molten" : "border-steel/40 text-steel/50",
                          )}
                        >
                          {String.fromCharCode(65 + oi)}
                        </span>
                        <span className="text-[13.5px] leading-relaxed text-chrome/90">{opt}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={() => {
                setCode(paper.build.starter ?? "");
                setLocalRun(null);
                mark("written_done", { answered: Object.keys(answers).length });
                setStage("build");
              }}
              disabled={!allAnswered}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-b from-[#FF7A3D] to-molten px-6 py-3 text-[14.5px] font-medium text-ink disabled:opacity-40"
            >
              Continue to the build task
              <ChevronRight size={16} />
            </button>
            {!allAnswered && (
              <p className="font-mono text-[11.5px] text-steel/60">
                Every written item must be answered. There is no partial credit.
              </p>
            )}
          </motion.section>
        )}

        {/* ---------------- build ---------------- */}
        {stage === "build" && paper && (
          <motion.section
            key="build"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.35 }}
            className="mt-8 grid gap-5 lg:grid-cols-[0.85fr_1.15fr]"
          >
            <div className="rounded-2xl border border-white/[0.08] bg-iron/50 p-6">
              <h2 className="font-mono text-[11px] uppercase tracking-widest text-molten">
                Brief
              </h2>
              <p className="mt-4 whitespace-pre-wrap text-[14px] leading-relaxed text-chrome/90">
                {paper.build.brief}
              </p>
              {paper.build.constraints?.length > 0 && (
                <>
                  <h3 className="mt-6 font-mono text-[11px] uppercase tracking-widest text-steel/60">
                    Constraints
                  </h3>
                  <ul className="mt-3 space-y-2">
                    {paper.build.constraints.map((c, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-molten/70" />
                        <span className="text-[12.5px] leading-relaxed text-steel">{c}</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>

            <div className="flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-ink/70">
              <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-2.5">
                <span className="font-mono text-[11px] uppercase tracking-widest text-steel/70">
                  Editor
                </span>
                <span className="tnum font-mono text-[11px] text-steel/50">
                  {code.length} chars · {eventCount} events
                </span>
              </div>
              <textarea
                value={code}
                spellCheck={false}
                onChange={(e) => {
                  const before = code;
                  const after = e.target.value;
                  const jump = after.length - before.length;
                  // A large single-tick insertion is a paste. We record it and move on.
                  if (jump > 40) mark("paste", { size: jump });
                  else mark("edit", { delta: jump });
                  setCode(after);
                }}
                className="min-h-[380px] flex-1 resize-none bg-transparent p-4 font-mono text-[12.5px] leading-[1.7] text-chrome outline-none"
                placeholder="Write your solution here."
              />
              {(localRun || running) && (
                <div className="border-t border-white/[0.07] px-4 py-3">
                  {running ? (
                    <p className="font-mono text-[11.5px] text-steel/60">Running the tests.</p>
                  ) : localRun?.compileError ? (
                    <p className="font-mono text-[11.5px] leading-relaxed text-fail">
                      {localRun.compileError}
                    </p>
                  ) : (
                    <ul className="space-y-1.5">
                      {localRun?.results.map((t) => (
                        <li key={t.name} className="flex items-start gap-2.5">
                          <span
                            className={cn(
                              "mt-[3px] grid h-3.5 w-3.5 shrink-0 place-items-center rounded-full",
                              t.passed ? "bg-verified/15 text-verified" : "bg-fail/15 text-fail",
                            )}
                          >
                            {t.passed ? <Check size={9} /> : <X size={9} />}
                          </span>
                          <span className="min-w-0 font-mono text-[11.5px] leading-relaxed text-steel">
                            {t.name}
                            {!t.passed && (
                              <span className="text-steel/55">
                                {" "}
                                — expected {t.expected}, got {t.received}
                              </span>
                            )}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 border-t border-white/[0.07] p-4">
                <button
                  type="button"
                  onClick={runTests}
                  disabled={running || code.trim().length < 5}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/12 px-5 py-2.5 text-[14px] text-chrome transition-colors hover:border-white/25 disabled:opacity-40"
                >
                  {running ? <Loader2 size={15} className="animate-spin" /> : <Play size={15} />}
                  Run the tests
                </button>
                <button
                  type="button"
                  onClick={enterDefence}
                  disabled={code.trim().length < 20 || loading}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-b from-[#FF7A3D] to-molten px-5 py-2.5 text-[14px] font-medium text-ink disabled:opacity-40"
                >
                  {loading ? <Loader2 size={15} className="animate-spin" /> : <Swords size={15} />}
                  Submit and face the defence
                </button>
                <p className="basis-full font-mono text-[11px] leading-relaxed text-steel/55">
                  These are the same {paper.build.tests.length} tests that mark the task on
                  submission. Run them as often as you like; the file is frozen once submitted.
                </p>
              </div>
            </div>
          </motion.section>
        )}

        {/* ---------------- defence ---------------- */}
        {(stage === "defence" || stage === "grading") && paper && (
          <motion.section
            key="defence"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.35 }}
            className="mt-8"
          >
            <div className="rounded-2xl border border-molten/20 bg-iron/50 p-6">
              <div className="flex items-center gap-2">
                <Swords size={14} className="text-molten" />
                <span className="font-mono text-[11px] uppercase tracking-widest text-molten">
                  The Adversary · {Math.min(exchanges.length + 1, 3)} of 3
                </span>
              </div>

              <div className="mt-6 space-y-5">
                {exchanges.map((e, i) => (
                  <div key={i} className="space-y-2.5">
                    <p className="text-[14.5px] leading-relaxed text-chrome">{e.q}</p>
                    <p className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5 text-[13.5px] leading-relaxed text-steel">
                      {e.a}
                    </p>
                  </div>
                ))}

                {pendingQ && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-3"
                  >
                    <p className="text-[15px] leading-relaxed text-chrome">{pendingQ}</p>
                    <textarea
                      value={reply}
                      onChange={(e) => setReply(e.target.value)}
                      rows={4}
                      autoFocus
                      className="w-full resize-none rounded-xl border border-white/[0.1] bg-ink/60 p-3.5 text-[13.5px] leading-relaxed text-chrome outline-none focus:border-molten/50"
                      placeholder="Answer in your own words. Vagueness is scored as vagueness."
                    />
                    <button
                      type="button"
                      onClick={answerDefence}
                      disabled={!reply.trim() || loading}
                      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-b from-[#FF7A3D] to-molten px-5 py-2.5 text-[14px] font-medium text-ink disabled:opacity-40"
                    >
                      {exchanges.length >= 2 ? "Answer and finish" : "Answer"}
                      <ChevronRight size={15} />
                    </button>
                  </motion.div>
                )}

                {defenceDown && !pendingQ && stage === "defence" && (
                  <div className="rounded-xl border border-molten/20 bg-molten/[0.05] p-4">
                    <p className="text-[13.5px] leading-relaxed text-chrome">
                      The cross-examination is not reachable right now.
                    </p>
                    <p className="mt-2 text-[13px] leading-relaxed text-steel">
                      It carries no weight in your score, so this costs you nothing: the
                      written items were marked against their key the moment you answered
                      them, and the build task is marked by running its tests. Settle the run
                      and the mark stands on its own.
                    </p>
                    <p className="mt-2 font-mono text-[11px] text-steel/50">{defenceDown}</p>
                    <div className="mt-4 flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() => submit(exchanges)}
                        className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-b from-[#FF7A3D] to-molten px-5 py-2.5 text-[14px] font-medium text-ink"
                      >
                        Settle the run
                        <ChevronRight size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => askDefence(exchanges)}
                        className="inline-flex items-center gap-2 rounded-xl border border-white/12 px-5 py-2.5 text-[14px] text-chrome transition-colors hover:border-white/25"
                      >
                        Try the Adversary again
                      </button>
                    </div>
                  </div>
                )}

                {(loading || stage === "grading") && !pendingQ && (
                  <div className="flex items-center gap-2.5 text-steel">
                    <Loader2 size={15} className="animate-spin text-molten" />
                    <span className="text-[13.5px]">
                      {stage === "grading"
                        ? "Marking against the key and the tests, then writing to devnet."
                        : "The Adversary is reading your submission."}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </motion.section>
        )}

        {/* ---------------- result ---------------- */}
        {stage === "result" && result && (
          <motion.section
            key="result"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="mt-8"
          >
            <ResultSheet result={result} onRestart={restart} />
          </motion.section>
        )}
      </AnimatePresence>

      {stage === "setup" && (
        <p className="mt-16 flex items-center gap-2 font-mono text-[11.5px] text-steel/50">
          <ExternalLink size={12} />
          Attestations are written to Solana devnet and carry no monetary value.
        </p>
      )}
    </div>
  );
}
