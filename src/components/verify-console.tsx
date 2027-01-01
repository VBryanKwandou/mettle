"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { motion } from "motion/react";
import { Check, ExternalLink, Loader2, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

type VerifyResponse = {
  cluster?: string;
  issuer?: string | null;
  onChain?: boolean;
  asset?: { address: string; name: string; uri: string; owner: string; authority: string | null };
  assetError?: string;
  payload?: Record<string, unknown>;
  signatureValid?: boolean;
  issuedByMettle?: boolean;
  ownerMatchesPayload?: boolean;
  issuerSig?: string;
  explorer?: string;
  error?: string;
};

async function fetchVerdict(
  asset: string,
  payload: string | null,
  signal?: AbortSignal,
): Promise<VerifyResponse> {
  const url = `/api/verify?asset=${encodeURIComponent(asset)}${payload ? `&d=${payload}` : ""}`;
  try {
    const res = await fetch(url, { signal });
    return await res.json();
  } catch {
    return { error: "The verification request did not complete." };
  }
}

function Verdict({ ok, label, detail }: { ok: boolean | undefined; label: string; detail: string }) {
  const state = ok === undefined ? "unknown" : ok ? "pass" : "fail";
  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-xl border p-4",
        state === "pass" && "border-verified/25 bg-verified/[0.05]",
        state === "fail" && "border-fail/25 bg-fail/[0.05]",
        state === "unknown" && "border-white/[0.08] bg-white/[0.02]",
      )}
    >
      <span
        className={cn(
          "mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full",
          state === "pass" && "bg-verified/15 text-verified",
          state === "fail" && "bg-fail/15 text-fail",
          state === "unknown" && "bg-white/[0.06] text-steel/60",
        )}
      >
        {state === "pass" ? <Check size={12} /> : state === "fail" ? <X size={12} /> : "—"}
      </span>
      <div>
        <p className="text-[14px] text-chrome">{label}</p>
        <p className="mt-1 text-[12.5px] leading-relaxed text-steel">{detail}</p>
      </div>
    </div>
  );
}

