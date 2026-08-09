"use client";

import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import { useState } from "react";
import { ArrowUpRight, Copy, Check } from "lucide-react";
import { Reveal, StaggerGroup, StaggerItem, TiltCard } from "@/components/motion-primitives";
import { TRACKS, trackStats } from "@/lib/curriculum";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* How a run works                                                     */
/* ------------------------------------------------------------------ */

const STEPS = [
  {
    k: "Commission",
    title: "The paper is written after you sit down",
    body: "You pick a track and a rung. Only then does the Adversary compose the run, seeded by your wallet address and the minute you started. Nobody has sat this exact paper before and nobody will sit it again, so there is no bank to leak and no dump to buy.",
    detail: [
      "seed = sha256(wallet ‖ track ‖ started_at)",
      "3 written items, 1 build task, 1 defence",
      "difficulty calibrated to the rung, not to you",
    ],
  },
  {
    k: "Sit",
    title: "A clock, and no second window",
    body: "Ninety minutes for most tracks. The editor records the order in which the solution came together — the branch you tried and dropped, the point the test suite went green, the moment you renamed the variable because you understood it better.",
    detail: [
      "tab and focus changes are logged, not blocked",
      "paste events over 40 characters are marked",
      "the trace is yours to inspect afterwards",
    ],
  },
  {
    k: "Defence",
    title: "Then it argues with you",
    body: "The Adversary reads what you built and attacks the weakest claim in it. Answer well and the score holds. Answer like someone who has never seen the code before and it will not, no matter how correct the file was.",
    detail: [
      "questions derive from your submission alone",
      "three exchanges, no retries",
      "scored on specificity, not fluency",
    ],
  },
  {
    k: "Attest",
    title: "The result is signed, then handed over",
    body: "Score, rung, trace digest and issuer signature go into a Metaplex Core asset minted to your wallet on Solana. We keep no ability to revoke it. If Mettle disappears tomorrow, an employer can still read it off the chain.",
    detail: [
      "Metaplex Core asset, ~0.003 SOL to mint",
      "trace digest on chain, full trace off chain",
      "verification needs no Mettle API call",
    ],
  },
];

