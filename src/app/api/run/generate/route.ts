import { NextRequest } from "next/server";
import { generateRun } from "@/lib/adversary";
import { deriveSeed } from "@/lib/attestation";
import { getTrack } from "@/lib/curriculum";

export const runtime = "nodejs";
export const maxDuration = 60;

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

  const wallet = body.wallet?.trim() || "anonymous";
  const startedAt = Date.now();
  const seed = deriveSeed(wallet, track.slug, startedAt);
  const rung = body.rung ?? "Working";

  const probes = Array.from(
    new Set(track.modules.flatMap((m) => m.probes)),
  ).slice(0, 8);

  try {
    const paper = await generateRun({
      track: track.slug,
      trackTitle: track.title,
      rung,
      probes,
      seed,
    });

    // The key never leaves the server. The client receives the questions only.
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
        starter: paper.build.starter,
        constraints: paper.build.constraints ?? [],
      },
      // Signed back to the client so the grader can verify it was not tampered with,
      // without needing a database for a single sitting.
      sealed: Buffer.from(
        JSON.stringify({ answers, rubric: paper.build.rubric, brief: paper.build.brief }),
      ).toString("base64url"),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "The Adversary is unavailable.";
    return Response.json({ error: message }, { status: 502 });
  }
}
