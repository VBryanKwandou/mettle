"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { Check, X, ExternalLink, RotateCcw, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

export type RunResult = {
  score: number;
  passed: boolean;
  rung: string;
  breakdown: { written: number; build: number };
  marks: Array<{ id: string; correct: boolean; why: string }>;
  build: {
    entry: string;
    intent: string;
    compileError: string | null;
    mutatedInput: boolean;
    results: Array<{ name: string; passed: boolean; expected: string; received: string }>;
  };
  defence: Array<{ q: string; a: string }>;
  traceDigest: string;
  attestation: null | {
    asset?: string;
    signature?: string;
    explorer?: string;
    issuer?: string;
    issuerSig?: string;
    metadataUri?: string;
    candidate?: string;
    track?: string;
    rung?: string;
    score?: number;
  };
  mintError: string | null;
};

function Dial({ value, passed }: { value: number; passed: boolean }) {
  const [shown, setShown] = useState(0);
  const r = 52;
  const c = 2 * Math.PI * r;

  useEffect(() => {
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 1100);
      const eased = 1 - Math.pow(1 - p, 3);
      setShown(value * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return (
    <div className="relative grid place-items-center">
      <svg width="140" height="140" viewBox="0 0 140 140" className="-rotate-90">
        <circle cx="70" cy="70" r={r} fill="none" stroke="#1D242C" strokeWidth="9" />
        <motion.circle
          cx="70"
          cy="70"
          r={r}
          fill="none"
          stroke={passed ? "#3DDC97" : "#F04438"}
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - value) }}
          transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="absolute text-center">
        <div className="tnum font-mono text-[30px] font-medium leading-none text-chrome">
          {Math.round(shown * 100)}
        </div>
        <div className="mt-1 font-mono text-[10px] uppercase tracking-widest text-steel/60">
          of 100
        </div>
      </div>
    </div>
  );
}

