import { NextRequest } from "next/server";
import { groq, MODEL, PREP_SYSTEM } from "@/lib/adversary";

export const runtime = "nodejs";
export const maxDuration = 30;

type Msg = { role: "user" | "assistant"; content: string };

export async function POST(req: NextRequest) {
  let body: { messages?: Msg[]; context?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Malformed request body." }, { status: 400 });
  }

  const messages = (body.messages ?? []).slice(-14);
  if (messages.length === 0) {
    return Response.json({ error: "No messages supplied." }, { status: 400 });
  }

  try {
    const stream = await groq().chat.completions.create({
      model: MODEL,
      temperature: 0.65,
      max_tokens: 700,
      stream: true,
      messages: [
        {
          role: "system",
          content: body.context
            ? `${PREP_SYSTEM}\n\nThe candidate is working through: ${body.context}`
            : PREP_SYSTEM,
        },
        ...messages,
      ],
    });

    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            const token = chunk.choices[0]?.delta?.content;
            if (token) controller.enqueue(encoder.encode(token));
          }
        } catch {
          controller.enqueue(encoder.encode("\n\n[The connection dropped mid-reply.]"));
        } finally {
          controller.close();
        }
      },
    });

    return new Response(readable, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown failure.";
    return Response.json({ error: message }, { status: 500 });
  }
}
