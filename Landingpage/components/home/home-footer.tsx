import type { ReactNode } from "react";
import Link from "next/link";
import { StatueOfLibertyIcon, CanadaLandmarkIcon } from "./footer/footer-landmark-icons";
import FooterLargeBranding from "./footer/footer-large-branding";
import FooterLegal from "./footer/footer-legal";

const QUICK_LINKS = [
  { label: "About", href: "/about" },
  { label: "Services", href: "/services" },
  { label: "Fleet Solutions", href: "/fleet-solutions" },
  { label: "Book Now", href: "/booking" },
];

const LOCATIONS = [
  { name: "United States", icon: StatueOfLibertyIcon },
  { name: "Canada", icon: CanadaLandmarkIcon },
];

const SOCIAL_LINKS: { label: string; href: string; icon: ReactNode }[] = [
  {
    label: "TikTok",
    href: "https://tiktok.com",
    icon: (
      <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-1.01v8.83c0 2.13-.67 4.24-1.99 5.89-1.57 2-4.04 3.19-6.61 3.27-2.6.09-5.18-.9-7-2.69-1.92-1.89-2.91-4.57-2.73-7.24.19-2.7 1.6-5.18 3.79-6.73 2.06-1.47 4.67-2.03 7.15-1.56.02 1.45.01 2.9.01 4.35-1.46-.37-3.07-.13-4.31.74-1.16.8-1.89 2.19-1.93 3.63-.05 1.5.58 2.97 1.7 3.93 1.1 1 2.65 1.45 4.09 1.18 1.41-.26 2.62-1.28 3.16-2.61.27-.67.4-1.4.4-2.13V.02z" />
    ),
  },
  {
    label: "Facebook",
    href: "https://facebook.com",
    icon: (
      <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
    ),
  },
  {
    label: "YouTube",
    href: "https://youtube.com",
    icon: (
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    ),
  },
  {
    label: "Instagram",
    href: "https://instagram.com",
    icon: (
      <g fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="2" y="2" width="20" height="20" rx="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <path d="M17.5 6.5h.01" />
      </g>
    ),
  },
];

const COLUMN_TITLE = "text-base font-bold tracking-tight text-white";

export default function HomeFooter() {
  return (
    <footer id="footer" className="w-full overflow-hidden bg-black text-white">
      <div className="container-layout pt-16 sm:pt-20">
        <div className="grid gap-12 pb-14 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1.2fr] lg:gap-16">
          <div className="sm:col-span-2 lg:col-span-1">
            <Link
              href="/"
              aria-label="CALL TIRE Inc. home"
              className="inline-block rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo-transparent.png" alt="CALL TIRE Inc." width={560} height={283} className="h-16 w-auto" />
            </Link>
            <p className="mt-5 max-w-sm text-base leading-relaxed text-zinc-400">
              CALL TIRE Inc. delivers expert mobile tire installation, replacement, and repair across Canada and the
              USA.
            </p>
            <ul className="mt-6 flex gap-3">
              {SOCIAL_LINKS.map((social) => (
                <li key={social.label}>
                  <a
                    href={social.href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={social.label}
                    className="flex size-11 items-center justify-center rounded-md border border-white/20 text-zinc-300 transition-colors hover:border-white hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 fill-current">
                      {social.icon}
                    </svg>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <nav aria-label="Footer">
            <h2 className={COLUMN_TITLE}>Quick Links</h2>
            <ul className="mt-4">
              {QUICK_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-block py-2 text-base text-zinc-400 transition-colors hover:text-white"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h2 className={COLUMN_TITLE}>Location &amp; Contact</h2>
            <ul className="mt-5 space-y-5">
              {LOCATIONS.map(({ name, icon: Icon }) => (
                <li key={name} className="flex items-center gap-4">
                  <Icon className="size-10 shrink-0 text-zinc-500" />
                  <div>
                    <p className="font-semibold text-white">{name}</p>
                    <a
                      href="mailto:info@calltire.net"
                      className="inline-block py-1 text-zinc-400 transition-colors hover:text-white"
                    >
                      info@calltire.net
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <FooterLegal />
      </div>

      <FooterLargeBranding brandText="CALL TIRE Inc." />
    </footer>
  );
}
