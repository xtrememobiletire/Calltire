"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { LOGIN_URL } from "@/lib/config";
import Button from "@/components/ui/button";

// Pool of 6 high-resolution commercial fleet and mobile service pictures
const FLEET_IMAGES: string[] = [
  "https://res.cloudinary.com/ebjikx52/image/upload/v1792426863/xtreme/landing/fleet-trucks_jpg.jpg",
  "/images/semi-truck.jpg",
  "https://res.cloudinary.com/ebjikx52/image/upload/v1792426883/xtreme/landing/service-tire-change_jpg.jpg",
  "/images/mountain-road-truck.jpg",
  "https://res.cloudinary.com/ebjikx52/image/upload/v1792426873/xtreme/landing/mobile-tire-service_jpg.jpg",
  "https://res.cloudinary.com/ebjikx52/image/upload/v1792426886/xtreme/landing/tire-service-wheel_jpg.jpg",
];

interface CardConfig {
  id: string;
  initialIndex: number;
  rotation: string;
  marginClass: string;
  originClass: string;
  zIndex: string;
  isMiddle: boolean;
}

const CARDS_CONFIG: CardConfig[] = [
  {
    id: "card-left",
    initialIndex: 0,
    rotation: "-rotate-3 sm:-rotate-5 md:-rotate-[6deg]",
    marginClass: "-mr-3 xs:-mr-4 sm:-mr-8 lg:-mr-12",
    originClass: "origin-bottom-right",
    zIndex: "z-10",
    isMiddle: false,
  },
  {
    id: "card-middle",
    initialIndex: 1,
    rotation: "rotate-0",
    marginClass: "mx-0",
    originClass: "origin-bottom",
    zIndex: "z-20",
    isMiddle: true,
  },
  {
    id: "card-right",
    initialIndex: 2,
    rotation: "rotate-3 sm:rotate-5 md:rotate-[6deg]",
    marginClass: "-ml-3 xs:-ml-4 sm:-ml-8 lg:-ml-12",
    originClass: "origin-bottom-left",
    zIndex: "z-10",
    isMiddle: false,
  },
];

function FleetPhotoCard({ config, currentImage }: { config: CardConfig; currentImage: string }) {
  return (
    <div
      className={`relative ${config.zIndex} ${config.marginClass} ${config.rotation} ${config.originClass}
        ${
          config.isMiddle
            ? "w-[42vw] sm:w-[36vw] lg:w-[32vw] max-w-[430px] aspect-[3/4]"
            : "w-[38vw] sm:w-[33vw] lg:w-[29vw] max-w-[390px] aspect-[3/4]"
        }
        rounded-none bg-zinc-950 border border-black/20 dark:border-white/15 
        transition-all duration-500 ease-out 
        shadow-2xl hover:rotate-0 hover:z-30 hover:scale-[1.02] shrink-0 overflow-hidden select-none cursor-pointer`}
    >
      {/* 
        CLEAN PICTURE ONLY (NO CAROUSEL CONTROLS, NO TEXT, NO LABELS)
        Smooth crossfade transition across 6 professional fleet images
      */}
      <div className="absolute inset-0 w-full h-full bg-zinc-950">
        <AnimatePresence mode="popLayout">
          <motion.img
            key={`${config.id}-${currentImage}`}
            src={currentImage}
            alt="Commercial Fleet Vehicles"
            initial={{ opacity: 0, scale: 1.05 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.85, ease: [0.25, 0.1, 0.25, 1] }}
            className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
          />
        </AnimatePresence>
      </div>

      {/* Subtle Blueprint Crosshair Marks (+) at the 4 corners */}
      <span className="absolute top-2.5 xs:top-3 left-2.5 xs:left-3 font-mono text-xs text-white/50 select-none pointer-events-none z-20">+</span>
      <span className="absolute top-2.5 xs:top-3 right-2.5 xs:right-3 font-mono text-xs text-white/50 select-none pointer-events-none z-20">+</span>
      <span className="absolute bottom-2.5 xs:bottom-3 left-2.5 xs:left-3 font-mono text-xs text-white/50 select-none pointer-events-none z-20">+</span>
      <span className="absolute bottom-2.5 xs:bottom-3 right-2.5 xs:right-3 font-mono text-xs text-white/50 select-none pointer-events-none z-20">+</span>
    </div>
  );
}

export default function FleetHero() {
  const [photoStep, setPhotoStep] = useState(0);

  // Staggered auto-rotation cycling through the 6 fleet pictures
  useEffect(() => {
    const timer = setInterval(() => {
      setPhotoStep((prev) => (prev + 1) % FLEET_IMAGES.length);
    }, 4500);

    return () => clearInterval(timer);
  }, []);

  return (
    <section className="w-full overflow-hidden pt-12 sm:pt-16">
      
      <div className="container-layout flex flex-col items-center gap-7 text-center">
        
        {/* Main Headline */}
        <h1 className="text-balance text-[2.25rem] font-extrabold leading-[1.08] tracking-tight text-zinc-950 sm:text-5xl lg:text-[3.5rem] dark:text-white">
          <span className="block">
            Free Your Operations from Roadside Stress
          </span>
          <span className="inline-block">
            <span>Manage Your Entire Fleet – </span>
            <span className="font-serif italic font-normal text-[var(--brand-primary)]">
              We do it all
            </span>
          </span>
        </h1>

        <div className="flex w-full flex-col items-center gap-5">
          <div className="flex w-full flex-col justify-center gap-3 xs:w-auto xs:flex-row sm:gap-4">
            <Button href="#create-fleet-account" arrow>
              Register Fleet
            </Button>
            <Button href={LOGIN_URL} variant="secondary">
              Sign In to Fleet
            </Button>
          </div>
          <span className="text-sm font-medium text-zinc-600 dark:text-zinc-400">Your Safety — Our Mission</span>
        </div>

      </div>


      {/* ========================================================================
          THREE FANNED CARDS (CLEAN PICTURES ONLY)
          - Responsive aspect-[3/4] & fluid widths
          - Initial landing shows top ~half height of the cards
          - Scrolling reveals the full height of the cards
          - Rotates through 6 authentic fleet pictures cleanly
          ======================================================================== */}
      <div className="relative w-full flex items-start justify-center mt-8 sm:mt-14 pb-6 sm:pb-10 px-2 sm:px-4 overflow-visible">
        <div className="relative flex items-start justify-center w-full max-w-[1440px] select-none">
          {CARDS_CONFIG.map((config) => {
            const currentImg = FLEET_IMAGES[(config.initialIndex + photoStep) % FLEET_IMAGES.length];
            return (
              <FleetPhotoCard
                key={config.id}
                config={config}
                currentImage={currentImg}
              />
            );
          })}
        </div>
      </div>

    </section>
  );
}
