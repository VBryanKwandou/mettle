import type { Metadata } from "next";
import Link from "next/link";
import { bankContents, bankSize } from "@/lib/paper-bank";
import { getTrack } from "@/lib/curriculum";

export const metadata: Metadata = {
  title: "The question bank · Mettle",
  description:
    "Every written item and build task Mettle can set, with its key, its test cases and the marking rules. Nothing here was written or marked by a model.",
};

export default function BankPage() {
  const banks = bankContents();
  const totals = bankSize().reduce(
    (acc, b) => ({
      written: acc.written + b.written,
      build: acc.build + b.build,
      tests: acc.tests + b.tests,
    }),
    { written: 0, build: 0, tests: 0 },
  );

  return (
    <main className="mx-auto max-w-4xl px-5 py-16 sm:py-20">
      <h1 className="text-[clamp(30px,5vw,44px)] font-medium leading-[1.08] tracking-[-0.02em] text-chrome">
        The whole question bank, open
      </h1>
      <p className="mt-5 max-w-2xl text-[16px] leading-relaxed text-steel">
        A Mettle paper is drawn from the items below. They were written by hand and they live in
        one file in the repository, which means anyone can read them, argue with them, and check
        that the answer marked correct is the one that deserves to be. No model writes a paper and
        no model marks one: a written item is checked against a fixed index, and a build task is
        checked by running its test cases, once in the candidate&rsquo;s browser while they work
        and again on the server at submission.
      </p>

      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        {[
          ["Written items", totals.written],
          ["Build tasks", totals.build],
          ["Test cases", totals.tests],
        ].map(([label, n]) => (
          <div key={String(label)} className="rounded-2xl border border-white/[0.08] bg-iron/50 p-5">
            <div className="tnum font-mono text-[26px] text-chrome">{n}</div>
            <div className="mt-1 font-mono text-[11px] uppercase tracking-widest text-steel/60">
              {label}
            </div>
          </div>
        ))}
      </div>

      <p className="mt-6 font-mono text-[12px] leading-relaxed text-steel/60">
        Selection is seeded from the candidate&rsquo;s wallet, the track and the start time, so one
        sitting is reproducible and two candidates a minute apart do not see the same paper. The
        code that does it is{" "}
        <code className="text-chrome">src/lib/paper-bank.ts</code>; the marker is{" "}
        <code className="text-chrome">src/lib/grade-build.ts</code>.
      </p>

      <div className="mt-14 space-y-16">
        {banks.map((bank) => {
          const track = getTrack(bank.track);
          return (
            <section key={bank.track}>
              <h2 className="font-mono text-[11px] uppercase tracking-widest text-molten">
                {track?.title ?? bank.track}
              </h2>

              <ol className="mt-6 space-y-7">
                {bank.written.map((item, i) => (
                  <li key={item.id}>
                    <p className="text-[14.5px] leading-relaxed text-chrome">
                      <span className="font-mono text-[11.5px] text-steel/55">
                        {String(i + 1).padStart(2, "0")}
                      </span>{" "}
                      {item.prompt}
                    </p>
                    <ul className="mt-3 space-y-1.5">
                      {item.options.map((opt, oi) => (
                        <li
                          key={oi}
                          className={
                            oi === item.answer
                              ? "text-[13px] leading-relaxed text-verified"
                              : "text-[13px] leading-relaxed text-steel/70"
                          }
                        >
                          <span className="font-mono text-[11px]">
                            {String.fromCharCode(65 + oi)}
                          </span>{" "}
                          {opt}
                        </li>
                      ))}
                    </ul>
                    <p className="mt-2.5 text-[12.5px] leading-relaxed text-steel/60">
                      {item.why}
                    </p>
                  </li>
                ))}
              </ol>

              <div className="mt-8 space-y-6">
                {bank.build.map((task) => (
                  <div
                    key={task.id}
                    className="rounded-2xl border border-white/[0.08] bg-iron/40 p-6"
                  >
                    <h3 className="font-mono text-[11px] uppercase tracking-widest text-steel/60">
                      Build · {task.entry}
                    </h3>
                    <p className="mt-3 whitespace-pre-wrap text-[13.5px] leading-relaxed text-chrome/90">
                      {task.brief}
                    </p>
                    <ul className="mt-4 space-y-1.5">
                      {task.constraints.map((c, i) => (
                        <li key={i} className="text-[12.5px] leading-relaxed text-steel/75">
                          — {c}
                        </li>
                      ))}
                    </ul>
                    <ul className="mt-4 space-y-1">
                      {task.tests.map((t) => (
                        <li key={t.name} className="font-mono text-[11.5px] text-steel/60">
                          {t.name} → {JSON.stringify(t.expected)}
                        </li>
                      ))}
                    </ul>
                    <p className="mt-4 text-[12.5px] leading-relaxed text-steel/60">
                      {task.intent}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      <div className="mt-16 rounded-2xl border border-white/[0.08] bg-ink/60 p-6">
        <h2 className="font-mono text-[11px] uppercase tracking-widest text-steel/60">
          What a model is still used for
        </h2>
        <p className="mt-3 text-[13.5px] leading-relaxed text-steel">
          One thing: the cross-examination that follows a build task, where the Adversary asks a
          candidate to account for the code they just wrote. Those exchanges are recorded with the
          sitting for a human reviewer to read. They carry no weight in the score, so a score
          Mettle writes to chain never depends on a model being available, cheap or honest.
        </p>
        <Link
          href="/run"
          className="mt-5 inline-flex items-center gap-2 rounded-xl border border-white/10 px-5 py-2.5 text-[13.5px] text-chrome transition-colors hover:border-white/25"
        >
          Sit a run against these
        </Link>
      </div>
    </main>
  );
}
