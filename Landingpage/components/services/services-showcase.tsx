"use client";

import React from "react";
import { Section, SectionHeading } from "@/components/layout/section";
import { SERVICE_CATEGORIES } from "./services-data";
import ServicesCategoryBlock from "./services-category-block";

export default function ServicesShowcase() {
  return (
    <Section>
      <SectionHeading
        eyebrow="Services Portfolio"
        title="What We"
        accent="Offer"
        description="At CALL TIRE Inc., our mission is simple: to do what's best for our customers and their vehicles."
      />

      <div className="flex flex-col gap-6 sm:gap-8">
        {SERVICE_CATEGORIES.map((category) => (
          <ServicesCategoryBlock key={category.id} category={category} />
        ))}
      </div>
    </Section>
  );
}
