import { Section, SectionHeading } from "@/components/layout/section";
import Button from "@/components/ui/button";

const FLEET_BENEFITS = [
  "Manage your fleet and drivers in one place.",
  "Enjoy fixed pricing with no surprises.",
  "Get simple weekly billing and invoices.",
  "Get reliable 24/7 roadside assistance.",
];

export default function FleetBanner() {
  return (
    <Section tone="raised">
      <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <figure className="group relative overflow-hidden rounded-lg bg-zinc-950 lg:order-last">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://res.cloudinary.com/ebjikx52/image/upload/v1792426887/xtreme/landing/tire-shop_jpg.jpg"
            alt="Stacked tires ready for fitting"
            loading="lazy"
            decoding="async"
            className="aspect-[4/5] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 sm:aspect-[4/3] lg:aspect-[5/6] lg:max-h-[580px]"
          />
          <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/80 to-transparent p-6 pt-20 text-white sm:p-8 sm:pt-24">
            <p className="text-sm text-zinc-300">Single Master Invoice</p>
            <p className="mt-1 text-xl font-bold leading-tight tracking-tight">Dedicated Fleet Command</p>
            <p className="mt-2 max-w-md text-[15px] leading-relaxed text-zinc-300">
              Priority on-site scheduling, automatic telemetry logs, and dedicated B2B account managers.
            </p>
          </figcaption>
        </figure>

        <div>
          <SectionHeading eyebrow="Fleet Solutions" title="Built for" accent="fleet managers" className="mb-6" />
          <ul className="divide-y divide-black/10 border-y border-black/10 dark:divide-white/10 dark:border-white/10">
            {FLEET_BENEFITS.map((benefit) => (
              <li
                key={benefit}
                className="flex items-center gap-4 py-4 text-base text-zinc-800 sm:text-lg dark:text-zinc-200"
              >
                <span className="size-2 shrink-0 bg-[var(--brand-primary)]" />
                {benefit}
              </li>
            ))}
          </ul>
          <Button href="/fleet-solutions#create-fleet-account" arrow className="mt-8">
            Register Your Fleet
          </Button>
        </div>
      </div>
    </Section>
  );
}