export function VerifyConsole() {
  const params = useSearchParams();
  const preset = params.get("asset");
  const encoded = params.get("d");

  const [query, setQuery] = useState(preset ?? "");
  const [data, setData] = useState<VerifyResponse | null>(null);
  // Seeded from the link so arriving with ?asset= shows the spinner on the
  // first paint rather than a blank form that flips a moment later.
  const [loading, setLoading] = useState(Boolean(preset));

  const check = useCallback(
    (value: string) => {
      const v = value.trim();
      if (!v) return;
      setLoading(true);
      setData(null);
      void fetchVerdict(v, encoded).then((r) => {
        setData(r);
        setLoading(false);
      });
    },
    [encoded],
  );

  useEffect(() => {
    if (!preset) return;
    const ac = new AbortController();
    void fetchVerdict(preset, encoded, ac.signal).then((r) => {
      // A link change mid-flight must not let the stale answer land last.
      if (ac.signal.aborted) return;
      setData(r);
      setLoading(false);
    });
    return () => ac.abort();
  }, [preset, encoded]);

  return (
    <div className="mx-auto max-w-3xl px-5 py-14 sm:px-8">
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-molten">
        For employers
      </p>
      <h1 className="mt-3 max-w-[18ch] text-[clamp(2rem,5vw,3rem)] font-semibold leading-[1.04] tracking-[-0.035em] text-chrome">
        Check it yourself.
      </h1>
      <p className="mt-5 max-w-[62ch] text-[15px] leading-relaxed text-steel">
        Paste an asset address. We read it straight from Solana devnet and check the issuer
        signature over the canonical payload. The form below is a convenience — the same two
        checks can be run from any RPC node without touching Mettle at all.
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          check(query);
        }}
        className="mt-9 flex flex-col gap-2 sm:flex-row"
      >
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          spellCheck={false}
          placeholder="Attestation asset address"
          className="flex-1 rounded-xl border border-white/[0.1] bg-iron/50 px-4 py-3 font-mono text-[13px] text-chrome outline-none placeholder:text-steel/45 focus:border-molten/40"
        />
        <button
          type="submit"
          disabled={loading || !query.trim()}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#FF7A3D] to-molten px-5 py-3 text-[14px] font-medium text-ink disabled:opacity-40"
        >
          {loading ? <Loader2 size={15} className="animate-spin" /> : <Search size={15} />}
          Verify
        </button>
      </form>

      {data && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="mt-8 space-y-3"
        >
          {data.error && (
            <p className="rounded-xl border border-fail/25 bg-fail/[0.06] p-4 text-[13.5px] text-fail">
              {data.error}
            </p>
          )}

          <Verdict
            ok={data.onChain}
            label={data.onChain ? "The asset exists on devnet" : "No such asset on devnet"}
            detail={
              data.onChain
                ? `Owned by ${data.asset?.owner}. Read directly from the cluster, not from our database.`
                : data.assetError ?? "The address returned nothing."
            }
          />

          <Verdict
            ok={data.issuedByMettle}
            label={
              data.issuedByMettle === undefined
                ? "Issuing authority unread"
                : data.issuedByMettle
                  ? "Minted by the Mettle issuer"
                  : "Minted by someone else"
            }
            detail={
              data.issuedByMettle === false
                ? "The update authority on this asset is not the published issuer key, so whatever it claims, we did not write it."
                : `Update authority is ${data.issuer ?? "unknown"}. Anyone can mint an asset with a similar name; only this key can mint ours.`
            }
          />

          <Verdict
            ok={data.signatureValid}
            label={
              data.signatureValid === undefined
                ? "No signature attached to this asset"
                : data.signatureValid
                  ? "Issuer signature holds"
                  : "Issuer signature does not match"
            }
            detail={
              data.signatureValid === undefined
                ? "The asset carries no signed payload in its URI. Attestations minted before the signature was committed on chain fall into this case."
                : `The ed25519 signature over the canonical payload checks out against ${data.issuer}.`
            }
          />

          {data.ownerMatchesPayload === false && (
            <Verdict
              ok={false}
              label="The holder is not the candidate named in the payload"
              detail="The asset has been transferred since it was issued. The result still stands for the wallet it names, but whoever holds it now is not who sat the run."
            />
          )}

          {data.asset && (
            <div className="overflow-hidden rounded-2xl border border-white/[0.09] bg-ink/70">
              <div className="border-b border-white/[0.07] px-5 py-3">
                <span className="font-mono text-[11px] uppercase tracking-widest text-steel/70">
                  On-chain record
                </span>
              </div>
              <dl className="divide-y divide-white/[0.05]">
                {Object.entries(data.asset).map(([k, v]) => (
                  <div key={k} className="grid grid-cols-[110px_1fr] gap-3 px-5 py-2.5">
                    <dt className="font-mono text-[11.5px] text-steel/70">{k}</dt>
                    <dd className="truncate font-mono text-[12px] text-chrome">{String(v)}</dd>
                  </div>
                ))}
              </dl>
              {data.explorer && (
                <div className="px-5 py-4">
                  <a
                    href={data.explorer}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-4 py-2 text-[13px] text-chrome transition-colors hover:border-white/25"
                  >
                    Open in Solana Explorer
                    <ExternalLink size={13} />
                  </a>
                </div>
              )}
            </div>
          )}
        </motion.div>
      )}

      <div className="mt-14 rounded-2xl border border-white/[0.07] bg-iron/40 p-6">
        <h2 className="font-mono text-[11px] uppercase tracking-widest text-steel/60">
          Doing this without us
        </h2>
        <ol className="mt-4 space-y-3 text-[13.5px] leading-relaxed text-steel">
          <li>
            <span className="font-mono text-[11.5px] text-molten">01</span> Fetch the Core
            asset from any devnet RPC node.
          </li>
          <li>
            <span className="font-mono text-[11.5px] text-molten">02</span> Pull the payload and
            the issuer signature out of its URI. Both were written at mint time.
          </li>
          <li>
            <span className="font-mono text-[11.5px] text-molten">03</span> Rebuild the
            canonical string and verify the ed25519 signature against the issuer key.
          </li>
          <li>
            <span className="font-mono text-[11.5px] text-molten">04</span> Confirm the update
            authority is that same key, so a look-alike mint cannot pass.
          </li>
        </ol>
        <p className="mt-4 text-[12.5px] leading-relaxed text-steel/70">
          If Mettle stops existing, steps one and three still work. That was the design
          constraint, not an afterthought.
        </p>
      </div>
    </div>
  );
}
