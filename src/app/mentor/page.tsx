import type { Metadata } from "next";
import { Suspense } from "react";
import { AdversaryChat } from "@/components/adversary-chat";

export const metadata: Metadata = {
  title: "The Adversary",
  description:
    "A study partner that refuses to hand over answers. It asks what you are missing, corrects wrong reasoning immediately, and stops short of solving the problem for you.",
};

export default function MentorPage() {
  return (
    <Suspense fallback={null}>
      <AdversaryChat />
    </Suspense>
  );
}
