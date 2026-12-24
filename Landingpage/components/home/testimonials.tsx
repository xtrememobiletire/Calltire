"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Section, SectionHeading } from "@/components/layout/section";

interface TestimonialItem {
  id: string;
  name: string;
  role: string;
  company: string;
  quote: string;
  avatarSrc: string;
  avatarAlt: string;
}

const TESTIMONIALS: TestimonialItem[] = [
  {
    id: "jennifer",
    name: "Jennifer Walsh",
    role: "Director of Fleet Operations",
    company: "Apex Freight Logistics",
    avatarSrc: "https://res.cloudinary.com/ebjikx52/image/upload/v1792426721/xtreme/landing/avatar-1_jpg.jpg",
    avatarAlt: "Jennifer Walsh - Apex Freight",
    quote:
      "CALL TIRE Inc. completely transformed how our commercial logistics operations run. Roadside blowout downtime dropped by 65% and our drivers are back on the highway in under 40 minutes.",
  },
  {
    id: "marcus",
    name: "Marcus Vance",
    role: "Regional Dispatch Manager",
    company: "Metro Delivery Express",
    avatarSrc: "https://res.cloudinary.com/ebjikx52/image/upload/v1792426721/xtreme/landing/avatar-2_jpg.jpg",
    avatarAlt: "Marcus Vance - Metro Delivery",
    quote:
      "Having certified mechanics service our 48 delivery vans right at the depot during driver shift changeovers has been a total game changer. Zero yard disruption, zero lost driver hours.",
  },
  {
    id: "elena",
    name: "Elena Rostova",
    role: "Fleet Maintenance Lead",
    company: "Titan Heavy Haulage",
    avatarSrc: "https://res.cloudinary.com/ebjikx52/image/upload/v1792426722/xtreme/landing/avatar-3_jpg.jpg",
    avatarAlt: "Elena Rostova - Titan Heavy Haulage",
    quote:
      "The automated tread depth telemetry and bi-weekly master billing gave our management team absolute transparency. Their expert mobile mechanics are the best in the industry.",
  },
  {
    id: "david",
    name: "David Morales",
    role: "Operations Director",
    company: "Vanguard Contractor Fleet",
    avatarSrc: "https://res.cloudinary.com/ebjikx52/image/upload/v1792426723/xtreme/landing/avatar-4_jpg.jpg",
    avatarAlt: "David Morales - Vanguard Contractor",
    quote:
      "Whether it's an emergency flat on I-95 or scheduled skid steer and work van tire rotations across job sites, CALL TIRE Inc. is always on site before our paperwork is even finished.",
  },
];

const RADIUS = 31;
const CIRCUMFERENCE = 194.78; // 2 * Math.PI * 31

export default function Testimonials() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const handleSelectClient = (index: number) => {
    setActiveIndex(index);
  };

  const current = TESTIMONIALS[activeIndex];

  return (
    <Section>
      <SectionHeading eyebrow="Trusted by commercial teams" title="What our clients" accent="say" />
      <div onMouseEnter={() => setIsPaused(true)} onMouseLeave={() => setIsPaused(false)}>
        <div className="flex flex-col gap-8 border-t border-black/15 pt-10 lg:flex-row lg:items-start lg:gap-16 dark:border-white/15">
          {/* Client Avatar Row with Smooth SVG Progress Ring */}
          <div className="flex shrink-0 items-center gap-3 select-none">
            {TESTIMONIALS.map((item, idx) => {
              const isActive = idx === activeIndex;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectClient(idx)}
                  aria-label={`Show the review by ${item.name}, ${item.company}`}
                  aria-pressed={isActive}
                  className="flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
                >
                  {isActive ? (
                    /* Active Avatar with SVG Circular Progress Ring */
                    <div className="relative w-12 h-12 xs:w-14 xs:h-14 sm:w-16 sm:h-16 flex items-center justify-center">
                      <svg
                        className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
                        viewBox="0 0 72 72"
                      >
                        {/* Background track circle */}
                        <circle
                          cx="36"
                          cy="36"
                          r={RADIUS}
                          fill="none"
                          className="stroke-zinc-200 dark:stroke-zinc-800"
                          strokeWidth="2.5"
                        />
                        {/* Smooth GPU Animated Progress Circle with freeze-in-place pause-on-hover */}
                        <circle
                          key={item.id}
                          cx="36"
                          cy="36"
                          r={RADIUS}
                          fill="none"
                          stroke="var(--brand-primary)"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeDasharray={CIRCUMFERENCE}
                          style={{
                            "--ring-circumference": `${CIRCUMFERENCE}px`,
                            animation: "progress-ring-draw 5s linear forwards",
                            animationPlayState: isPaused ? "paused" : "running",
                          } as React.CSSProperties}
                          onAnimationEnd={() =>
                            setActiveIndex((curr) => (curr + 1) % TESTIMONIALS.length)
                          }
                          className="shadow-sm"
                        />
                      </svg>

                      {/* Active Portrait Photo */}
                      <div className="w-9 h-9 xs:w-11 xs:h-11 sm:w-12 sm:h-12 rounded-full overflow-hidden shadow-md border-2 border-white dark:border-black/50">
                        <img
                          src={item.avatarSrc}
                          alt={item.avatarAlt}
                          className="w-full h-full object-cover object-center"
                        />
                      </div>
                    </div>
                  ) : (
                    /* Inactive Avatar */
                    <div className="w-8 h-8 xs:w-9 xs:h-9 sm:w-11 sm:h-11 rounded-full overflow-hidden border border-black/15 dark:border-white/15 opacity-60 hover:opacity-100 transition-all duration-300 grayscale hover:grayscale-0 hover:scale-105">
                      <img
                        src={item.avatarSrc}
                        alt={item.avatarAlt}
                        className="w-full h-full object-cover object-center"
                      />
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Active Testimonial Quote & Author Bio */}
          <div className="min-h-[15rem] min-w-0 flex-1 sm:min-h-[11rem]">
            <AnimatePresence mode="wait">
              <motion.div
                key={current.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.25, ease: "easeOut" }}
                className="space-y-6"
              >
                {/* Quote Text */}
                <p className="max-w-4xl text-xl font-medium leading-relaxed tracking-tight text-zinc-900 sm:text-2xl dark:text-white">
                  &ldquo;{current.quote}&rdquo;
                </p>

                {/* Author Credentials */}
                <div className="text-base text-zinc-600 dark:text-zinc-400">
                  <span className="font-bold text-[var(--neutral-dark)]">
                    {current.name}
                  </span>
                  <span>, {current.role}, </span>
                  <span className="font-semibold text-[var(--neutral-dark)]">
                    {current.company}
                  </span>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </Section>
  );
}
