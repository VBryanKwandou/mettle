import type { Metadata } from "next";
import { Suspense } from "react";
import { HoldingsConsole } from "@/components/holdings-console";

export const metadata: Metadata = {
  title: "Holdings",
  description:
    "Every Mettle attestation a wallet holds, read from Solana devnet with each issuer signature rechecked.",
};

export default function HoldingsPage() {
  return (
    <Suspense fallback={null}>
      <HoldingsConsole />
    </Suspense>
  );
}
