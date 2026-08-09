"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { SplitHeadline } from "@/components/motion-primitives";

/** Sparks thrown when the die lands. Cheap, deterministic, no physics library. */
const SPARKS = Array.from({ length: 14 }, (_, i) => {
  const angle = (i / 14) * Math.PI * 2 + 0.3;
  return { x: Math.cos(angle) * (44 + (i % 5) * 13), y: Math.sin(angle) * (44 + (i % 4) * 15), d: (i % 7) * 0.02 };
});

function StrikeStage() {
  const [struck, setStruck] = useState(false);
  const [count, setCount] = useState(0);
  const reduced = useReducedMotion();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function strike() {
    if (timer.current) clearTimeout(timer.current);
    setStruck(true);
    setCount((c) => c + 1);
    timer.current = setTimeout(() => setStruck(false), 900);
  }

  useEffect(() => {
    if (reduced) return;
    const t = setTimeout(strike, 1400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced]);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  return (
    <div className="relative flex h-full min-h-[320px] items-center justify-center">
      {/* heat bloom under the die */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute h-64 w-64 rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(255,95,31,0.30) 0%, rgba(255,95,31,0.07) 42%, transparent 68%)",
        }}
        animate={struck ? { scale: [1, 1.5, 1.1], opacity: [0.5, 1, 0.55] } : { scale: 1, opacity: 0.45 }}
        transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
      />

      {/* concentric rings — the shock */}
      {[0, 1, 2].map((i) => (
        <motion.span
          key={`${count}-${i}`}
          aria-hidden
          className="pointer-events-none absolute rounded-full border border-molten/35"
          initial={{ width: 96, height: 96, opacity: 0 }}
          animate={struck ? { width: 300 + i * 70, height: 300 + i * 70, opacity: [0, 0.55, 0] } : { opacity: 0 }}
          transition={{ duration: 1, delay: i * 0.08, ease: "easeOut" }}
        />
      ))}

      {SPARKS.map((s, i) => (
        <motion.span
          key={`${count}-s${i}`}
          aria-hidden
          className="pointer-events-none absolute h-[3px] w-[3px] rounded-full bg-ember"
          initial={{ x: 0, y: 0, opacity: 0 }}
          animate={struck ? { x: s.x, y: s.y, opacity: [0, 1, 0], scale: [1, 0.4] } : { opacity: 0 }}
          transition={{ duration: 0.7, delay: s.d, ease: "easeOut" }}
        />
      ))}

      <motion.button
        type="button"
        onClick={strike}
        aria-label="Strike the die"
        className="relative rounded-3xl focus-visible:outline-molten"
        animate={struck ? { scale: [1, 0.9, 1.03, 1], rotate: [0, -1.6, 0.6, 0] } : { scale: 1 }}
        transition={{ duration: 0.7, ease: [0.34, 1.56, 0.64, 1] }}
        whileHover={{ scale: 1.03 }}
      >
        <svg viewBox="0 0 64 64" width={168} height={168} className="drop-shadow-[0_28px_60px_rgba(0,0,0,0.65)]">
          <defs>
            <linearGradient id="h-die" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#2A3038" />
              <stop offset="1" stopColor="#0A0C0F" />
            </linearGradient>
            <linearGradient id="h-steel" x1="0.1" y1="0" x2="0.9" y2="1">
              <stop offset="0" stopColor="#FFFFFF" />
              <stop offset="0.45" stopColor="#C3CEDA" />
              <stop offset="1" stopColor="#6F7E8F" />
            </linearGradient>
            <linearGradient id="h-molten" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#FFC24A" />
              <stop offset="1" stopColor="#FF5F1F" />
            </linearGradient>
            <clipPath id="h-clip">
              <path d="M14 3h36a11 11 0 0 1 11 11v29a8 8 0 0 1-2.34 5.66l-8 8A8 8 0 0 1 45 59H14A11 11 0 0 1 3 48V14A11 11 0 0 1 14 3Z" />
            </clipPath>
          </defs>
          <path
            d="M14 3h36a11 11 0 0 1 11 11v29a8 8 0 0 1-2.34 5.66l-8 8A8 8 0 0 1 45 59H14A11 11 0 0 1 3 48V14A11 11 0 0 1 14 3Z"
            fill="url(#h-die)"
          />
          <path d="M61 43a8 8 0 0 1-2.34 5.66l-8 8A8 8 0 0 1 45 59h-1l17-17Z" fill="url(#h-molten)" />
          <g clipPath="url(#h-clip)">
            <path d="M15 47V21l17 16 17-16v26" fill="none" stroke="#000" strokeOpacity="0.6" strokeWidth="7.5" strokeLinejoin="miter" transform="translate(1.5,1.8)" />
            <motion.path
              d="M15 47V21l17 16 17-16v26"
              fill="none"
              stroke="url(#h-steel)"
              strokeWidth="7.5"
              strokeLinejoin="miter"
              initial={reduced ? undefined : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 1.3, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
            />
            <path d="M15 21l17 16 17-16" fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="1.3" transform="translate(0,-2.6)" />
            <motion.rect
              width="64"
              height="64"
              fill="url(#h-molten)"
              initial={{ opacity: 0 }}
              animate={struck ? { opacity: [0, 0.42, 0] } : { opacity: 0 }}
              transition={{ duration: 0.75 }}
              style={{ mixBlendMode: "overlay" }}
            />
          </g>
          <path
            d="M14 3h36a11 11 0 0 1 11 11v29a8 8 0 0 1-2.34 5.66l-8 8A8 8 0 0 1 45 59H14A11 11 0 0 1 3 48V14A11 11 0 0 1 14 3Z"
            fill="none"
            stroke="#fff"
            strokeOpacity="0.14"
            strokeWidth="1.2"
          />
        </svg>
      </motion.button>

      <p className="absolute -bottom-1 font-mono text-[10.5px] uppercase tracking-[0.2em] text-steel/50">
        {count > 1 ? `${count} strikes` : "Press the die"}
      </p>
    </div>
  );
}

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      {/* forge floor: a faint grid that fades out toward the fold */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.4]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(132,148,166,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(132,148,166,0.07) 1px, transparent 1px)",
          backgroundSize: "58px 58px",
          maskImage: "radial-gradient(ellipse 80% 60% at 50% 22%, #000 30%, transparent 78%)",
          WebkitMaskImage: "radial-gradient(ellipse 80% 60% at 50% 22%, #000 30%, transparent 78%)",
        }}
      />

      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-16 sm:px-8 lg:grid-cols-[1.15fr_0.85fr] lg:pb-28 lg:pt-24">
        <div>
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] py-1 pl-1 pr-3"
          >
            <span className="rounded-full bg-molten/15 px-2 py-0.5 font-mono text-[10.5px] uppercase tracking-widest text-molten">
              Devnet
            </span>
            <span className="text-[12.5px] text-steel">
              Attestations settle on Solana in under two seconds
            </span>
          </motion.div>

          <SplitHeadline
            text="Proof you can actually do it."
            className="mt-6 max-w-[13ch] text-[clamp(2.6rem,7.2vw,4.6rem)] font-semibold leading-[0.98] tracking-[-0.035em] text-chrome"
            delay={0.08}
          />

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.42 }}
            className="mt-6 max-w-[54ch] text-[16.5px] leading-relaxed text-steel"
          >
            A language model clears a take-home in nine seconds, so every certificate
            issued this year certifies nothing. Mettle writes a fresh assessment for each
            candidate, watches how the problem is solved rather than only what was
            submitted, and signs the outcome onto Solana. Employers check it without
            asking us for anything.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.52 }}
            className="mt-9 flex flex-wrap items-center gap-3"
          >
            <Link
              href="/run"
              className="group inline-flex items-center gap-2 rounded-xl bg-gradient-to-b from-[#FF7A3D] to-molten px-5 py-3 text-[14.5px] font-medium text-ink shadow-[0_10px_30px_-8px_rgba(255,95,31,0.55)] transition-all hover:shadow-[0_14px_38px_-8px_rgba(255,95,31,0.7)]"
            >
              Sit a Proving Run
              <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link
              href="/verify"
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-5 py-3 text-[14.5px] text-chrome transition-colors hover:border-white/20 hover:bg-white/[0.07]"
            >
              <ShieldCheck size={16} className="text-verified" />
              Verify someone&apos;s attestation
            </Link>
          </motion.div>

          <motion.dl
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.7, delay: 0.66 }}
            className="mt-12 grid max-w-lg grid-cols-3 gap-6 border-t border-white/[0.07] pt-6"
          >
            {[
              ["27%", "clear a run first time"],
              ["0", "questions reused between candidates"],
              ["1.9s", "median time to settle on chain"],
            ].map(([v, k]) => (
              <div key={k}>
                <dt className="tnum font-mono text-[22px] font-medium text-chrome">{v}</dt>
                <dd className="mt-1 text-[12.5px] leading-snug text-steel">{k}</dd>
              </div>
            ))}
          </motion.dl>
        </div>

        <StrikeStage />
      </div>
    </section>
  );
}
