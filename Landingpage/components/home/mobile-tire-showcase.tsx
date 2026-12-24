import { Section, SectionHeading } from "@/components/layout/section";
import Button from "@/components/ui/button";

export default function MobileTireShowcase() {
  return (
    <Section tone="raised">
      <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <div>
          <SectionHeading
            eyebrow="On-Site Mobile Workshop"
            title="Equipped for"
            accent="every roadside emergency"
            className="mb-6"
          />
          <p className="max-w-xl text-base leading-relaxed text-zinc-600 sm:text-lg dark:text-zinc-400">
            CALL TIRE Inc. brings certified tire technicians, precision mounting equipment, and digital balancing
            directly to your home, office, or emergency roadside location.
          </p>
          <Button href="/services" variant="secondary" arrow className="mt-8">
            Explore On-Site Services
          </Button>
        </div>

        <figure className="group relative overflow-hidden rounded-lg bg-zinc-950">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://res.cloudinary.com/ebjikx52/image/upload/v1792426893/xtreme/landing/wheel-car_jpg.png"
            alt="Close-up of a car wheel during on-site tire service"
            loading="lazy"
            decoding="async"
            className="aspect-[4/5] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 sm:aspect-[4/3] lg:aspect-[5/6] lg:max-h-[580px]"
          />
          <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/80 to-transparent p-6 pt-20 text-white sm:p-8 sm:pt-24">
            <p className="text-sm text-zinc-300">Professional On-Site Mounting</p>
            <p className="mt-1 text-xl font-bold leading-tight tracking-tight">Next-Gen Mobile Bay Unit</p>
            <p className="mt-2 max-w-md text-[15px] leading-relaxed text-zinc-300">
              Commercial tire changers, dynamic computer balancing, and fast roadside blowout recovery.
            </p>
          </figcaption>
        </figure>
      </div>
    </Section>
  );
}
