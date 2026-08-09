"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { ArrowUp, Loader2, Square } from "lucide-react";
import { cn } from "@/lib/utils";

type Msg = { role: "user" | "assistant"; content: string };

const OPENERS = [
  "I keep writing binary search wrong. Where is my reasoning breaking?",
  "Explain why my useEffect runs twice without telling me to remove StrictMode.",
  "I do not understand what a PDA bump actually is.",
  "My transaction fails with a signer error and I cannot see why.",
];

export function AdversaryChat() {
  const params = useSearchParams();
  const context = params.get("context") ?? undefined;

  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, streaming]);

  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || streaming) return;

    const next: Msg[] = [...messages, { role: "user", content: trimmed }];
    setMessages([...next, { role: "assistant", content: "" }]);
    setInput("");
    setStreaming(true);
    setError(null);

    const ctrl = new AbortController();
    abort.current = ctrl;

    try {
      const res = await fetch("/api/mentor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next, context }),
        signal: ctrl.signal,
      });

      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "The Adversary did not respond.");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let acc = "";

      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += decoder.decode(value, { stream: true });
        setMessages([...next, { role: "assistant", content: acc }]);
      }
    } catch (err) {
      if ((err as Error).name === "AbortError") {
        setMessages((m) => m.filter((x) => x.content !== ""));
      } else {
        setError(err instanceof Error ? err.message : "Something went wrong.");
        setMessages(next);
      }
    } finally {
      setStreaming(false);
      abort.current = null;
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-4rem)] max-w-3xl flex-col px-5 py-10 sm:px-8">
      <header>
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-molten">
          Preparation
        </p>
        <h1 className="mt-3 text-[clamp(1.8rem,4vw,2.5rem)] font-semibold leading-tight tracking-[-0.03em] text-chrome">
          The Adversary
        </h1>
        <p className="mt-4 max-w-[62ch] text-[15px] leading-relaxed text-steel">
          It will not write your solution. Ask for one and you get a question back that
          isolates the thing you have not understood yet. That is deliberate: an answer you
          did not derive is worth nothing to you in a run.
        </p>
        {context && (
          <p className="mt-3 inline-flex rounded-md border border-molten/20 bg-molten/[0.05] px-2.5 py-1 font-mono text-[11.5px] text-molten">
            Context: {context}
          </p>
        )}
      </header>

      <div className="mt-8 flex-1 space-y-5">
        {messages.length === 0 && (
          <div className="space-y-2.5">
            <p className="font-mono text-[11px] uppercase tracking-widest text-steel/55">
              Try one of these
            </p>
            {OPENERS.map((o) => (
              <button
                key={o}
                type="button"
                onClick={() => send(o)}
                className="block w-full rounded-xl border border-white/[0.07] bg-iron/40 p-3.5 text-left text-[13.5px] text-steel transition-colors hover:border-white/[0.18] hover:text-chrome"
              >
                {o}
              </button>
            ))}
          </div>
        )}

        {messages.map((m, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}
          >
            <div
              className={cn(
                "max-w-[85%] rounded-2xl px-4 py-3 text-[14px] leading-relaxed",
                m.role === "user"
                  ? "bg-white/[0.07] text-chrome"
                  : "border border-molten/15 bg-iron/50 text-chrome/92",
              )}
            >
              {m.content ? (
                <span className="whitespace-pre-wrap">{m.content}</span>
              ) : (
                <Loader2 size={14} className="animate-spin text-molten" />
              )}
            </div>
          </motion.div>
        ))}

        {error && (
          <p className="rounded-xl border border-fail/25 bg-fail/[0.06] p-3.5 text-[13px] text-fail">
            {error}
          </p>
        )}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="sticky bottom-4 mt-8"
      >
        <div className="flex items-end gap-2 rounded-2xl border border-white/[0.1] bg-ink/90 p-2 backdrop-blur-xl focus-within:border-molten/40">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send(input);
              }
            }}
            rows={1}
            placeholder="Describe what you tried and where it stopped making sense."
            className="max-h-40 min-h-[42px] flex-1 resize-none bg-transparent px-3 py-2.5 text-[14px] text-chrome outline-none placeholder:text-steel/50"
          />
          {streaming ? (
            <button
              type="button"
              onClick={() => abort.current?.abort()}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/12 text-steel transition-colors hover:text-chrome"
              aria-label="Stop"
            >
              <Square size={13} />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim()}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-b from-[#FF7A3D] to-molten text-ink disabled:opacity-35"
              aria-label="Send"
            >
              <ArrowUp size={16} />
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
