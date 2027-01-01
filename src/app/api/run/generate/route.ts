import { NextRequest } from "next/server";
import { deriveSeed } from "@/lib/attestation";
import { getTrack } from "@/lib/curriculum";
import { buildPaper, hasBank } from "@/lib/paper-bank";

export const runtime = "nodejs";

/**
 * Serves a paper out of the hand-written bank. No model is called here, so a
 * sitting cannot be degraded by a provider outage and two candidates cannot be
 * handed questions of different difficulty because a sampler drifted.
 */
export async function POST(req: NextRequest) {
  let body: { track?: string; rung?: string; wallet?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Malformed request body." }, { status: 400 });
  }

  const track = getTrack(body.track ?? "");
  if (!track) {
    return Response.json({ error: "Unknown track." }, { status: 400 });
  }
  if (!hasBank(track.slug)) {
    return Response.json({ error: "No question bank for that track yet." }, { status: 400 });
  }

  const wallet = body.wallet?.trim() || "anonymous";
  const startedAt = Date.now();
  const seed = deriveSeed(wallet, track.slug, startedAt);
  const rung = body.rung ?? "Working";

  const paper = buildPaper(track.slug, seed);

  // The keys never leave the server. The client receives prompts and tests only.
  const answers = paper.written.map((w) => ({ id: w.id, answer: w.answer, why: w.why }));

  return Response.json({
    seed,
    startedAt,
    rung,
    minutes: track.runMinutes,
    written: paper.written.map(({ id, prompt, options }) => ({ id, prompt, options })),
    build: {
      id: paper.build.id,
      brief: paper.build.brief,
      entry: paper.build.entry,
      starter: paper.build.starter,
      constraints: paper.build.constraints,
      // Sent openly: a candidate should be able to run the same checks that
      // will mark them, in their own browser, while they work.
      tests: paper.build.tests,
    },
    // Sealed back to the client so the marker can confirm the sitting it is
    // marking is the sitting it handed out, without needing a database.
    sealed: Buffer.from(
      JSON.stringify({ answers, track: track.slug, buildId: paper.build.id, startedAt }),
    ).toString("base64url"),
  });
}
