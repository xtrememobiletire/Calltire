import Image from "next/image";
import { Section, SectionHeading } from "@/components/layout/section";
import Button from "@/components/ui/button";

const LOCATIONS = [
  {
    name: "United Kingdom",
    flag: "https://res.cloudinary.com/ebjikx52/image/upload/v1792426850/xtreme/landing/flags/uk_svg.svg",
    email: "info@calltire.net",
  },
  {
    name: "United States",
    flag: "https://res.cloudinary.com/ebjikx52/image/upload/v1792426853/xtreme/landing/flags/us_svg.svg",
    email: "info@calltire.net",
  },
  {
    name: "Canada",
    flag: "https://res.cloudinary.com/ebjikx52/image/upload/v1792426848/xtreme/landing/flags/ca_svg.svg",
    email: "info@calltire.net",
  },
];

export default function AboutContactLocations() {
  return (
    <Section>
      <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
        <div>
          <SectionHeading eyebrow="Direct Contact and Support" title="Get In" accent="Touch" className="mb-6" />
          <p className="text-base leading-relaxed text-zinc-600 sm:text-lg dark:text-zinc-400">
            Book Now or Request a Quote
          </p>
          <Button href="/booking" arrow className="mt-8">
            Schedule Immediate Service
          </Button>
        </div>

        <ul className="divide-y divide-black/15 border-y border-black/15 dark:divide-white/15 dark:border-white/15">
          {LOCATIONS.map((location) => (
            <li key={location.name} className="flex items-center gap-5 py-5">
              <Image
                src={location.flag}
                alt=""
                width={56}
                height={56}
                unoptimized
                className="size-12 shrink-0 rounded-full border border-black/10 object-cover sm:size-14 dark:border-white/15"
              />
              <div className="min-w-0">
                <h3 className="text-lg font-bold tracking-tight text-zinc-950 dark:text-white">{location.name}</h3>
                <a
                  href={`mailto:${location.email}`}
                  className="inline-block py-1 text-base text-zinc-600 transition-colors hover:text-[var(--brand-primary)] dark:text-zinc-400"
                >
                  {location.email}
                </a>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}