export function HowItWorks() {
  const [active, setActive] = useState(0);

  return (
    <section className="relative border-y border-white/[0.06] bg-iron/40">
      <div className="mx-auto max-w-6xl px-5 py-24 sm:px-8">
        <Reveal>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-molten">
            The Proving Run
          </p>
          <h2 className="mt-4 max-w-[20ch] text-[clamp(1.9rem,4.4vw,3rem)] font-semibold leading-[1.05] tracking-[-0.03em] text-chrome">
            Four stages, one of which most people fail.
          </h2>
        </Reveal>

        <div className="mt-12 grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
          <ol className="space-y-1">
            {STEPS.map((s, i) => {
              const on = i === active;
              return (
                <li key={s.k}>
                  <button
                    type="button"
                    onClick={() => setActive(i)}
                    className={cn(
                      "group relative flex w-full items-center gap-4 rounded-xl px-4 py-4 text-left transition-colors",
                      on ? "bg-white/[0.045]" : "hover:bg-white/[0.02]",
                    )}
                  >
                    {on && (
                      <motion.span
                        layoutId="step-rail"
                        className="absolute inset-y-2 left-0 w-[2px] rounded-full bg-molten"
                        transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      />
                    )}
                    <span
                      className={cn(
                        "tnum font-mono text-[12px] transition-colors",
                        on ? "text-molten" : "text-steel/50",
                      )}
                    >
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span
                      className={cn(
                        "text-[15px] font-medium transition-colors",
                        on ? "text-chrome" : "text-steel group-hover:text-chrome/80",
                      )}
                    >
                      {s.k}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>

          <div className="relative min-h-[300px] rounded-2xl border border-white/[0.08] bg-ink/60 p-7">
            <AnimatePresence mode="wait">
              <motion.div
                key={active}
                initial={{ opacity: 0, y: 12, filter: "blur(5px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -8, filter: "blur(5px)" }}
                transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
              >
                <h3 className="text-[20px] font-medium leading-snug tracking-[-0.02em] text-chrome">
                  {STEPS[active].title}
                </h3>
                <p className="mt-4 text-[14.5px] leading-relaxed text-steel">
                  {STEPS[active].body}
                </p>
                <ul className="mt-6 space-y-2 border-t border-white/[0.06] pt-5">
                  {STEPS[active].detail.map((d) => (
                    <li key={d} className="flex items-start gap-2.5">
                      <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-molten/70" />
                      <span className="font-mono text-[12px] leading-relaxed text-steel/85">{d}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Tracks                                                              */
/* ------------------------------------------------------------------ */

export function TracksPreview() {
  const stats = trackStats();

  return (
    <section className="mx-auto max-w-6xl px-5 py-24 sm:px-8">
      <Reveal>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-molten">
              Preparation
            </p>
            <h2 className="mt-4 max-w-[24ch] text-[clamp(1.9rem,4.4vw,3rem)] font-semibold leading-[1.05] tracking-[-0.03em] text-chrome">
              The material is free. The proof is not.
            </h2>
            <p className="mt-5 max-w-[58ch] text-[15.5px] leading-relaxed text-steel">
              {stats.modules} modules across {stats.tracks} tracks, roughly {stats.hours} hours
              if you do the drills honestly. None of it awards anything. It exists so that
              when you sit a run you have something to draw on other than a chat window.
            </p>
          </div>
          <Link
            href="/tracks"
            className="group inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-4 py-2.5 text-[13.5px] text-chrome transition-colors hover:border-white/25"
          >
            All tracks
            <ArrowUpRight size={15} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </div>
      </Reveal>

      <StaggerGroup className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {TRACKS.map((t) => (
          <StaggerItem key={t.slug}>
            <TiltCard className="h-full">
              <Link
                href={`/tracks/${t.slug}`}
                className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-iron/60 p-6 transition-colors hover:border-white/[0.16]"
              >
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                  style={{
                    background:
                      "radial-gradient(340px circle at var(--mx,50%) var(--my,50%), rgba(255,95,31,0.10), transparent 62%)",
                  }}
                />
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10.5px] uppercase tracking-widest text-steel/60">
                    {t.discipline}
                  </span>
                  <span className="tnum rounded-md bg-white/[0.05] px-2 py-0.5 font-mono text-[10.5px] text-steel">
                    {t.hours}h
                  </span>
                </div>

                <h3 className="mt-5 text-[18px] font-medium leading-snug tracking-[-0.015em] text-chrome">
                  {t.title}
                </h3>
                <p className="mt-2 text-[13.5px] leading-relaxed text-steel">{t.tagline}</p>

                <div className="mt-6 flex-1" />

                <div className="border-t border-white/[0.06] pt-4">
                  <div className="flex items-center justify-between text-[11.5px]">
                    <span className="font-mono uppercase tracking-wider text-steel/60">
                      First-pass rate
                    </span>
                    <span className="tnum font-mono text-chrome">
                      {Math.round(t.firstPassRate * 100)}%
                    </span>
                  </div>
                  <div className="mt-2 h-[3px] overflow-hidden rounded-full bg-white/[0.06]">
                    <motion.div
                      className="h-full rounded-full bg-gradient-to-r from-molten to-ember"
                      initial={{ width: 0 }}
                      whileInView={{ width: `${t.firstPassRate * 100}%` }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </div>
                </div>
              </Link>
            </TiltCard>
          </StaggerItem>
        ))}
      </StaggerGroup>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Attestation anatomy                                                 */
/* ------------------------------------------------------------------ */

const FIELDS: Array<[string, string, string]> = [
  ["candidate", "5JTDJdfDHqu3TEHuBTATJF49G8i8YKy42riJG9KWFfSk", "The wallet that sat the run. Owns the asset."],
  ["track", "backend-systems", "Which discipline was interrogated."],
  ["rung", "Professional", "Foundation, Working, Professional or Senior."],
  ["score", "0.81", "Weighted across build, defence and trace."],
  ["trace_digest", "b7f1c2…9ae4", "SHA-256 of the full process record."],
  ["seed", "a04e…31d9", "Proves the paper was unique to this sitting."],
  ["issued_at", "2026-08-07T09:14:22Z", "Wall clock at settlement."],
  ["issuer_sig", "ed25519:3pQ…kZ2", "Mettle's signature. Checkable offline."],
];

export function AttestationAnatomy() {
  const [copied, setCopied] = useState<string | null>(null);

  async function copy(v: string) {
    try {
      await navigator.clipboard.writeText(v);
      setCopied(v);
      setTimeout(() => setCopied(null), 1400);
    } catch {
      /* clipboard unavailable; nothing useful to do */
    }
  }

  return (
    <section className="relative border-y border-white/[0.06] bg-iron/40">
      <div className="mx-auto grid max-w-6xl gap-12 px-5 py-24 sm:px-8 lg:grid-cols-[0.95fr_1.05fr]">
        <Reveal>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-molten">
            The artefact
          </p>
          <h2 className="mt-4 max-w-[18ch] text-[clamp(1.9rem,4.4vw,3rem)] font-semibold leading-[1.05] tracking-[-0.03em] text-chrome">
            A credential we cannot take back.
          </h2>
          <p className="mt-5 max-w-[54ch] text-[15.5px] leading-relaxed text-steel">
            Every attestation is a Metaplex Core asset minted to the candidate&apos;s wallet
            on Solana. We sign it and then we are done — there is no revocation path, no
            subscription that expires it, and no lookup that routes through our servers.
            An employer reads the asset directly off the chain and checks our signature
            against a public key.
          </p>
          <p className="mt-4 max-w-[54ch] text-[15.5px] leading-relaxed text-steel">
            That constraint is uncomfortable for us and it is the whole point. A credential
            controlled by its issuer is a rental. This one is owned.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/verify"
              className="rounded-xl border border-verified/25 bg-verified/[0.07] px-5 py-2.5 text-[13.5px] text-verified transition-colors hover:bg-verified/[0.12]"
            >
              Check one now
            </Link>
            <Link
              href="/protocol"
              className="rounded-xl border border-white/10 px-5 py-2.5 text-[13.5px] text-chrome transition-colors hover:border-white/25"
            >
              Read the spec
            </Link>
          </div>
        </Reveal>

        <Reveal delay={0.08}>
          <div className="overflow-hidden rounded-2xl border border-white/[0.09] bg-ink/70">
            <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-3">
              <span className="font-mono text-[11px] uppercase tracking-widest text-steel/70">
                Core asset · devnet
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-verified" />
                <span className="font-mono text-[11px] text-verified">confirmed</span>
              </span>
            </div>
            <dl className="divide-y divide-white/[0.05]">
              {FIELDS.map(([k, v, note]) => (
                <div key={k} className="group grid grid-cols-[minmax(0,110px)_1fr_auto] items-start gap-3 px-5 py-3">
                  <dt className="font-mono text-[11.5px] text-steel/70">{k}</dt>
                  <dd className="min-w-0">
                    <span className="block truncate font-mono text-[12px] text-chrome">{v}</span>
                    <span className="mt-0.5 block text-[11.5px] leading-snug text-steel/60">{note}</span>
                  </dd>
                  <button
                    type="button"
                    onClick={() => copy(v)}
                    aria-label={`Copy ${k}`}
                    className="rounded-md p-1.5 text-steel/40 opacity-0 transition-all hover:bg-white/[0.06] hover:text-chrome focus-visible:opacity-100 group-hover:opacity-100"
                  >
                    {copied === v ? <Check size={13} className="text-verified" /> : <Copy size={13} />}
                  </button>
                </div>
              ))}
            </dl>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Closing                                                             */
/* ------------------------------------------------------------------ */

export function Closing() {
  return (
    <section className="mx-auto max-w-6xl px-5 py-28 sm:px-8">
      <Reveal>
        <div className="relative overflow-hidden rounded-3xl border border-white/[0.09] bg-iron/60 px-8 py-16 text-center sm:px-14">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 -top-24 h-64"
            style={{
              background:
                "radial-gradient(ellipse 55% 100% at 50% 100%, rgba(255,95,31,0.20), transparent 70%)",
            }}
          />
          <h2 className="relative mx-auto max-w-[19ch] text-[clamp(2rem,5vw,3.3rem)] font-semibold leading-[1.03] tracking-[-0.035em] text-chrome">
            Most people fail the first run.
          </h2>
          <p className="relative mx-auto mt-6 max-w-[52ch] text-[16px] leading-relaxed text-steel">
            That is not a warning we hide in the terms. It is the reason the pass means
            something. Book a sitting, find out where you actually are, and take the result
            with you either way.
          </p>
          <div className="relative mt-9 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/run"
              className="rounded-xl bg-gradient-to-b from-[#FF7A3D] to-molten px-6 py-3 text-[14.5px] font-medium text-ink shadow-[0_10px_30px_-8px_rgba(255,95,31,0.55)]"
            >
              Sit a Proving Run
            </Link>
            <Link
              href="/tracks"
              className="rounded-xl border border-white/12 px-6 py-3 text-[14.5px] text-chrome transition-colors hover:border-white/25"
            >
              Prepare first
            </Link>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