function Bar({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className="font-mono text-[11px] uppercase tracking-wider text-steel/70">
          {label}
        </span>
        <span className="tnum font-mono text-[12px] text-chrome">
          {Math.round(value * 100)}
        </span>
      </div>
      <div className="mt-1.5 h-[3px] overflow-hidden rounded-full bg-white/[0.06]">
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-ember to-molten"
          initial={{ width: 0 }}
          animate={{ width: `${value * 100}%` }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>
    </div>
  );
}

export function ResultSheet({
  result,
  onRestart,
}: {
  result: RunResult;
  onRestart: () => void;
}) {
  const a = result.attestation;
  const passedTests = result.build.results.filter((t) => t.passed).length;

  return (
    <div className="space-y-5">
      <div
        className={cn(
          "grid gap-8 rounded-2xl border p-7 sm:grid-cols-[auto_1fr]",
          result.passed
            ? "border-verified/22 bg-verified/[0.04]"
            : "border-fail/22 bg-fail/[0.04]",
        )}
      >
        <Dial value={result.score} passed={result.passed} />

        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={cn(
                "rounded-md px-2.5 py-1 font-mono text-[11px] uppercase tracking-widest",
                result.passed ? "bg-verified/12 text-verified" : "bg-fail/12 text-fail",
              )}
            >
              {result.passed ? "Cleared" : "Not cleared"}
            </span>
            {result.passed && (
              <span className="rounded-md bg-white/[0.06] px-2.5 py-1 font-mono text-[11px] uppercase tracking-widest text-chrome">
                {result.rung}
              </span>
            )}
          </div>

          <p className="mt-4 text-[15px] leading-relaxed text-chrome">
            {passedTests} of {result.build.results.length} test cases passed, and{" "}
            {result.marks.filter((m) => m.correct).length} of {result.marks.length} written
            items were answered correctly. Nothing above was judged by a model.
          </p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <Bar label="Written" value={result.breakdown.written} />
            <Bar label="Build" value={result.breakdown.build} />
          </div>
          <p className="mt-3 font-mono text-[11px] text-steel/55">
            Weighted 35 / 65. Written items are marked against a fixed key; the build task is
            marked by running its tests. Re-run the same paper and the same mark comes back.
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-white/[0.08] bg-iron/50 p-6">
        <h3 className="font-mono text-[11px] uppercase tracking-widest text-steel/60">
          Build task — {result.build.entry}
        </h3>

        {result.build.compileError ? (
          <p className="mt-4 font-mono text-[12.5px] leading-relaxed text-fail">
            {result.build.compileError}
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-white/[0.05]">
            {result.build.results.map((t) => (
              <li key={t.name} className="flex items-start gap-3 py-2.5">
                <span
                  className={cn(
                    "mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full",
                    t.passed ? "bg-verified/15 text-verified" : "bg-fail/15 text-fail",
                  )}
                >
                  {t.passed ? <Check size={10} /> : <X size={10} />}
                </span>
                <div className="min-w-0">
                  <p className="text-[13px] leading-relaxed text-steel">{t.name}</p>
                  {!t.passed && (
                    <p className="mt-1 truncate font-mono text-[11.5px] text-steel/60">
                      expected {t.expected} · got {t.received}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}

        {result.build.mutatedInput && (
          <p className="mt-4 font-mono text-[11.5px] leading-relaxed text-molten">
            The input was modified in place, which the brief ruled out. A fifth of the task
            mark was withheld for it.
          </p>
        )}

        <p className="mt-4 text-[13px] leading-relaxed text-steel/70">{result.build.intent}</p>
      </div>

      {result.marks.length > 0 && (
        <div className="rounded-2xl border border-white/[0.08] bg-iron/50 p-6">
          <h3 className="font-mono text-[11px] uppercase tracking-widest text-steel/60">
            Written items
          </h3>
          <ul className="mt-4 space-y-3">
            {result.marks.map((m, i) => (
              <li key={m.id} className="flex items-start gap-3">
                <span
                  className={cn(
                    "mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full",
                    m.correct ? "bg-verified/15 text-verified" : "bg-fail/15 text-fail",
                  )}
                >
                  {m.correct ? <Check size={10} /> : <X size={10} />}
                </span>
                <span className="text-[13px] leading-relaxed text-steel">
                  <span className="font-mono text-[11px] text-steel/60">
                    {String(i + 1).padStart(2, "0")}
                  </span>{" "}
                  {m.why}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* attestation */}
      {result.passed && (
        <div className="overflow-hidden rounded-2xl border border-white/[0.09] bg-ink/70">
          <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-3">
            <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-steel/70">
              <ShieldCheck size={13} className={a?.asset ? "text-verified" : "text-steel/50"} />
              Attestation
            </span>
            <span className="font-mono text-[11px] text-steel/60">devnet</span>
          </div>

          {a?.asset ? (
            <div className="divide-y divide-white/[0.05]">
              {[
                ["asset", a.asset],
                ["owner", a.candidate ?? ""],
                ["issuer", a.issuer ?? ""],
                ["issuer_sig", a.issuerSig ?? ""],
                ["trace_digest", result.traceDigest],
              ].map(([k, v]) => (
                <div key={k} className="grid grid-cols-[110px_1fr] gap-3 px-5 py-2.5">
                  <span className="font-mono text-[11.5px] text-steel/70">{k}</span>
                  <span className="truncate font-mono text-[12px] text-chrome">{v}</span>
                </div>
              ))}
              <div className="flex flex-wrap gap-3 px-5 py-4">
                <a
                  href={a.explorer}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-verified/25 bg-verified/[0.07] px-4 py-2 text-[13px] text-verified transition-colors hover:bg-verified/[0.12]"
                >
                  Open the transaction
                  <ExternalLink size={13} />
                </a>
                <Link
                  href={`/verify?asset=${a.asset}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-4 py-2 text-[13px] text-chrome transition-colors hover:border-white/25"
                >
                  Verify it independently
                </Link>
                {a.candidate && (
                  <Link
                    href={`/holdings?wallet=${a.candidate}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-4 py-2 text-[13px] text-steel transition-colors hover:border-white/25 hover:text-chrome"
                  >
                    See everything this wallet holds
                  </Link>
                )}
              </div>
            </div>
          ) : (
            <div className="px-5 py-6">
              <p className="text-[13.5px] leading-relaxed text-steel">
                {result.mintError ??
                  "The run cleared but nothing was written to devnet."}
              </p>
              <p className="mt-3 font-mono text-[11.5px] text-steel/55">
                The score above stands. Connect a wallet and sit another run to have the
                result minted, or check that the issuer wallet still holds devnet SOL.
              </p>
            </div>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-3 pt-2">
        <button
          type="button"
          onClick={onRestart}
          className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-5 py-2.5 text-[13.5px] text-chrome transition-colors hover:border-white/25"
        >
          <RotateCcw size={14} />
          Sit another run
        </button>
        <Link
          href="/tracks"
          className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-5 py-2.5 text-[13.5px] text-chrome transition-colors hover:border-white/25"
        >
          Back to the material
        </Link>
      </div>
    </div>
  );
}
