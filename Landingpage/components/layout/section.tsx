"use client";

import type { ReactNode } from "react";
import { motion } from "framer-motion";

const TONES = {
  plain: "",
  raised: "bg-white dark:bg-[#0c0d10]",
};

interface SectionProps {
  children: ReactNode;
  tone?: keyof typeof TONES;
  className?: string;
}

/** Full-width band with the shared page width and vertical spacing. */
export function Section({ children, tone = "plain", className = "" }: SectionProps) {
  return (
    <section className={`relative w-full section-y ${TONES[tone]} ${className}`}>
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="container-layout"
      >
        {children}
      </motion.div>
    </section>
  );
}

interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  /** Ends the title in the serif italic brand style */
  accent: string;
  description?: string;
  align?: "left" | "center";
  className?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  accent,
  description,
  align = "left",
  className = "mb-10 sm:mb-14",
}: SectionHeadingProps) {
  const centered = align === "center";

  return (
    <div
      className={`flex flex-col gap-4 ${
        centered ? "items-center text-center" : "md:flex-row md:items-end md:justify-between md:gap-12"
      } ${className}`}
    >
      <div>
        {eyebrow && (
          <div className={`mb-3 flex items-center gap-2.5 ${centered ? "justify-center" : ""}`}>
            <span className="size-2.5 shrink-0 bg-zinc-950 dark:bg-[var(--brand-primary)]" />
            <span className="text-xs sm:text-sm font-bold tracking-widest uppercase text-zinc-700 dark:text-zinc-300">
              {eyebrow}
            </span>
          </div>
        )}
        <h2 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold leading-[1.12] tracking-tight text-balance text-zinc-950 dark:text-white">
          {title}{" "}
          <span className="font-serif italic font-normal text-[var(--brand-primary)]">{accent}</span>
        </h2>
      </div>
      {description && (
        <p className="max-w-md text-base sm:text-lg leading-relaxed text-zinc-600 dark:text-zinc-400">{description}</p>
      )}
    </div>
  );
}
