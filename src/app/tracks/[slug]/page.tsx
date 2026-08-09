import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, MessageSquare } from "lucide-react";
import { TRACKS, getTrack } from "@/lib/curriculum";
import { Reveal } from "@/components/motion-primitives";
import { ModuleList } from "@/components/track-module-list";

export function generateStaticParams() {
  return TRACKS.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const t = getTrack(slug);
  if (!t) return { title: "Track not found" };
  return { title: t.title, description: t.premise };
}

export default async function TrackPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const track = getTrack(slug);
  if (!track) notFound();

  const lessons = track.modules.reduce((n, m) => n + m.lessons.length, 0);

  return (
    <div className="mx-auto max-w-5xl px-5 py-14 sm:px-8">
      <Reveal>
        <Link
          href="/tracks"
          className="font-mono text-[11.5px] uppercase tracking-widest text-steel/60 transition-colors hover:text-molten"
        >
          ← All tracks
        </Link>

        <div className="mt-6 flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-white/[0.05] px-2 py-0.5 font-mono text-[10.5px] uppercase tracking-widest text-steel">
            {track.discipline}
          </span>
          <span className="tnum font-mono text-[11px] text-steel/60">
            {track.modules.length} modules · {lessons} lessons · {track.hours}h
          </span>
        </div>

        <h1 className="mt-5 max-w-[20ch] text-[clamp(2rem,5vw,3rem)] font-semibold leading-[1.04] tracking-[-0.035em] text-chrome">
          {track.title}
        </h1>
        <p className="mt-4 text-[16px] text-steel">{track.tagline}</p>
        <p className="mt-6 max-w-[66ch] text-[15px] leading-relaxed text-steel/90">
          {track.premise}
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/run"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-b from-[#FF7A3D] to-molten px-5 py-2.5 text-[14px] font-medium text-ink"
          >
            Sit the run for this track
            <ArrowRight size={15} />
          </Link>
          <Link
            href={`/mentor?context=${encodeURIComponent(track.title)}`}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-5 py-2.5 text-[14px] text-chrome transition-colors hover:border-white/25"
          >
            <MessageSquare size={15} className="text-steel" />
            Work through it with the Adversary
          </Link>
        </div>

        <dl className="mt-10 grid max-w-lg grid-cols-3 gap-6 border-t border-white/[0.07] pt-6">
          <div>
            <dt className="tnum font-mono text-[20px] text-chrome">{track.runMinutes}m</dt>
            <dd className="mt-1 text-[12.5px] text-steel">run length</dd>
          </div>
          <div>
            <dt className="tnum font-mono text-[20px] text-chrome">
              {Math.round(track.firstPassRate * 100)}%
            </dt>
            <dd className="mt-1 text-[12.5px] text-steel">clear it first time</dd>
          </div>
          <div>
            <dt className="tnum font-mono text-[20px] text-chrome">{track.hours}h</dt>
            <dd className="mt-1 text-[12.5px] text-steel">of preparation</dd>
          </div>
        </dl>
      </Reveal>

      <ModuleList modules={track.modules} />
    </div>
  );
}
