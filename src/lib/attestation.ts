import { createHash } from "node:crypto";

export type Rung = "Foundation" | "Working" | "Professional" | "Senior";

export type AttestationPayload = {
  candidate: string;
  track: string;
  rung: Rung;
  /** 0..1, weighted across written items, build task and defence. */
  score: number;
  seed: string;
  traceDigest: string;
  issuedAt: string;
};

/**
 * The seed is what makes a sitting unrepeatable. It is derived, never stored
 * before the run begins, so there is nothing to leak ahead of time.
 */
export function deriveSeed(wallet: string, track: string, startedAt: number) {
  return createHash("sha256")
    .update(`${wallet}:${track}:${startedAt}`)
    .digest("hex");
}

/**
 * A run's process record can be large and is kept off chain. Only this digest
 * is committed, which is enough for a candidate to prove later that the trace
 * an employer is shown is the one that was graded.
 */
export function digestTrace(trace: unknown) {
  return createHash("sha256").update(JSON.stringify(trace)).digest("hex");
}

export function rungFromScore(score: number): Rung {
  if (score >= 0.86) return "Senior";
  if (score >= 0.72) return "Professional";
  if (score >= 0.55) return "Working";
  return "Foundation";
}

export const PASS_MARK = 0.55;

/** Canonical byte ordering, so the signature can be recomputed by anyone. */
export function canonicalise(p: AttestationPayload) {
  return [
    p.candidate,
    p.track,
    p.rung,
    p.score.toFixed(4),
    p.seed,
    p.traceDigest,
    p.issuedAt,
  ].join("|");
}
