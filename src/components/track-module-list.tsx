"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ChevronDown } from "lucide-react";
import type { Module } from "@/lib/curriculum";
import { cn } from "@/lib/utils";

const KIND_LABEL: Record<string, string> = {
  concept: "Concept",
  drill: "Drill",
  teardown: "Teardown",
};

export function ModuleList({ modules }: { modules: Module[] }) {
  const [open, setOpen] = useState<string | null>(modules[0]?.id ?? null);

  return (
    <div className="mt-14">
      <h2 className="font-mono text-[11px] uppercase tracking-[0.2em] text-molten">
        Modules
      </h2>

      <div className="mt-5 divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.08] bg-iron/40">
        {modules.map((m, i) => {
          const isOpen = open === m.id;
          const minutes = m.lessons.reduce((n, l) => n + l.minutes, 0);

          return (
            <div key={m.id}>
              <button
                type="button"
                onClick={() => setOpen(isOpen ? null : m.id)}
                aria-expanded={isOpen}
                className="flex w-full items-center gap-4 px-6 py-5 text-left transition-colors hover:bg-white/[0.02]"
              >
                <span className="tnum font-mono text-[11.5px] text-steel/45">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15.5px] font-medium text-chrome">
                    {m.title}
                  </span>
                  <span className="mt-1 block truncate text-[12.5px] text-steel">
                    {m.premise}
                  </span>
                </span>
                <span className="hidden shrink-0 items-center gap-3 sm:flex">
                  <span className="rounded-md bg-white/[0.05] px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-steel/70">
                    {m.rung}
                  </span>
                  <span className="tnum font-mono text-[11px] text-steel/55">
                    {Math.round(minutes / 60)}h
                  </span>
                </span>
                <ChevronDown
                  size={16}
                  className={cn(
                    "shrink-0 text-steel/50 transition-transform duration-300",
                    isOpen && "rotate-180",
                  )}
                />
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="px-6 pb-6 pl-[3.4rem]">
                      <ol className="divide-y divide-white/[0.04] border-y border-white/[0.06]">
                        {m.lessons.map((l) => (
                          <li
                            key={l.id}
                            className="grid grid-cols-[1fr_auto] items-start gap-4 py-3"
                          >
                            <div>
                              <div className="flex flex-wrap items-baseline gap-2.5">
                                <span className="text-[13.5px] text-chrome">{l.title}</span>
                                <span className="font-mono text-[10px] uppercase tracking-wider text-molten/70">
                                  {KIND_LABEL[l.kind]}
                                </span>
                              </div>
                              <p className="mt-1 text-[12.5px] leading-snug text-steel/80">
                                {l.outcome}
                              </p>
                            </div>
                            <span className="tnum shrink-0 font-mono text-[11px] text-steel/50">
                              {l.minutes}m
                            </span>
                          </li>
                        ))}
                      </ol>

                      <div className="mt-5">
                        <h3 className="font-mono text-[10.5px] uppercase tracking-widest text-steel/55">
                          The run interrogates
                        </h3>
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {m.probes.map((p) => (
                            <span
                              key={p}
                              className="rounded-md border border-molten/20 bg-molten/[0.05] px-2.5 py-1 font-mono text-[11px] text-molten/90"
                            >
                              {p}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </div>
  );
}
