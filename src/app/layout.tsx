import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

const url = "https://mettlehq-five.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(url),
  title: {
    default: "Mettle — proof you can actually do it",
    template: "%s · Mettle",
  },
  description:
    "Generative models made every coding assessment cheap to pass. Mettle runs adversarial, single-use Proving Runs and signs the result onto Solana, so the credential belongs to the candidate and can be checked by anyone.",
  keywords: [
    "proof of skill",
    "developer assessment",
    "verifiable credential",
    "Solana",
    "on-chain attestation",
    "technical hiring",
  ],
  openGraph: {
    title: "Mettle — proof you can actually do it",
    description:
      "Adversarial, single-use assessments. Signed on Solana. Owned by the candidate.",
    url,
    siteName: "Mettle",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Mettle — proof you can actually do it",
    description: "Adversarial, single-use assessments. Signed on Solana.",
  },
  icons: { icon: "/mark.svg" },
};

export const viewport: Viewport = {
  themeColor: "#0a0c0f",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body className="min-h-dvh antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-molten focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-ink"
        >
          Skip to content
        </a>
        <SiteHeader />
        <main id="main">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
