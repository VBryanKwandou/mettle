"use client";

import { useCallback, useEffect, useState } from "react";

type Injected = {
  isPhantom?: boolean;
  publicKey?: { toString(): string } | null;
  connect(opts?: { onlyIfTrusted?: boolean }): Promise<{ publicKey: { toString(): string } }>;
  disconnect(): Promise<void>;
  on?(event: string, cb: (...args: unknown[]) => void): void;
};

declare global {
  interface Window {
    solana?: Injected;
    solflare?: Injected;
  }
}

function provider(): Injected | null {
  if (typeof window === "undefined") return null;
  return window.solana ?? window.solflare ?? null;
}

/**
 * Deliberately no wallet-adapter dependency. The Wallet Standard providers
 * Phantom and Solflare inject are enough for what we ask of them — read an
 * address — and the adapter bundle costs several hundred kilobytes to do it.
 */
export function useWallet() {
  const [address, setAddress] = useState<string | null>(null);
  const [available, setAvailable] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const p = provider();
    setAvailable(Boolean(p));
    if (!p) return;

    p.connect({ onlyIfTrusted: true })
      .then((r) => setAddress(r.publicKey.toString()))
      .catch(() => {
        /* not previously trusted; stay disconnected */
      });

    p.on?.("disconnect", () => setAddress(null));
    p.on?.("accountChanged", () => {
      const pk = provider()?.publicKey;
      setAddress(pk ? pk.toString() : null);
    });
  }, []);

  const connect = useCallback(async () => {
    const p = provider();
    if (!p) {
      setError("No Solana wallet was found in this browser.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const r = await p.connect();
      setAddress(r.publicKey.toString());
    } catch (err) {
      setError(err instanceof Error ? err.message : "The wallet refused the connection.");
    } finally {
      setBusy(false);
    }
  }, []);

  const disconnect = useCallback(async () => {
    try {
      await provider()?.disconnect();
    } finally {
      setAddress(null);
    }
  }, []);

  return { address, available, busy, error, connect, disconnect, setAddress };
}
