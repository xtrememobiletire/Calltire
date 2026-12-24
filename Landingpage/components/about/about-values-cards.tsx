import { ShieldCheck, BadgeCheck, Wrench } from "lucide-react";
import { Section, SectionHeading } from "@/components/layout/section";
import PhotoCard from "@/components/ui/photo-card";

const VALUES_ITEMS = [
  {
    title: "Trust and Honesty",
    description:
      "Fixed, upfront pricing with zero hidden emergency fees. We provide honest estimates before any wrench turns—you only pay for what your vehicle truly needs.",
    image: "https://res.cloudinary.com/ebjikx52/image/upload/v1792426894/xtreme/landing/wheel-detail_jpg.jpg",
    note: "Fixed Transparent Pricing",
    icon: <ShieldCheck className="size-6" strokeWidth={1.75} />,
  },
  {
    title: "Quality and Reliability",
    description:
      "Available 24/7 across the USA and Canada with safety-tested tires, computerized laser dynamic wheel balancers, and commercial-grade mobile bay gear.",
    image: "https://res.cloudinary.com/ebjikx52/image/upload/v1792426873/xtreme/landing/mobile-tire-service_jpg.jpg",
    note: "Commercial-Grade Gear",
    icon: <BadgeCheck className="size-6" strokeWidth={1.75} />,
  },
  {
    title: "Expertise and Results",
    description:
      "Over 15+ years of certified mobile technician experience getting daily commuter cars, commercial fleets, and heavy equipment back on the road fast.",
    image: "https://res.cloudinary.com/ebjikx52/image/upload/v1792426886/xtreme/landing/tire-service-wheel_jpg.jpg",
    note: "Master Certified Technicians",
    icon: <Wrench className="size-6" strokeWidth={1.75} />,
  },
];

export default function AboutValuesCards() {
  return (
    <Section tone="raised">
      <SectionHeading
        eyebrow="About Us"
        title="Our"
        accent="Core Values"
        description="At CALL TIRE Inc., our mission is simple: to do what’s best for our customers and their vehicles."
      />
      <div className="grid gap-5 md:grid-cols-2 lg:gap-6 xl:grid-cols-3 md:max-xl:[&>*:last-child]:col-span-2 md:max-xl:[&>*:last-child_p]:min-h-0">
        {VALUES_ITEMS.map((item) => (
          <PhotoCard key={item.title} {...item} />
        ))}
      </div>
    </Section>
  );
}
