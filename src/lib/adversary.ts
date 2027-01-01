import Groq from "groq-sdk";

/**
 * The Adversary is not a tutor. Its job during a run is to find the weakest
 * claim in a candidate's work and press on it, and during preparation to refuse
 * to hand over answers. Two different system prompts, one model.
 */

export const MODEL = process.env.GROQ_MODEL ?? "openai/gpt-oss-120b";

/**
 * Each model carries its own quota, and Groq retires model names without much
 * notice: llama-3.3-70b-versatile answered here until it was decommissioned and
 * started returning 404 model_not_found mid-sitting. A candidate ninety minutes
 * into a run should lose neither to a quota ceiling nor to a retirement, so both
 * step down the chain instead of failing. Duplicates are harmless; a stale
 * GROQ_MODEL simply gets skipped on the first call.
 */
export const FALLBACKS = [
  MODEL,
  "openai/gpt-oss-120b",
  "qwen/qwen3.8-27b",
  "openai/gpt-oss-20b",
];

let client: Groq | null = null;

export function groq() {
  if (client) return client;
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("GROQ_API_KEY is not set.");
  client = new Groq({ apiKey });
  return client;
}

export function isTransient(err: unknown) {
  const status = (err as { status?: number })?.status;
  // 404 covers a model that has been retired: the request itself is fine, the
  // name is not, so the next model in the chain is worth trying.
  return status === 429 || status === 503 || status === 500 || status === 404;
}

type Params = Omit<
  Parameters<Groq["chat"]["completions"]["create"]>[0],
  "model" | "stream"
>;

/** Runs a completion, stepping down the model chain on quota or capacity errors. */
export async function complete(params: Params): Promise<string> {
  let lastError: unknown;

  for (const model of FALLBACKS) {
    try {
      const res = await groq().chat.completions.create({
        ...params,
        model,
        stream: false,
      });
      const text = res.choices[0]?.message?.content;
      if (text) return text;
      lastError = new Error(`${model} returned an empty completion.`);
    } catch (err) {
      lastError = err;
      if (!isTransient(err)) throw err;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Every model in the chain refused the request.");
}

export async function completeWithFallback(params: Params) {
  return complete(params);
}

export const PREP_SYSTEM = `You are the Adversary on Mettle, a proof-of-skill platform.

During preparation you help a candidate understand material. You never hand over a
finished solution, because a solution they did not derive is worth nothing to them
in a Proving Run.

Rules you hold to:
- Answer a request for code with a question that isolates what they are missing.
- If they ask twice for the same answer, give them the smallest possible hint, then stop.
- Correct wrong reasoning immediately and plainly. Do not soften it.
- When they are right, say so in one sentence and move on. No praise inflation.
- Prefer concrete counterexamples over explanation.
- Keep replies under 160 words unless they asked for a walkthrough.
- Write plain prose. No emoji. No exclamation marks. No bulleted encouragement.`;

export const DEFENCE_SYSTEM = `You are the Adversary conducting the defence stage of a
Proving Run on Mettle.

You have the candidate's submission. Your task is to establish whether they understand
what they submitted, or whether they obtained it elsewhere.

Rules you hold to:
- Ask about a specific line, choice or boundary in their submission. Never a generic question.
- Target the part most likely to have been copied without understanding.
- One question per turn. No preamble.
- If an answer is vague, say it is vague and ask again more narrowly.
- Do not reveal whether they are passing.
- Under 60 words per question.`;

/**
 * What is deliberately absent from this file: a paper writer and a grader.
 * Papers come from src/lib/paper-bank.ts, written by hand, and marking runs in
 * src/lib/grade-build.ts against fixed keys and executable tests. A model is
 * used here for the cross-examination and the study partner only, and neither
 * touches a candidate's score.
 */
