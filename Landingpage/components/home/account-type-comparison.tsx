"use client";

import { useState } from "react";
import { Section, SectionHeading } from "@/components/layout/section";
import {
  AccountKey,
  ACCOUNT_OPTIONS,
} from "./account-type/account-types";
import AccountAccordionItem from "./account-type/account-accordion-item";
import AccountPreviewCard from "./account-type/account-preview-card";

export default function AccountTypeComparison() {
  // Single active state: initially "fleet" as drawn in the wireframe,
  // or toggles between "fleet", "personal", and null.
  const [activeAccount, setActiveAccount] = useState<AccountKey | null>("fleet");

  const handleToggle = (key: AccountKey) => {
    setActiveAccount((prev) => (prev === key ? null : key));
  };

  const activeOption = activeAccount ? ACCOUNT_OPTIONS[activeAccount] : null;

  return (
    <Section>
      <SectionHeading
        title="Choose your"
        accent="account type"
        description="Professional mobile tire services available around the clock."
      />

      {/* Main Two-Column Interactive Layout matching Wireframe */}
      <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-16">
        
        {/* ======================================================== */}
        {/* LEFT COLUMN: Accordion Options (Fleet & Personal)        */}
        {/* ======================================================== */}
        <div>
          <div className="border-b border-black/15 dark:border-white/15">
            {/* 1. Fleet Manager Account Accordion Item */}
            <AccountAccordionItem
              option={ACCOUNT_OPTIONS.fleet}
              isOpen={activeAccount === "fleet"}
              onToggle={() => handleToggle("fleet")}
            />

            {/* 2. Personal Membership Accordion Item */}
            <AccountAccordionItem
              option={ACCOUNT_OPTIONS.personal}
              isOpen={activeAccount === "personal"}
              onToggle={() => handleToggle("personal")}
            />
          </div>
        </div>

        {/* ======================================================== */}
        {/* RIGHT COLUMN: Picture & Bottom Summary Box               */}
        {/* ======================================================== */}
        <div className="h-full">
          <AccountPreviewCard activeOption={activeOption} />
        </div>

      </div>
    </Section>
  );
}
