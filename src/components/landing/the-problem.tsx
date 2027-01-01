"use client";

import { motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Reveal } from "@/components/motion-primitives";

const SOLUTION = `function twoSum(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i];
    if (seen.has(need)) return [seen.get(need), i];
    seen.set(nums[i], i);
  }
  return [];
}`;

/** Left panel: a model completing a standard take-home faster than you can read it. */
function ModelPanel({ run }: { run: boolean }) {
  const [typed, setTyped] = useState({ chars: 0, elapsed: 0 });
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!run || reduced) return;
    const started = performance.now();
    const id = setInterval(() => {
      const t = (performance.now() - started) / 1000;
      setTyped({ elapsed: t, chars: Math.min(SOLUTION.length, Math.floor(t * 165)) });
      if (t > 1.6) clearInterval(id);
    }, 16);
    return () => clearInterval(id);
  }, [run, reduced]);

  // Anyone who has asked for less motion gets the outcome, not the performance.
  const chars = reduced && run ? SOLUTION.length : typed.chars;
  const elapsed = reduced && run ? 0.9 : typed.elapsed;

  const done = chars >= SOLUTION.length;

  return (
    <div className="flex h-full flex-col rounded-2xl border border-white/[0.08] bg-iron/70 p-5">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[11px] uppercase tracking-widest text-steel/70">
          Language model
        </span>
        <span className="tnum font-mono text-[12px] text-steel">
          {elapsed.toFixed(2)}s
        </span>
      </div>

      <pre className="mt-4 flex-1 overflow-hidden whitespace-pre-wrap font-mono text-[11.5px] leading-[1.65] text-chrome/85">
        {SOLUTION.slice(0, chars)}
        {!done && run && <span className="ml-px inline-block h-[13px] w-[7px] translate-y-[2px] bg-molten" />}
      </pre>

      <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3">
        <span className="text-[12.5px] text-steel">Assessment cleared</span>
        <motion.span
          className="rounded-md bg-fail/12 px-2 py-1 font-mono text-[11px] uppercase tracking-wider text-fail"
          initial={{ opacity: 0 }}
          animate={{ opacity: done ? 1 : 0 }}
        >
          Pass
        </motion.span>
      </div>
    </div>
  );
}

/** Right panel: what the process trace shows when a human does the same work. */
const TRACE = [
  { t: "00:12", label: "Reads the constraint on duplicates", weight: 0.3 },
  { t: "02:41", label: "Writes the quadratic version first", weight: 0.55 },
  { t: "06:08", label: "Notices the repeated lookup", weight: 0.7 },
  { t: "07:55", label: "Reaches for a hash map, unprompted", weight: 0.95 },
  { t: "11:30", label: "Tests the empty and single-element cases", weight: 0.8 },
  { t: "14:02", label: "Explains why the map holds indices, not values", weight: 1 },
];

function HumanPanel({ run }: { run: boolean }) {
  const [walked, setWalked] = useState(-1);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!run || reduced) return;
    let i = -1;
    const id = setInterval(() => {
      i += 1;
      setWalked(i);
      if (i >= TRACE.length - 1) clearInterval(id);
    }, 420);
    return () => clearInterval(id);
  }, [run, reduced]);

  const step = reduced && run ? TRACE.length - 1 : walked;

  return (
    <div className="flex h-full flex-col rounded-2xl border border-molten/25 bg-iron/70 p-5">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[11px] uppercase tracking-widest text-molten">
          Process trace
        </span>
        <span className="tnum font-mono text-[12px] text-steel">14:02</span>
      </div>

      <ol className="mt-4 flex-1 space-y-2.5">
        {TRACE.map((row, i) => {
          const on = i <= step;
          return (
            <li key={row.t} className="flex items-start gap-3">
              <motion.span
                className="mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full"
                animate={{
                  backgroundColor: on ? "#FF5F1F" : "#1D242C",
                  scale: i === step ? [1, 1.9, 1] : 1,
                }}
                transition={{ duration: 0.35 }}
              />
              <motion.div
                className="min-w-0 flex-1"
                animate={{ opacity: on ? 1 : 0.28 }}
                transition={{ duration: 0.3 }}
              >
                <div className="flex items-baseline gap-2.5">
                  <span className="tnum font-mono text-[10.5px] text-steel/70">{row.t}</span>
                  <span className="text-[12.5px] leading-snug text-chrome/90">{row.label}</span>
                </div>
                <div className="mt-1.5 h-[2px] overflow-hidden rounded-full bg-white/[0.05]">
                  <motion.div
                    className="h-full rounded-full bg-gradient-to-r from-ember to-molten"
                    initial={{ width: 0 }}
                    animate={{ width: on ? `${row.weight * 100}%` : 0 }}
                    transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  />
                </div>
              </motion.div>
            </li>
          );
        })}
      </ol>

      <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3">
        <span className="text-[12.5px] text-steel">Reasoning observed</span>
        <motion.span
          className="rounded-md bg-verified/12 px-2 py-1 font-mono text-[11px] uppercase tracking-wider text-verified"
          initial={{ opacity: 0 }}
          animate={{ opacity: step >= TRACE.length - 1 ? 1 : 0 }}
        >
          Attestable
        </motion.span>
      </div>
    </div>
  );
}

export function TheProblem() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-20% 0px" });
  // Bumped only by Replay. Scrolling into view is already handled by the `run`
  // prop, so remounting on that as well just threw away a render.
  const [nonce, setNonce] = useState(0);

  return (
    <section ref={ref} className="mx-auto max-w-6xl px-5 py-24 sm:px-8">
      <Reveal>
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-molten">
          Why the category is broken
        </p>
        <h2 className="mt-4 max-w-[22ch] text-[clamp(1.9rem,4.4vw,3rem)] font-semibold leading-[1.05] tracking-[-0.03em] text-chrome">
          The submission stopped carrying information.
        </h2>
        <p className="mt-5 max-w-[62ch] text-[15.5px] leading-relaxed text-steel">
          Two candidates hand in the same file. One derived it, one pasted it. Grade only
          the artefact and you cannot tell them apart, which is precisely the position
          every assessment vendor is in right now. Put that grade on a blockchain and you
          have made a meaningless result permanent.
        </p>
      </Reveal>

      <div className="mt-12 grid gap-5 md:grid-cols-2">
        <Reveal delay={0.05}>
          <ModelPanel key={`m${nonce}`} run={inView} />
        </Reveal>
        <Reveal delay={0.12}>
          <HumanPanel key={`h${nonce}`} run={inView} />
        </Reveal>
      </div>

      <Reveal delay={0.18}>
        <div className="mt-6 flex items-start gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
          <button
            type="button"
            onClick={() => setNonce((n) => n + 1)}
            className="shrink-0 rounded-lg border border-white/10 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-steel transition-colors hover:border-molten/40 hover:text-molten"
          >
            Replay
          </button>
          <p className="text-[13px] leading-relaxed text-steel">
            The panel on the right is what Mettle records. Not keystrokes for surveillance,
            but the shape of the approach: what was attempted first, where it was abandoned,
            which edge case was reached for without being asked. That signal cannot be
            produced by pasting an answer, because pasting an answer has no shape.
          </p>
        </div>
      </Reveal>
    </section>
  );
}
