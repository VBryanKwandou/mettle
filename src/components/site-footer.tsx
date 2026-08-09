import Link from "next/link";
import { Mark, Wordmark } from "./mark";

const COLUMNS = [
  {
    heading: "Assessment",
    links: [
      { href: "/tracks", label: "Tracks" },
      { href: "/run", label: "Proving Run" },
      { href: "/mentor", label: "The Adversary" },
      { href: "/pricing", label: "Pricing" },
    ],
  },
  {
    heading: "Employers",
    links: [
      { href: "/verify", label: "Verify an attestation" },
      { href: "/protocol", label: "Protocol spec" },
      { href: "/protocol#registry", label: "Issuer registry" },
    ],
  },
  {
    heading: "Project",
    links: [
      { href: "https://github.com/bryankwandou/mettle", label: "Source" },
      { href: "https://explorer.solana.com/?cluster=devnet", label: "Solana explorer" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="mt-28 border-t border-white/[0.07]">
      <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
        <div className="grid gap-10 md:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div>
            <span className="inline-flex items-center gap-2.5">
              <Mark size={24} />
              <Wordmark />
            </span>
            <p className="mt-4 max-w-xs text-[13.5px] leading-relaxed text-steel">
              A credential is only worth the difficulty of obtaining it. We keep ours
              difficult, and we hand the result to the person who earned it.
            </p>
            <p className="mt-5 font-mono text-[11px] uppercase tracking-widest text-steel/60">
              Solana devnet
            </p>
          </div>

          {COLUMNS.map((col) => (
            <div key={col.heading}>
              <h3 className="font-mono text-[11px] uppercase tracking-widest text-steel/60">
                {col.heading}
              </h3>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      className="text-[13.5px] text-steel transition-colors hover:text-chrome"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-white/[0.06] pt-6 text-[12.5px] text-steel/70 sm:flex-row sm:items-center sm:justify-between">
          <p>Mettle. Built for the Solana ecosystem.</p>
          <p className="font-mono text-[11.5px]">
            Attestations are issued on devnet and carry no monetary value.
          </p>
        </div>
      </div>
    </footer>
  );
}
