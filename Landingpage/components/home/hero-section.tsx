"use client";

import { useEffect, useRef, useState } from "react";
import Button from "@/components/ui/button";
import HeroInteractiveHub from "./hero/hero-interactive-hub";
import HeroDynamicPhoneBar from "./hero-dynamic-phone-bar";

interface HeroSectionProps {
  badgeText?: string;
  badgeHref?: string;
  titleLine1?: string;
  titleItalic?: string;
  description?: string;
  ctaText?: string;
  ctaHref?: string;
}

const DESKTOP_VIDEO_SRC =
  "https://res.cloudinary.com/wgstyulb/video/upload/v1792988129/Headlights_illuminating_black_lu__1080p_20261026090435.mp4";
const MOBILE_VIDEO_SRC =
  "https://res.cloudinary.com/wgstyulb/video/upload/v1792988128/Luxury_car_headlights_turning_on_1080p_20261026090417.mp4";

export default function HeroSection({
  titleLine1 = "24/7 Mobile Tire Service.",
  titleItalic = "Anytime. Anywhere.",
  description = "On-demand mobile tire repair, replacement, and commercial fleet management delivered directly to your driveway, workplace, or roadside location.",
  ctaText = "Book Now",
  ctaHref = "/booking",
}: HeroSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const desktopVideoRef = useRef<HTMLVideoElement>(null);
  const mobileVideoRef = useRef<HTMLVideoElement>(null);

  // Viewport detection to avoid downloading both 1080p videos simultaneously
  const [isDesktop, setIsDesktop] = useState<boolean | null>(null);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 640px)");
    setIsDesktop(mediaQuery.matches);

    const handler = (e: MediaQueryListEvent) => {
      setIsDesktop(e.matches);
    };

    mediaQuery.addEventListener("change", handler);
    return () => mediaQuery.removeEventListener("change", handler);
  }, []);

  // Safe autoplay helper
  const startPlayback = (video: HTMLVideoElement | null) => {
    if (!video) return;
    video.defaultMuted = true;
    video.muted = true;
    video.playsInline = true;
    video.setAttribute("muted", "");
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "");
    const promise = video.play();
    if (promise !== undefined) {
      promise.catch(() => {
        const resume = () => {
          video.muted = true;
          video.play().catch(() => {});
        };
        window.addEventListener("click", resume, { once: true, passive: true });
        window.addEventListener("touchstart", resume, { once: true, passive: true });
        window.addEventListener("scroll", resume, { once: true, passive: true });
      });
    }
  };

  // Play video matching active viewport mode
  useEffect(() => {
    if (isDesktop === null) return;
    if (isDesktop) {
      startPlayback(desktopVideoRef.current);
    } else {
      startPlayback(mobileVideoRef.current);
    }
  }, [isDesktop]);

  // Pause playback when hero section is scrolled out of viewport
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        const activeVideo = isDesktop
          ? desktopVideoRef.current
          : mobileVideoRef.current;
        if (!activeVideo) return;

        if (entry.isIntersecting) {
          activeVideo.play().catch(() => {});
        } else {
          activeVideo.pause();
        }
      },
      { threshold: 0.05 }
    );

    observer.observe(section);
    return () => observer.disconnect();
  }, [isDesktop]);

  return (
    <div className="w-full flex flex-col items-center">
      {/* Runs behind the transparent navbar. Only the video that matches the viewport is loaded. */}
      <section
        ref={sectionRef}
        className="relative w-full overflow-hidden flex flex-col items-center justify-center min-h-dvh bg-black text-center"
      >
        {/* Background Video Layer: z-0 */}
        <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
          {/* 1. Desktop & Tablet Video (16:9) - only mounted on screen >= 640px */}
          {isDesktop !== false && (
            <video
              ref={desktopVideoRef}
              src={isDesktop ? DESKTOP_VIDEO_SRC : undefined}
              autoPlay
              muted
              loop
              playsInline
              preload={isDesktop ? "auto" : "none"}
              className="hidden sm:block absolute inset-0 w-full h-full object-cover object-center"
            />
          )}

          {/* 2. Mobile Video (9:16) - only mounted on phone screens < 640px */}
          {isDesktop !== true && (
            <video
              ref={mobileVideoRef}
              src={isDesktop === false ? MOBILE_VIDEO_SRC : undefined}
              autoPlay
              muted
              loop
              playsInline
              preload={isDesktop === false ? "auto" : "none"}
              className="block sm:hidden absolute inset-0 w-full h-full object-cover object-center"
            />
          )}

          {/* Subtle Dark Vignette & Contrast Overlays */}
          <div className="absolute inset-0 bg-black/30" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-transparent to-[#0c0d10]" />
        </div>

        {/* Foreground Content */}
        <div className="container-layout relative z-20 flex flex-col items-center pt-24 pb-16 lg:pt-28 lg:pb-20">
          {/* Main Title: 3 words + Anytime. Anywhere. */}
          <h1 className="mb-5 max-w-5xl text-[2.1rem] font-extrabold leading-[1.08] tracking-tight text-white sm:text-6xl lg:text-7xl">
            {titleLine1} <br />
            <span className="font-serif italic font-normal text-[var(--brand-primary)]">
              {titleItalic}
            </span>
          </h1>

          {/* Subheading */}
          <p className="mb-8 max-w-2xl text-base leading-relaxed text-zinc-200 sm:text-lg">
            {description}
          </p>

          {/* Center Action Buttons */}
          <div className="flex w-full flex-col items-center gap-5">
            <div className="flex w-full flex-col justify-center gap-3 xs:w-auto xs:flex-row sm:gap-4">
              <Button href={ctaHref} arrow>
                {ctaText}
              </Button>
              <Button href="/fleet-solutions" variant="light">
                Register Your Fleet
              </Button>
            </div>
            <span className="text-sm font-medium text-zinc-300">Your Safety — Our Mission</span>
            <HeroDynamicPhoneBar />
          </div>
        </div>

      </section>

      {/* HERO INTERACTIVE HUB ARCHITECTURE */}
      <HeroInteractiveHub />
    </div>
  );
}
