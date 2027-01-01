"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { Menu, X } from "lucide-react";
import { Lockup } from "./mark";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/tracks", label: "Tracks" },
  { href: "/run", label: "Proving Run" },
  { href: "/verify", label: "Verify" },
  { href: "/holdings", label: "Holdings" },
  { href: "/bank", label: "Bank" },
  { href: "/mentor", label: "Adversary" },
  { href: "/pricing", label: "Pricing" },
];

function subscribeToScroll(onChange: () => void) {
  window.addEventListener("scroll", onChange, { passive: true });
  return () => window.removeEventListener("scroll", onChange);
}

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  const scrolled = useSyncExternalStore(
    subscribeToScroll,
    () => window.scrollY > 8,
    () => false, // the server has no scroll position; start flush
  );

  // Navigating away closes the mobile sheet. Tracking the path we rendered
  // under beats an effect: the reset lands in the same pass as the change.
  const [pathAtOpen, setPathAtOpen] = useState(pathname);
  if (pathAtOpen !== pathname) {
    setPathAtOpen(pathname);
    if (open) setOpen(false);
  }

  return (
    <header
      className={cn(
        "sticky top-0 z-50 transition-colors duration-300",
        scrolled
          ? "border-b border-white/[0.07] bg-ink/80 backdrop-blur-xl"
          : "border-b border-transparent",
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
        <Link href="/" className="rounded-md" aria-label="Mettle home">
          <Lockup />
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {NAV.map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative rounded-md px-3 py-2 text-[13.5px] transition-colors",
                  active ? "text-chrome" : "text-steel hover:text-chrome",
                )}
              >
                {item.label}
                {active && (
                  <span className="absolute inset-x-3 -bottom-px h-px bg-molten" />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/run"
            className="hidden rounded-lg border border-white/10 bg-white/[0.04] px-3.5 py-2 text-[13.5px] font-medium text-chrome transition-colors hover:border-white/20 hover:bg-white/[0.08] sm:inline-flex"
          >
            Sit a run
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-steel md:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            {open ? <X size={17} /> : <Menu size={17} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-white/[0.07] bg-ink/95 px-5 py-3 backdrop-blur-xl md:hidden">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="block rounded-md px-2 py-2.5 text-sm text-steel hover:text-chrome"
            >
              {item.label}
            </Link>
          ))}
        </div>
      )}
    </header>
  );
}
