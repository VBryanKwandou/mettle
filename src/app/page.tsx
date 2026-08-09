import { Hero } from "@/components/landing/hero";
import { TheProblem } from "@/components/landing/the-problem";
import {
  HowItWorks,
  TracksPreview,
  AttestationAnatomy,
  Closing,
} from "@/components/landing/sections";

export default function Home() {
  return (
    <>
      <Hero />
      <TheProblem />
      <HowItWorks />
      <TracksPreview />
      <AttestationAnatomy />
      <Closing />
    </>
  );
}
