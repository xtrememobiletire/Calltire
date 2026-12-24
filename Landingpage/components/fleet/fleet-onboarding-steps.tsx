"use client";

import React, { useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { Section, SectionHeading } from "@/components/layout/section";
import Button from "@/components/ui/button";

interface OnboardingStep {
  id: string;
  stepNumber: string;
  title: string;
  description: string;
  ctaText: string;
  ctaHref: string;
  imageSrc: string;
  imageAlt: string;
  badge: string;
  telemetryTag: string;
  summaryText: string;
}

const ONBOARDING_STEPS: OnboardingStep[] = [
  {
    id: "step-1",
    stepNumber: "01",
    title: "Apply for an Approved B2B Account",
    description:
      "Submit your company details to receive your dedicated Fleet Account Code and portal login.",
    ctaText: "Apply for B2B Account",
    ctaHref: "#create-fleet-account",
    imageSrc: "https://res.cloudinary.com/ebjikx52/image/upload/v1792426883/xtreme/landing/service-tire-change_jpg.jpg",
    imageAlt: "Commercial Mobile Tire Service Van Workshop",
    badge: "B2B FLEET OPERATIONS",
    telemetryTag: "Dedicated Account Code",
    summaryText:
      "Specialized tire programs for commercial fleets. Minimize downtime, prevent delays, and keep your operations running smoothly with our expert service.",
  },
  {
    id: "step-2",
    stepNumber: "02",
    title: "Add Your Vehicles and Drivers",
    description:
      "Register your entire fleet in one dashboard by uploading your commercial vehicles, license plates, and assigned driver details.",
    ctaText: "Upload Fleet Roster",
    ctaHref: "#create-fleet-account",
    imageSrc: "https://res.cloudinary.com/ebjikx52/image/upload/v1792426863/xtreme/landing/fleet-trucks_jpg.jpg",
    imageAlt: "Commercial Fleet Vehicles Lined Up",
    badge: "FLEET ASSET ROSTER",
    telemetryTag: "One-Dashboard Management",
    summaryText:
      "Centralized fleet management. Easily manage vehicle specs, tire sizing, and assigned drivers with one-click roster updates.",
  },
  {
    id: "step-3",
    stepNumber: "03",
    title: "Automated Dispatch and Tracking",
    description:
      "Your drivers call us directly when stuck—track live repair status from your portal and pay via consolidated weekly invoices.",
    ctaText: "Explore Live Portal",
    ctaHref: "https://app.calltire.net/login",
    imageSrc: "/images/semi-truck.jpg",
    imageAlt: "Black semi truck with a red trailer",
    badge: "LIVE GPS TELEMETRY",
    telemetryTag: "24/7 Roadside Response",
    summaryText:
      "24/7 priority commercial roadside dispatch. Live technician GPS tracking and consolidated weekly billing.",
  },
];

export default function FleetOnboardingSteps() {
  const [activeStepId, setActiveStepId] = useState<string>("step-1");
  const activeStep =
    ONBOARDING_STEPS.find((s) => s.id === activeStepId) || ONBOARDING_STEPS[0];

  const handleCtaClick = (stepId: string) => {
    if (stepId === "step-3") {
      window.location.assign("https://app.calltire.net/login");
    } else {
      const target = document.getElementById("create-fleet-account");
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  };

  return (
    <Section>
      <SectionHeading
        eyebrow="Fleet Solutions"
        title="Get Your Fleet"
        accent="Protected"
        description="At CALL TIRE Inc., keep your commercial fleet moving 24/7 with live dispatch and zero downtime."
      />

      {/* Main Split Layout: Left Accordion Steps + Right Picture Box */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-start">
        {/* Left Column: Interactive Step Accordion */}
        <div className="lg:col-span-6 flex flex-col divide-y divide-zinc-300 dark:divide-zinc-800 border-t border-b border-zinc-300 dark:border-zinc-800">
          {ONBOARDING_STEPS.map((step) => {
            const isActive = step.id === activeStepId;

            return (
              <div
                key={step.id}
                className={`transition-all duration-300 relative ${
                  isActive
                    ? "bg-red-500/[0.04] dark:bg-red-500/[0.08]"
                    : "hover:bg-zinc-50 dark:hover:bg-zinc-900/40"
                }`}
              >
                {/* Active Left Indicator Bar */}
                {isActive && (
                  <span className="absolute left-0 top-0 bottom-0 w-1.5 bg-[var(--brand-primary)]" />
                )}

                <button
                  type="button"
                  onClick={() => setActiveStepId(step.id)}
                  aria-expanded={isActive}
                  className="w-full p-4 xs:p-6 sm:p-7 text-left flex items-center justify-between gap-3 sm:gap-4 cursor-pointer min-h-[48px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-current"
                >
                  <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
                    <span className="font-mono text-xs sm:text-sm text-zinc-400 dark:text-zinc-500 font-bold shrink-0">
                      {step.stepNumber}
                    </span>
                    <h3 className="text-lg sm:text-xl font-bold tracking-tight text-zinc-950 dark:text-white">
                      {step.title}
                    </h3>
                  </div>

                  {/* Circular Action Indicator */}
                  <div
                    className={`w-8 h-8 xs:w-9 xs:h-9 rounded-full flex items-center justify-center shrink-0 border transition-all duration-300 cursor-pointer ${
                      isActive
                        ? "bg-[var(--brand-primary)] text-white border-[var(--brand-primary)]"
                        : "bg-white dark:bg-zinc-900 text-zinc-400 dark:text-zinc-500 border-zinc-300 dark:border-zinc-700 hover:border-zinc-500 hover:text-zinc-900 dark:hover:text-white"
                    }`}
                  >
                    <ArrowRight
                      className={`w-3.5 h-3.5 xs:w-4 xs:h-4 transition-transform duration-300 ${
                        isActive ? "rotate-90" : "rotate-0"
                      }`}
                    />
                  </div>
                </button>

                {/* Expanded Content for Active Step */}
                <AnimatePresence initial={false}>
                  {isActive && (
                    <motion.div
                      key={`content-${step.id}`}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="px-4 xs:px-6 pb-6 sm:px-7 sm:pb-8 pt-0 pl-8 xs:pl-12 sm:pl-16 space-y-3 sm:space-y-4">
                        <p className="text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
                          {step.description}
                        </p>
                        <div className="pt-1 sm:pt-2">
                          <Button onClick={() => handleCtaClick(step.id)} arrow>
                            {step.ctaText}
                          </Button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>

        {/* Right Column: Picture Box + Bottom Bordered Text Box (matching Wireframe) */}
        <div className="lg:col-span-6">
          <div className="relative flex flex-col overflow-hidden rounded-lg bg-white dark:bg-[#0c0d10]">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeStep.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className="w-full flex flex-col"
              >
                {/* Top Compartment: Picture Box with Telemetry */}
                <div className="relative w-full h-48 xs:h-60 sm:h-72 lg:h-80 overflow-hidden bg-zinc-950 shrink-0">
                  <Image
                    src={activeStep.imageSrc}
                    alt={activeStep.imageAlt}
                    fill
                    unoptimized
                    className="object-cover object-center transition-transform duration-700 ease-out hover:scale-105"
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    priority
                  />
                  {/* Subtle Vignette Gradient */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent pointer-events-none" />
                </div>

                {/* Bottom Compartment: Bordered Text Box matching Wireframe (Simple modern font) */}
                <div className="p-6 sm:p-8">
                  <p className="text-base leading-relaxed text-zinc-600 sm:text-lg dark:text-zinc-300">
                    {activeStep.summaryText}
                  </p>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </Section>
  );
}
