import { NextRequest } from "next/server";
import { groq, MODEL, DEFENCE_SYSTEM } from "@/lib/adversary";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(req: NextRequest) {
  let body: {
    brief?: string;
    submission?: string;
    exchanges?: Array<{ q: string; a: string }>;
  };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Malformed request body." }, { status: 400 });
  }

  const submission = (body.submission ?? "").slice(0, 8000);
  if (!submission.trim()) {
    return Response.json({ error: "Nothing was submitted to defend." }, { status: 400 });
  }

  const prior = (body.exchanges ?? [])
    .map((e, i) => `Q${i + 1}: ${e.q}\nA${i + 1}: ${e.a}`)
    .join("\n\n");

  try {
    const res = await groq().chat.completions.create({
      model: MODEL,
      temperature: 0.8,
      max_tokens: 180,
      messages: [
        { role: "system", content: DEFENCE_SYSTEM },
        {
          role: "user",
          content: `BRIEF:\n${body.brief ?? "(not supplied)"}\n\nSUBMISSION:\n${submission}\n\n${
            prior ? `EXCHANGES SO FAR:\n${prior}\n\n` : ""
          }Ask the next question.`,
        },
      ],
    });

    const question = res.choices[0]?.message?.content?.trim();
    if (!question) {
      return Response.json({ error: "The Adversary returned nothing." }, { status: 502 });
    }
    return Response.json({ question });
  } catch (err) {
    const message = err instanceof Error ? err.message : "The Adversary is unavailable.";
    return Response.json({ error: message }, { status: 502 });
  }
}
