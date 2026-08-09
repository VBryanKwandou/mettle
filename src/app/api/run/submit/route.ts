import { NextRequest } from "next/server";
import { gradeSubmission } from "@/lib/adversary";
import {
  digestTrace,
  rungFromScore,
  PASS_MARK,
  type AttestationPayload,
} from "@/lib/attestation";
import { mintAttestation, issuerAddress } from "@/lib/solana-server";
import { getTrack } from "@/lib/curriculum";

export const runtime = "nodejs";
export const maxDuration = 120;

type Sealed = {
  answers: Array<{ id: string; answer: number; why: string }>;
  rubric: string[];
  brief: string;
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

  /* ---- build + defence: graded by the Adversary ---- */
  let buildScore = 0;
  let defenceScore = 0;
  let notes: string[] = [];
  let verdict = "";

  try {
    const graded = await gradeSubmission({
      brief: sealed.brief,
      rubric: sealed.rubric ?? [],
      submission: (body.submission ?? "").slice(0, 12000),
      defence: body.defence ?? [],
    });
    buildScore = graded.buildScore;
    defenceScore = graded.defenceScore;
    notes = graded.notes;
    verdict = graded.verdict;
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "Grading failed." },
      { status: 502 },
    );
  }

  // The defence carries the most weight on purpose. A correct file you cannot
  // account for is the exact failure mode this platform exists to catch.
  const score = Number(
    (writtenScore * 0.25 + buildScore * 0.3 + defenceScore * 0.45).toFixed(4),
  );
  const passed = score >= PASS_MARK;
  const rung = rungFromScore(score);
  const traceDigest = digestTrace(body.trace ?? {});

  const result = {
    score,
    passed,
    rung,
    breakdown: { written: writtenScore, build: buildScore, defence: defenceScore },
    marks: marks.map((m) => ({ id: m.id, correct: m.correct, why: m.why })),
    notes,
    verdict,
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
    const origin = new URL(req.url).origin;
    const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
    const metadataUri = `${origin}/api/metadata?d=${encoded}`;
    const minted = await mintAttestation(payload, metadataUri);
    result.attestation = { ...payload, ...minted, metadataUri };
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
