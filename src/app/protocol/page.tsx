import type { Metadata } from "next";
import { Reveal } from "@/components/motion-primitives";

export const metadata: Metadata = {
  title: "Protocol",
  description:
    "How a Mettle attestation is constructed, signed and verified, written so that a third party could reimplement the checks without our cooperation.",
};

const SECTIONS = [
  {
    id: "seed",
    heading: "Paper derivation",
    body: [
      "A sitting is identified by a seed, computed as sha256(wallet ‖ track ‖ started_at). The seed is derived at the moment the candidate begins and is not stored anywhere before that, so there is no bank of questions to leak and no advantage in sitting later in the day.",
      "The seed is passed to the generating model as a variation instruction. It changes the scenario domain, the numeric values and the framing while holding the interrogated skills constant. Two candidates on the same track at the same rung meet the same probes through different problems.",
    ],
    code: `seed = sha256(wallet ‖ track ‖ started_at)
probes = union(module.probes for module in track)
paper = adversary(track, rung, probes, seed)`,
  },
  {
    id: "trace",
    heading: "Process record",
    body: [
      "The editor records event kind, timing and magnitude. It does not record the text of what was typed. That is a deliberate ceiling on how invasive this can become: the platform can tell that a solution was assembled in six bursts over forty minutes rather than pasted in one, without ever holding the candidate's keystrokes.",
      "Focus changes are logged and never blocked. Blocking tab switches is theatre — anyone determined enough uses a second device. Recording the switch and weighing it is honest and harder to defeat.",
    ],
    code: `{
  durationMs, eventCount, editCount,
  pasteCount, pastedChars, typedChars,
  pasteRatio, focusLosses, bursts, medianGapMs
}`,
  },
  {
    id: "score",
    heading: "Scoring",
    body: [
      "Written items are marked against a key fixed before the paper was handed out, with no partial credit. The build task is marked by running its test cases: in a worker in the candidate's own browser while they work, and again on the server at submission, in a context with no network, no filesystem and no timers. A task that also forbids mutating its input is checked for that separately, by snapshotting the arguments and comparing them after the call.",
      "Nothing in the score passes through a language model. Two candidates who submit the same code get the same mark, this week and next year, whether or not any provider is up. The Adversary still cross-examines a submission afterwards and those exchanges are kept with the sitting for a human reviewer, but they carry no weight, because a score that moves with a sampler's temperature is not a score.",
    ],
    code: `score = 0.35·written + 0.65·build
pass  = score ≥ 0.55
rung  = Senior       if score ≥ 0.86
        Professional if score ≥ 0.72
        Working      if score ≥ 0.55
        Foundation   otherwise`,
  },
  {
    id: "attest",
    heading: "Attestation",
    body: [
      "A cleared run mints a Metaplex Core asset addressed to the candidate's wallet on Solana. Core rather than Bubblegum: one account per asset, no merkle tree to fund or maintain, and roughly 0.003 SOL per mint. At the volumes an assessment business reaches, the compression saving is not worth the operational weight of a tree that can never be closed.",
      "The metadata URI is stateless. The payload is base64url encoded into the URL rather than stored in a database, so no database failure can orphan an asset we already minted.",
    ],
    code: `canonical = candidate|track|rung|score|seed|traceDigest|issuedAt
issuerSig = ed25519.sign(issuerKey, canonical)
asset     = mplCore.create({ owner: candidate, uri: metadataUri })`,
  },
  {
    id: "registry",
    heading: "Verification",
    body: [
      "Two checks, both runnable by anyone with an RPC endpoint. First, the asset exists on the cluster and is owned by the address named in the payload. Second, the issuer signature over the canonical string verifies against the published issuer key.",
      "Neither check calls a Mettle endpoint. This constrains us in a way that is commercially inconvenient and is the reason the credential is worth anything: we cannot revoke it, we cannot rent-seek on lookups, and we cannot make it expire when a subscription lapses.",
    ],
    code: `asset = rpc.getAsset(address)
payload = fetch(asset.uri)
ok = ed25519.verify(issuerKey, canonical(payload), payload.issuerSig)
   && asset.owner == payload.candidate`,
  },
  {
    id: "limits",
    heading: "What this does not solve",
    body: [
      "A determined candidate with a second machine, a co-operative friend and no time pressure can still defeat the defence stage. The process trace raises the cost of cheating; it does not make it impossible, and any vendor claiming otherwise is selling you something.",
      "The question bank is finite. Thirty-six written items and twelve build tasks is enough that two candidates do not sit the same paper, and nowhere near enough to stop a determined group from pooling what they saw. Growing the bank and retiring items that leak is ongoing work, not a solved problem, and publishing the bank at /bank makes that trade explicit rather than pretending it away.",
      "Test cases mark what they were written to mark. A submission that passes every case can still be slow, unreadable or wrong in a way no case asks about. That is the standing weakness of executable marking, and it is the price of a mark that does not drift.",
      "Published pass rates should be read as calibration in progress, not as a settled measurement.",
      "Issuer key compromise would let an attacker mint valid-looking attestations until the key is rotated. There is no on-chain revocation path by design, which means a rotation invalidates nothing already issued. That trade sits on the side of candidate ownership and it is a real cost.",
    ],
    code: null,
  },
];

export default function ProtocolPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-14 sm:px-8">
      <Reveal>
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-molten">
          Specification
        </p>
        <h1 className="mt-4 max-w-[20ch] text-[clamp(2rem,5vw,3rem)] font-semibold leading-[1.04] tracking-[-0.035em] text-chrome">
          How the attestation is built.
        </h1>
        <p className="mt-5 text-[15.5px] leading-relaxed text-steel">
          Written so a third party could reimplement every check without our cooperation.
          If any step below requires trusting Mettle, that step is a bug.
        </p>
      </Reveal>

      <nav className="mt-10 flex flex-wrap gap-1.5 border-y border-white/[0.07] py-4">
        {SECTIONS.map((s) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            className="rounded-md px-2.5 py-1 font-mono text-[11.5px] text-steel transition-colors hover:bg-white/[0.05] hover:text-chrome"
          >
            {s.heading}
          </a>
        ))}
      </nav>

      <div className="mt-12 space-y-16">
        {SECTIONS.map((s, i) => (
          <Reveal key={s.id} delay={0.03 * i}>
            <section id={s.id} className="scroll-mt-24">
              <div className="flex items-baseline gap-3">
                <span className="tnum font-mono text-[11.5px] text-molten">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h2 className="text-[22px] font-medium leading-snug tracking-[-0.02em] text-chrome">
                  {s.heading}
                </h2>
              </div>
              <div className="mt-5 space-y-4 pl-8">
                {s.body.map((p, j) => (
                  <p key={j} className="text-[14.5px] leading-relaxed text-steel">
                    {p}
                  </p>
                ))}
                {s.code && (
                  <pre className="overflow-x-auto rounded-xl border border-white/[0.08] bg-ink/70 p-4 font-mono text-[12px] leading-[1.7] text-chrome/85">
                    {s.code}
                  </pre>
                )}
              </div>
            </section>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
