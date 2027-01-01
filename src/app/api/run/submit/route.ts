import { NextRequest } from "next/server";
import {
  digestTrace,
  rungFromScore,
  PASS_MARK,
  type AttestationPayload,
} from "@/lib/attestation";
import { mintAttestation, issuerAddress } from "@/lib/solana-server";
import { getTrack } from "@/lib/curriculum";
import { findBuildTask } from "@/lib/paper-bank";
import { gradeBuild } from "@/lib/grade-build";

export const runtime = "nodejs";
export const maxDuration = 60;

type Sealed = {
  answers: Array<{ id: string; answer: number; why: string }>;
  track: string;
  buildId: string;
  startedAt: number;
};

export async function POST(req: NextRequest) {
  let body: {
    track?: string;
    wallet?: string;
    seed?: string;
    sealed?: string;
    written?: Record<string, number>;
    submission?: string;
    defence?: Array<{ q: string; a: string }>;
    trace?: unknown;
    mint?: boolean;
  };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Malformed request body." }, { status: 400 });
  }

  const track = getTrack(body.track ?? "");
  if (!track) return Response.json({ error: "Unknown track." }, { status: 400 });
  if (!body.sealed) return Response.json({ error: "Missing paper seal." }, { status: 400 });

  let sealed: Sealed;
  try {
    sealed = JSON.parse(Buffer.from(body.sealed, "base64url").toString("utf8"));
  } catch {
    return Response.json({ error: "The paper seal is unreadable." }, { status: 400 });
  }
  if (sealed.track !== track.slug) {
    return Response.json({ error: "That seal belongs to a different track." }, { status: 400 });
  }

  /* ---- written items: exact, no partial credit ---- */
  const chosen = body.written ?? {};
  const marks = sealed.answers.map((a) => ({
    id: a.id,
    correct: chosen[a.id] === a.answer,
    why: a.why,
  }));
  const writtenScore = marks.length
    ? marks.filter((m) => m.correct).length / marks.length
    : 0;

  /* ---- build task: run the same tests the candidate could see ---- */
  const task = findBuildTask(track.slug, sealed.buildId);
  if (!task) {
    return Response.json({ error: "That build task is no longer in the bank." }, { status: 400 });
  }

  const verdict = gradeBuild(task, (body.submission ?? "").slice(0, 20000));
  const buildScore = verdict.score;

  const score = Number((writtenScore * 0.35 + buildScore * 0.65).toFixed(4));
  const passed = score >= PASS_MARK;
  const rung = rungFromScore(score);
  const traceDigest = digestTrace(body.trace ?? {});

  const result = {
    score,
    passed,
    rung,
    breakdown: { written: writtenScore, build: buildScore },
    marks: marks.map((m) => ({ id: m.id, correct: m.correct, why: m.why })),
    build: {
      entry: task.entry,
      intent: task.intent,
      compileError: verdict.compileError,
      mutatedInput: verdict.mutatedInput,
      results: verdict.results,
    },
    // Kept with the sitting so a reviewer can read how the candidate accounted
    // for their work. It carries no weight in the score: nothing here is marked
    // by a model.
    defence: body.defence ?? [],
    traceDigest,
    attestation: null as null | Record<string, unknown>,
    mintError: null as null | string,
  };

  if (!passed || body.mint === false) return Response.json(result);

  const wallet = body.wallet?.trim();
  if (!wallet) {
    result.mintError = "No wallet address supplied, so nothing was minted.";
    return Response.json(result);
  }

  const payload: AttestationPayload = {
    candidate: wallet,
    track: track.slug,
    rung,
    score,
    seed: body.seed ?? "",
    traceDigest,
    issuedAt: new Date().toISOString(),
  };

  try {
    const minted = await mintAttestation(payload, new URL(req.url).origin);
    result.attestation = { ...payload, ...minted };
  } catch (err) {
    result.mintError =
      err instanceof Error
        ? err.message
        : "The attestation could not be written to devnet.";
    result.attestation = { ...payload, issuer: safeIssuer() };
  }

  return Response.json(result);
}

function safeIssuer() {
  try {
    return issuerAddress();
  } catch {
    return null;
  }
}
