import { KeyRound, Radio, Truck, Zap } from "lucide-react";
import { Section, SectionHeading } from "@/components/layout/section";
import Button from "@/components/ui/button";

const FLEET_FEATURES = [
  {
    title: "Dedicated B2B Account Code",
    description:
      "Get a unique Fleet Code (e.g., XFC-526). Stranded drivers call our 24/7 dispatch directly—no out-of-pocket payments or calls to you.",
    icon: KeyRound,
  },
  {
    title: "Fleet Dispatch and Job Tracking",
    description:
      "Track active roadside jobs in real time—from technician assignment and IN_PROGRESS to COMPLETED—without picking up the phone.",
    icon: Radio,
  },
  {
    title: "Centralized Vehicle and Driver Roster",
    description:
      "Store all your commercial trucks, license plates, tire specs, and assigned drivers in one dashboard for faster dispatch.",
    icon: Truck,
  },
  {
    title: "Click Urgent and Scheduled Requests",
    description:
      "Book URGENT roadside rescue or STANDARD tire swaps, replacements, and oil changes from your portal in seconds.",
    icon: Zap,
  },
];

export default function FleetPortalFeatures() {
  return (
    <Section tone="raised">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.5fr] lg:gap-16">
        <div>
          <SectionHeading
            eyebrow="Fleet Solutions"
            title="Everything Included in Your"
            accent="Fleet Portal"
            className="mb-6"
          />
          <p className="max-w-md text-base leading-relaxed text-zinc-600 sm:text-lg dark:text-zinc-400">
            Eliminate roadside phone tag, out-of-pocket driver reimbursements, and operational delays. Everything your
            dispatch team needs in a single unified dashboard.
          </p>
          <Button href="#create-fleet-account" arrow className="mt-8">
            Setup Fleet Account
          </Button>
        </div>

        <ul className="grid gap-x-10 gap-y-10 sm:grid-cols-2">
          {FLEET_FEATURES.map(({ title, description, icon: Icon }) => (
            <li key={title} className="border-t border-black/15 pt-6 dark:border-white/15">
              <Icon aria-hidden="true" className="size-6 text-[var(--brand-primary)]" strokeWidth={1.75} />
              <h3 className="mt-4 text-xl font-bold leading-snug tracking-tight text-zinc-950 dark:text-white">
                {title}
              </h3>
              <p className="mt-2 text-base leading-relaxed text-zinc-600 dark:text-zinc-400">{description}</p>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}
