import type { Metadata } from "next";
import { RunConsole } from "@/components/run/run-console";

export const metadata: Metadata = {
  title: "Proving Run",
  description:
    "A single-use assessment written the moment you sit down, defended under questioning, and signed onto Solana.",
};

export default function RunPage() {
  return <RunConsole />;
}
