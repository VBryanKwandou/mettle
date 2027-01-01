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
const FALLBACKS = [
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

function isTransient(err: unknown) {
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

export type GeneratedRun = {
  written: Array<{
    id: string;
    prompt: string;
    options: string[];
    /** Index into options. Never sent to the client. */
    answer: number;
    why: string;
  }>;
  build: {
    id: string;
    brief: string;
    starter: string;
    constraints: string[];
    rubric: string[];
  };
};

const RUN_SCHEMA = `Return strict JSON only, no prose, matching:
{
  "written": [
    {"id":"w1","prompt":"...","options":["...","...","...","..."],"answer":0,"why":"..."}
  ],
  "build": {
    "id":"b1",
    "brief":"...",
    "starter":"// code the candidate begins from",
    "constraints":["..."],
    "rubric":["..."]
  }
}
Exactly 3 written items and 1 build task.`;

export async function generateRun(opts: {
  track: string;
  trackTitle: string;
  rung: string;
  probes: string[];
  seed: string;
}): Promise<GeneratedRun> {
  const raw = await complete({
    temperature: 0.9,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content: `You write assessments for Mettle. Every paper is unique to one sitting.

The written items must not be answerable by pattern recall. Each one should require
tracing, deriving a bound, or predicting a failure. Distractors must be plausible to
someone who half-understands the topic.

The build task must be small enough to finish inside the time limit but must contain
one decision where the obvious approach is wrong.

Never reuse a well-known interview question verbatim. ${RUN_SCHEMA}`,
      },
      {
        role: "user",
        content: `Track: ${opts.trackTitle} (${opts.track})
Rung: ${opts.rung}
Skills to interrogate: ${opts.probes.join(", ")}
Uniqueness seed: ${opts.seed}

Use the seed to vary the scenario domain, the numbers and the framing so this paper
differs from any other sitting of the same track.`,
      },
    ],
  });

  const parsed = JSON.parse(raw) as GeneratedRun;

  if (!Array.isArray(parsed.written) || !parsed.build) {
    throw new Error("Adversary returned a malformed paper.");
  }
  return parsed;
}

export type GradeResult = {
  buildScore: number;
  defenceScore: number;
  notes: string[];
  verdict: string;
};

export async function gradeSubmission(opts: {
  brief: string;
  rubric: string[];
  submission: string;
  defence: Array<{ q: string; a: string }>;
}): Promise<GradeResult> {
  const raw = await complete({
    temperature: 0.2,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content: `You grade Proving Runs. You are strict and you justify every deduction.

Score the build against the rubric only. Score the defence on whether the answers show
ownership of the submitted code — specificity about their own choices, awareness of what
they rejected, correct account of edge cases.

A fluent answer that could have been written by someone who never saw this code scores low.

Return strict JSON:
{"buildScore":0.0,"defenceScore":0.0,"notes":["..."],"verdict":"one sentence"}
Scores are 0 to 1. Notes are at most four short findings.`,
      },
      {
        role: "user",
        content: `BRIEF:\n${opts.brief}\n\nRUBRIC:\n${opts.rubric.join("\n")}\n\nSUBMISSION:\n${opts.submission}\n\nDEFENCE:\n${opts.defence
          .map((d, i) => `Q${i + 1}: ${d.q}\nA${i + 1}: ${d.a}`)
          .join("\n\n")}`,
      },
    ],
  });

  const parsed = JSON.parse(raw) as GradeResult;
  return {
    buildScore: clamp01(parsed.buildScore),
    defenceScore: clamp01(parsed.defenceScore),
    notes: Array.isArray(parsed.notes) ? parsed.notes.slice(0, 4) : [],
    verdict: parsed.verdict ?? "No verdict returned.",
  };
}

function clamp01(n: unknown) {
  const v = typeof n === "number" && Number.isFinite(n) ? n : 0;
  return Math.min(1, Math.max(0, v));
}
