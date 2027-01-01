"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { motion } from "motion/react";
import { Check, Clock, Download, ExternalLink, Loader2, Search, X } from "lucide-react";
import { WalletButton } from "@/components/wallet-button";
import { useWallet } from "@/lib/use-wallet";
import { cn, shortAddress } from "@/lib/utils";

type Held = {
  address: string;
  name: string;
  owner: string;
  payload: {
    candidate: string;
    track: string;
    rung: string;
    score: number;
    seed: string;
    traceDigest: string;
    issuedAt: string;
  } | null;
  signaturePresent: boolean;
  signatureValid: boolean;
  explorer: string;
};

type HoldingsResponse = {
  cluster?: string;
  issuer?: string;
  wallet?: string;
  count?: number;
  attestations?: Held[];
  error?: string;
};

async function fetchHoldings(wallet: string, signal?: AbortSignal): Promise<HoldingsResponse> {
  try {
    const res = await fetch(`/api/holdings?wallet=${encodeURIComponent(wallet)}`, { signal });
    return await res.json();
  } catch {
    return { error: "The ownership query did not complete." };
  }
}

const RUNG_TONE: Record<string, string> = {
  Senior: "border-molten/30 bg-molten/[0.07] text-molten",
  Professional: "border-verified/25 bg-verified/[0.06] text-verified",
  Working: "border-white/12 bg-white/[0.04] text-chrome",
  Foundation: "border-white/10 bg-white/[0.03] text-steel",
};

