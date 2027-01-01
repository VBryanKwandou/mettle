import { NextRequest } from "next/server";
import { groq, FALLBACKS, isTransient, PREP_SYSTEM } from "@/lib/adversary";

export const runtime = "nodejs";
export const maxDuration = 30;

type Msg = { role: "user" | "assistant"; content: string };

function streamOn(
  model: string,
  messages: Array<{ role: "system" | "user" | "assistant"; content: string }>,
) {
  return groq().chat.completions.create({
    model,
    temperature: 0.65,
    max_tokens: 700,
    stream: true,
    messages,
  });
}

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

  const chatMessages = [
    {
      role: "system" as const,
      content: body.context
        ? `${PREP_SYSTEM}\n\nThe candidate is working through: ${body.context}`
        : PREP_SYSTEM,
    },
    ...messages,
  ];

  try {
    // Same step-down as the run pipeline: a quota ceiling on the largest model
    // should slow the reply down, not end the conversation.
    let stream: Awaited<ReturnType<typeof streamOn>> | null = null;
    let lastError: unknown;

    for (const model of FALLBACKS) {
      try {
        stream = await streamOn(model, chatMessages);
        break;
      } catch (err) {
        lastError = err;
        // A quota ceiling or a retired model name should step down the chain.
        // Anything else is a real fault and belongs in the response.
        if (!isTransient(err)) throw err;
      }
    }
    if (!stream) throw lastError ?? new Error("No model accepted the request.");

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
