import type { Metadata } from "next";
import { Suspense } from "react";
import { VerifyConsole } from "@/components/verify-console";

export const metadata: Metadata = {
  title: "Verify",
  description:
    "Check an attestation against Solana devnet and against the issuer signature. Neither check requires Mettle to be online.",
};

export default function VerifyPage() {
  return (
    <Suspense fallback={null}>
      <VerifyConsole />
    </Suspense>
  );
}