function Card({ held }: { held: Held }) {
  const p = held.payload;
  const score = p ? Math.round(p.score * 100) : null;

  return (
    <div className="overflow-hidden rounded-2xl border border-white/[0.09] bg-ink/60">
      <div className="flex items-start justify-between gap-4 border-b border-white/[0.06] px-5 py-4">
        <div className="min-w-0">
          <p className="truncate text-[15px] text-chrome">{p?.track ?? held.name}</p>
          <p className="mt-1 font-mono text-[11.5px] text-steel/70">
            {p ? new Date(p.issuedAt).toLocaleString() : "payload unreadable"}
          </p>
        </div>
        {p && (
          <span
            className={cn(
              "shrink-0 rounded-full border px-3 py-1 text-[11.5px]",
              RUNG_TONE[p.rung] ?? RUNG_TONE.Foundation,
            )}
          >
            {p.rung}
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-px bg-white/[0.05] sm:grid-cols-4">
        {[
          ["Score", score === null ? "—" : `${score}/100`],
          ["Asset", shortAddress(held.address, 4, 4)],
          ["Seed", p ? p.seed.slice(0, 10) : "—"],
          ["Trace", p ? p.traceDigest.slice(0, 10) : "—"],
        ].map(([k, v]) => (
          <div key={k} className="bg-ink/80 px-5 py-3">
            <p className="font-mono text-[10.5px] uppercase tracking-widest text-steel/60">{k}</p>
            <p className="mt-1 font-mono text-[12.5px] text-chrome">{v}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <span
          className={cn(
            "inline-flex items-center gap-2 text-[12.5px]",
            held.signatureValid
              ? "text-verified"
              : held.signaturePresent
                ? "text-fail"
                : "text-steel",
          )}
        >
          {held.signatureValid ? (
            <Check size={13} />
          ) : held.signaturePresent ? (
            <X size={13} />
          ) : (
            <Clock size={13} />
          )}
          {held.signatureValid
            ? "Issuer signature rechecked and holds"
            : held.signaturePresent
              ? "The signature on this asset does not check out"
              : "Minted before signatures were written on chain"}
        </span>

        <div className="flex items-center gap-2">
          <Link
            href={`/verify?asset=${held.address}`}
            className="rounded-lg border border-white/10 px-3.5 py-2 text-[12.5px] text-chrome transition-colors hover:border-white/25"
          >
            Verify
          </Link>
          <a
            href={held.explorer}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3.5 py-2 text-[12.5px] text-steel transition-colors hover:border-white/25 hover:text-chrome"
          >
            Explorer
            <ExternalLink size={12} />
          </a>
        </div>
      </div>
    </div>
  );
}

export function HoldingsConsole() {
  const params = useSearchParams();
  const preset = params.get("wallet");

  const wallet = useWallet();
  // Null means "the field has not been touched", which lets a connecting wallet
  // fill it in without an effect writing state behind the user's back.
  const [typed, setTyped] = useState<string | null>(null);
  const query = typed ?? preset ?? wallet.address ?? "";
  const [data, setData] = useState<HoldingsResponse | null>(null);
  const [loading, setLoading] = useState(Boolean(preset));

  const look = useCallback((value: string) => {
    const v = value.trim();
    if (!v) return;
    setLoading(true);
    setData(null);
    void fetchHoldings(v).then((r) => {
      setData(r);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    const target = preset ?? wallet.address;
    if (!target) return;
    const ac = new AbortController();
    void fetchHoldings(target, ac.signal).then((r) => {
      if (ac.signal.aborted) return;
      setData(r);
      setLoading(false);
    });
    return () => ac.abort();
  }, [preset, wallet.address]);

  const held = data?.attestations ?? [];

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mettle-holdings-${(data?.wallet ?? "wallet").slice(0, 8)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-3xl px-5 py-14 sm:px-8">
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-molten">
        For candidates
      </p>
      <h1 className="mt-3 max-w-[20ch] text-[clamp(2rem,5vw,3rem)] font-semibold leading-[1.04] tracking-[-0.035em] text-chrome">
        What this wallet has earned.
      </h1>
      <p className="mt-5 max-w-[62ch] text-[15px] leading-relaxed text-steel">
        Every Core asset the address holds that carries the Mettle issuer as its update
        authority, with the signature on each one recomputed rather than assumed. The list is
        built from a program-account query, so any RPC node returns the same set.
      </p>

      <div className="mt-9 flex flex-col gap-2 sm:flex-row">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            look(query);
          }}
          className="flex flex-1 flex-col gap-2 sm:flex-row"
        >
          <input
            value={query}
            onChange={(e) => setTyped(e.target.value)}
            spellCheck={false}
            placeholder="Wallet address"
            className="flex-1 rounded-xl border border-white/[0.1] bg-iron/50 px-4 py-3 font-mono text-[13px] text-chrome outline-none placeholder:text-steel/45 focus:border-molten/40"
          />
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#FF7A3D] to-molten px-5 py-3 text-[14px] font-medium text-ink disabled:opacity-40"
          >
            {loading ? <Loader2 size={15} className="animate-spin" /> : <Search size={15} />}
            Look up
          </button>
        </form>
        <WalletButton
          address={wallet.address}
          available={wallet.available}
          busy={wallet.busy}
          onConnect={wallet.connect}
          onDisconnect={wallet.disconnect}
          className="justify-center px-4 py-3"
        />
      </div>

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

          {!data.error && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-white/[0.02] px-5 py-3">
              <p className="text-[13px] text-steel">
                <span className="text-chrome">{data.count ?? 0}</span>{" "}
                {data.count === 1 ? "attestation" : "attestations"} held by{" "}
                <span className="font-mono text-[12px] text-chrome">
                  {shortAddress(data.wallet ?? "", 6, 6)}
                </span>
              </p>
              <button
                type="button"
                onClick={exportJson}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3.5 py-1.5 text-[12.5px] text-steel transition-colors hover:border-white/25 hover:text-chrome"
              >
                <Download size={12} />
                Export JSON
              </button>
            </div>
          )}

          {!data.error && held.length === 0 && (
            <div className="rounded-2xl border border-white/[0.07] bg-iron/40 p-6">
              <p className="text-[14px] text-chrome">Nothing issued to this address yet.</p>
              <p className="mt-2 max-w-[58ch] text-[13px] leading-relaxed text-steel">
                An attestation appears here once a Proving Run has been sat and passed. Assets
                minted by anyone other than the published issuer are filtered out, so a
                look-alike bought elsewhere will not show up.
              </p>
              <Link
                href="/run"
                className="mt-5 inline-flex rounded-lg border border-white/10 px-4 py-2 text-[13px] text-chrome transition-colors hover:border-white/25"
              >
                Sit a run
              </Link>
            </div>
          )}

          {held.map((h) => (
            <Card key={h.address} held={h} />
          ))}
        </motion.div>
      )}

      <div className="mt-14 rounded-2xl border border-white/[0.07] bg-iron/40 p-6">
        <h2 className="font-mono text-[11px] uppercase tracking-widest text-steel/60">
          Rebuilding this list without us
        </h2>
        <ol className="mt-4 space-y-3 text-[13.5px] leading-relaxed text-steel">
          <li>
            <span className="font-mono text-[11.5px] text-molten">01</span> Query the Core
            program for AssetV1 accounts whose owner is the wallet.
          </li>
          <li>
            <span className="font-mono text-[11.5px] text-molten">02</span> Keep only those
            whose update authority is the published issuer key.
          </li>
          <li>
            <span className="font-mono text-[11.5px] text-molten">03</span> Pull the payload and
            signature out of each URI and check the ed25519 maths.
          </li>
        </ol>
        <p className="mt-4 text-[12.5px] leading-relaxed text-steel/70">
          The endpoint behind this page does exactly that and nothing more. Losing it costs a
          candidate a convenience, not a credential.
        </p>
      </div>
    </div>
  );
}
