"use client";

import HeroBadge from "@/components/home/hero-badge";
import Button from "@/components/ui/button";

interface AboutHeroProps {
  badgeText?: string;
  badgeHref?: string;
  titleLine1?: string;
  titleItalic?: string;
  description?: string;
  ctaText?: string;
  ctaHref?: string;
}

export default function AboutHero({
  badgeText = "ABOUT CALL TIRE Inc.",
  badgeHref = "/booking",
  titleLine1 = "Welcome to",
  titleItalic = "CALL TIRE Inc.",
  description = "Fast, reliable on-site tire repair and replacement for everyday drivers and commercial fleets across the USA and Canada.",
  ctaText = "Book Now",
  ctaHref = "/booking",
}: AboutHeroProps) {
  return (
    <div className="w-full pt-12 pb-16 text-center sm:pt-16 sm:pb-24">
      

      {/* Main Content Container */}
      <div className="container-layout flex flex-col items-center">
        
        {/* Top Announcement / Page Badge */}
        <HeroBadge text={badgeText} href={badgeHref} />

        {/* Stacked Two-Font Headline Matching Wireframe & Design Inspiration */}
        <h1 className="mb-5 max-w-4xl text-balance text-[2.25rem] font-extrabold leading-[1.08] tracking-tight text-zinc-950 sm:text-5xl lg:text-[3.5rem] dark:text-white">
          <span className="font-sans block sm:inline">
            {titleLine1}{" "}
          </span>
          <span className="font-serif italic font-normal text-[var(--brand-primary)] block sm:inline">
            {titleItalic}
          </span>
        </h1>

        {/* User-Specified Description Text */}
        <p className="mb-8 max-w-2xl text-base leading-relaxed text-zinc-600 sm:text-lg dark:text-zinc-300">
          {description}
        </p>

        <div className="flex w-full flex-col items-center gap-5">
          <div className="flex w-full flex-col justify-center gap-3 xs:w-auto xs:flex-row sm:gap-4">
            <Button href={ctaHref} arrow>
              {ctaText}
            </Button>
            <Button href="/fleet-solutions" variant="secondary">
              Register Your Fleet
            </Button>
          </div>
          <span className="text-sm font-medium text-zinc-600 dark:text-zinc-400">Your Safety — Our Mission</span>
        </div>

      </div>

    </div>
  );
}
