"use client";

import { Wallet, LogOut } from "lucide-react";
import { shortAddress, cn } from "@/lib/utils";

export function WalletButton({
  address,
  available,
  busy,
  onConnect,
  onDisconnect,
  className,
}: {
  address: string | null;
  available: boolean;
  busy: boolean;
  onConnect: () => void;
  onDisconnect: () => void;
  className?: string;
}) {
  if (address) {
    return (
      <button
        type="button"
        onClick={onDisconnect}
        className={cn(
          "group inline-flex items-center gap-2 rounded-lg border border-verified/25 bg-verified/[0.07] px-3.5 py-2 font-mono text-[12.5px] text-verified transition-colors hover:bg-verified/[0.12]",
          className,
        )}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-verified" />
        {shortAddress(address, 4, 4)}
        <LogOut size={13} className="opacity-0 transition-opacity group-hover:opacity-70" />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onConnect}
      disabled={busy}
      className={cn(
        "inline-flex items-center gap-2 rounded-lg border border-white/12 bg-white/[0.04] px-3.5 py-2 text-[13px] text-chrome transition-colors hover:border-white/25 disabled:opacity-50",
        className,
      )}
    >
      <Wallet size={14} className="text-steel" />
      {busy ? "Waiting on the wallet" : available ? "Connect wallet" : "Install Phantom"}
    </button>
  );
}
