"use client";

import { type MouseEvent, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Button from "@/components/ui/button";
import { LOGIN_URL } from "@/lib/config";

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Services", href: "/services" },
  { label: "Fleet Solutions", href: "/fleet-solutions" },
  { label: "About Us", href: "/about" },
];

interface NavbarProps {
  /** Transparent until the page is scrolled, for pages with a dark hero behind the bar */
  overlay?: boolean;
  hide?: boolean;
}

export default function Navbar({ overlay = false, hide = false }: NavbarProps) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const close = () => setMenuOpen(false);
    const onKeyDown = (event: KeyboardEvent) => event.key === "Escape" && close();
    const desktop = window.matchMedia("(min-width: 1024px)");

    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);
    desktop.addEventListener("change", close);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKeyDown);
      desktop.removeEventListener("change", close);
    };
  }, [menuOpen]);

  const goHome = (event: MouseEvent) => {
    setMenuOpen(false);
    if (pathname !== "/") return;
    event.preventDefault();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const transparent = overlay && !scrolled && !menuOpen;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 border-b text-white transition-[background-color,border-color,translate] duration-300 ${
        transparent ? "border-transparent bg-transparent" : "border-white/10 bg-black"
      } ${hide ? "-translate-y-full" : ""}`}
    >
      <div className="container-layout flex h-16 items-center justify-between gap-4 lg:grid lg:h-20 lg:grid-cols-[1fr_auto_1fr]">
        <Link
          href="/"
          onClick={goHome}
          aria-label="CALL TIRE Inc. home"
          className="justify-self-start rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo-transparent.png"
            alt="CALL TIRE Inc."
            width={560}
            height={283}
            fetchPriority="high"
            className="h-11 w-auto lg:h-14"
          />
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-9 lg:flex">
          {NAV_LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={link.href === "/" ? goHome : undefined}
                aria-current={active ? "page" : undefined}
                className={`relative py-2 text-[15px] font-medium transition-colors after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:origin-left after:bg-[var(--brand-primary)] after:transition-transform after:duration-300 hover:text-white hover:after:scale-x-100 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white ${
                  active ? "text-white after:scale-x-100" : "text-white/75 after:scale-x-0"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 justify-self-end lg:gap-6">
          <Link
            href={LOGIN_URL}
            className="hidden py-2 text-[15px] font-medium text-white/75 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white lg:block"
          >
            Sign In
          </Link>
          <Button href="/booking" size="sm" onClick={() => setMenuOpen(false)}>
            Book Now
          </Button>
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className="-mr-2 flex size-11 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-md focus-visible:outline-2 focus-visible:outline-white lg:hidden"
          >
            <span
              className={`h-0.5 w-6 bg-white transition-transform duration-300 ${menuOpen ? "translate-y-1 rotate-45" : ""}`}
            />
            <span
              className={`h-0.5 w-6 bg-white transition-transform duration-300 ${menuOpen ? "-translate-y-1 -rotate-45" : ""}`}
            />
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          id="mobile-menu"
          aria-label="Main"
          className="container-layout absolute inset-x-0 top-full flex h-[calc(100dvh-4rem)] flex-col overflow-y-auto bg-black pt-4 pb-8 lg:hidden"
        >
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={link.href === "/" ? goHome : () => setMenuOpen(false)}
              aria-current={pathname === link.href ? "page" : undefined}
              className="flex items-center justify-between border-b border-white/10 py-5 text-2xl font-semibold tracking-tight aria-[current=page]:text-[var(--brand-primary)]"
            >
              {link.label}
            </Link>
          ))}
          <div className="mt-auto grid gap-3 pt-8">
            <Button href="/booking" onClick={() => setMenuOpen(false)}>
              Book Now
            </Button>
            <Button href={LOGIN_URL} variant="light">
              Sign In
            </Button>
          </div>
        </nav>
      )}
    </header>
  );
}
