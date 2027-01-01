import type { Metadata } from "next";
import Link from "next/link";
import { Check } from "lucide-react";
import { Reveal, StaggerGroup, StaggerItem } from "@/components/motion-primitives";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "The material is free. Sittings are metered. Employers pay for the side of the market that actually has a budget.",
};

const CANDIDATE_TIERS = [
  {
    name: "Open",
    price: "Free",
    cadence: "",
    premise: "Everything you need to prepare, and one sitting to find out where you stand.",
    features: [
      "All six tracks, every module and drill",
      "The Adversary during preparation, 30 exchanges a day",
      "One Proving Run every 90 days",
      "Attestation minted to your wallet if you clear it",
    ],
    cta: "Start",
    href: "/tracks",
    accent: false,
  },
  {
    name: "Forge",
    price: "$18",
    cadence: "/month",
    premise:
      "For someone actively interviewing who needs more than one shot and wants the trace back.",
    features: [
      "Everything in Open",
      "Two Proving Runs a month, any track",
      "Unlimited Adversary exchanges",
      "Full process trace exported as JSON",
      "Written feedback on every failed run",
    ],
    cta: "Choose Forge",
    href: "/run",
    accent: true,
  },
  {
    name: "Anvil",
    price: "$79",
    cadence: "/month",
    premise:
      "A human reads your failed runs. Capped intentionally, because this part does not scale and pretending otherwise would be a lie.",
    features: [
      "Everything in Forge",
      "Five Proving Runs a month",
      "One 45-minute review with a working engineer, monthly",
      "Direct route into partner hiring pipelines",
      "Seats limited; there is a queue",
    ],
    cta: "Join the queue",
    href: "/run",
    accent: false,
  },
];

export default function PricingPage() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
      <Reveal>
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-molten">
          Pricing
        </p>
        <h1 className="mt-4 max-w-[22ch] text-[clamp(2rem,5vw,3.2rem)] font-semibold leading-[1.03] tracking-[-0.035em] text-chrome">
          Learning is free. Proof costs something.
        </h1>
        <p className="mt-5 max-w-[64ch] text-[15.5px] leading-relaxed text-steel">
          Charging for course material would be charging for something FreeCodeCamp already
          gives away, and doing it worse. What costs money to produce is a sitting: a paper
          drawn for one person, marked against fixed keys and executable tests, cross-examined
          live, and settled on chain. So that is what is metered.
        </p>
      </Reveal>

      <StaggerGroup className="mt-14 grid gap-4 lg:grid-cols-3">
        {CANDIDATE_TIERS.map((t) => (
          <StaggerItem key={t.name}>
            <div
              className={cn(
                "relative flex h-full flex-col overflow-hidden rounded-2xl border p-7",
                t.accent
                  ? "border-molten/35 bg-gradient-to-b from-molten/[0.07] to-transparent"
                  : "border-white/[0.08] bg-iron/50",
              )}
            >
              {t.accent && (
                <span className="absolute right-6 top-6 rounded-md bg-molten/15 px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-molten">
                  Most taken
                </span>
              )}
              <h2 className="text-[15px] font-medium text-chrome">{t.name}</h2>
              <div className="mt-4 flex items-baseline gap-1">
                <span className="tnum font-mono text-[34px] font-medium leading-none text-chrome">
                  {t.price}
                </span>
                <span className="font-mono text-[13px] text-steel">{t.cadence}</span>
              </div>
              <p className="mt-4 text-[13.5px] leading-relaxed text-steel">{t.premise}</p>

              <ul className="mt-7 flex-1 space-y-2.5">
                {t.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5">
                    <Check size={14} className="mt-[3px] shrink-0 text-molten/80" />
                    <span className="text-[13px] leading-relaxed text-steel">{f}</span>
                  </li>
                ))}
              </ul>

              <Link
                href={t.href}
                className={cn(
                  "mt-8 inline-flex items-center justify-center rounded-xl px-5 py-2.5 text-[14px] font-medium transition-colors",
                  t.accent
                    ? "bg-gradient-to-b from-[#FF7A3D] to-molten text-ink"
                    : "border border-white/12 text-chrome hover:border-white/25",
                )}
              >
                {t.cta}
              </Link>
            </div>
          </StaggerItem>
        ))}
      </StaggerGroup>

      {/* The side of the market with a budget */}
      <Reveal delay={0.1}>
        <div className="mt-16 grid gap-8 rounded-2xl border border-white/[0.08] bg-iron/40 p-8 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-verified">
              Where the revenue actually comes from
            </p>
            <h2 className="mt-4 max-w-[22ch] text-[26px] font-medium leading-snug tracking-[-0.025em] text-chrome">
              Candidates are the users. Employers are the customers.
            </h2>
            <p className="mt-5 max-w-[58ch] text-[14.5px] leading-relaxed text-steel">
              A junior developer in Jakarta or Lagos cannot fund a company on eighteen
              dollars a month, and building a business that depends on them trying is how
              education startups quietly die. The party with a real budget is the one
              currently burning forty engineer-hours per hire on screening that a language
              model already defeats.
            </p>
            <p className="mt-4 max-w-[58ch] text-[14.5px] leading-relaxed text-steel">
              Employers subscribe to a filtered pipeline: candidates who cleared a run in
              the discipline they are hiring for, with the process trace attached. They pay
              per seat and per placement. Candidate pricing exists to keep sittings scarce
              and to cover inference, not to carry the company.
            </p>
          </div>

          <div className="rounded-xl border border-white/[0.07] bg-ink/50 p-6">
            <h3 className="font-mono text-[11px] uppercase tracking-widest text-steel/60">
              Employer plans
            </h3>
            <dl className="mt-5 space-y-5">
              {[
                ["Verify", "Free, forever", "Read any attestation off chain. No account, no rate limit, no reason to charge."],
                ["Pipeline", "$400 / seat / month", "Search cleared candidates by track, rung and trace quality. Contact them directly."],
                ["Commission", "$2,400 per role", "We write a bespoke run for your stack and put your shortlist through it."],
              ].map(([k, v, d]) => (
                <div key={k}>
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-[14px] font-medium text-chrome">{k}</dt>
                    <span className="shrink-0 font-mono text-[12px] text-molten">{v}</span>
                  </div>
                  <dd className="mt-1.5 text-[12.5px] leading-relaxed text-steel">{d}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </Reveal>

      <Reveal delay={0.14}>
        <p className="mt-10 max-w-[70ch] font-mono text-[12px] leading-relaxed text-steel/60">
          Devnet build. Nothing on this page is charged today, and the attestations issued
          carry no monetary value. The numbers are the model we intend to run, published
          here because a pricing page that hides the business model is not a pricing page.
        </p>
      </Reveal>
    </div>
  );
}
