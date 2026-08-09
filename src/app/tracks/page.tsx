import type { Metadata } from "next";
import Link from "next/link";
import { TRACKS, trackStats } from "@/lib/curriculum";
import { Reveal, StaggerGroup, StaggerItem } from "@/components/motion-primitives";

export const metadata: Metadata = {
  title: "Tracks",
  description:
    "Six disciplines, from a first variable to the judgement calls that separate a senior engineer from a fast one. Free to work through; the credential is earned separately.",
};

export default function TracksPage() {
  const s = trackStats();

  return (
    <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
      <Reveal>
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-molten">
          Preparation
        </p>
        <h1 className="mt-4 max-w-[20ch] text-[clamp(2rem,5vw,3.2rem)] font-semibold leading-[1.03] tracking-[-0.035em] text-chrome">
          Material worth the hours it takes.
        </h1>
        <p className="mt-5 max-w-[64ch] text-[15.5px] leading-relaxed text-steel">
          Six tracks, {s.modules} modules, {s.lessons} lessons, around {s.hours} hours of
          work if you do the drills rather than skim them. Nothing here issues a
          certificate. It exists so that when you sit a Proving Run you are drawing on
          something you built rather than something you looked up.
        </p>
      </Reveal>

      <StaggerGroup className="mt-14 space-y-4">
        {TRACKS.map((t) => (
          <StaggerItem key={t.slug}>
            <Link
              href={`/tracks/${t.slug}`}
              className="group grid gap-6 rounded-2xl border border-white/[0.08] bg-iron/50 p-7 transition-colors hover:border-white/[0.18] md:grid-cols-[1.4fr_1fr]"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-white/[0.05] px-2 py-0.5 font-mono text-[10.5px] uppercase tracking-widest text-steel">
                    {t.discipline}
                  </span>
                  <span className="tnum font-mono text-[11px] text-steel/60">
                    {t.hours}h · run {t.runMinutes}m
                  </span>
                </div>
                <h2 className="mt-4 text-[21px] font-medium leading-snug tracking-[-0.02em] text-chrome group-hover:text-chrome">
                  {t.title}
                </h2>
                <p className="mt-2 text-[14px] text-steel">{t.tagline}</p>
                <p className="mt-4 max-w-[58ch] text-[13.5px] leading-relaxed text-steel/85">
                  {t.premise}
                </p>
              </div>

              <div className="md:border-l md:border-white/[0.06] md:pl-6">
                <h3 className="font-mono text-[10.5px] uppercase tracking-widest text-steel/55">
                  Modules
                </h3>
                <ol className="mt-3 space-y-1.5">
                  {t.modules.map((m, i) => (
                    <li key={m.id} className="flex items-baseline gap-2.5">
                      <span className="tnum font-mono text-[10.5px] text-steel/45">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className="text-[13px] text-steel">{m.title}</span>
                      <span className="ml-auto font-mono text-[10px] uppercase tracking-wider text-steel/40">
                        {m.rung}
                      </span>
                    </li>
                  ))}
                </ol>
                <div className="mt-5 flex items-baseline justify-between border-t border-white/[0.06] pt-3">
                  <span className="font-mono text-[10.5px] uppercase tracking-wider text-steel/55">
                    First-pass rate
                  </span>
                  <span className="tnum font-mono text-[13px] text-chrome">
                    {Math.round(t.firstPassRate * 100)}%
                  </span>
                </div>
              </div>
            </Link>
          </StaggerItem>
        ))}
      </StaggerGroup>
    </div>
  );
}
