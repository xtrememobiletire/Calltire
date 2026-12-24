import { Section, SectionHeading } from "@/components/layout/section";
import PhotoCard from "@/components/ui/photo-card";

const SERVICE_ITEMS = [
  {
    title: "24/7 Mobile Service",
    description:
      "Professional mobile tire services available around the clock. Our fully equipped mobile units are ready day or night to keep your fleet running.",
    note: "Emergency Roadside & On-Site Repair",
    image:
      "https://res.cloudinary.com/ebjikx52/image/upload/v1792426883/xtreme/landing/service-tire-change_jpg.jpg",
    linkLabel: "Request Dispatch",
    href: "/booking",
  },
  {
    title: "Fleet-Focused Solutions",
    description:
      "Specialized tire programs for commercial fleets. Minimize downtime, prevent delays, and keep your operations running smoothly with our expert service.",
    note: "Scheduled Shift Maintenance & Invoicing",
    image:
      "https://res.cloudinary.com/ebjikx52/image/upload/v1792426863/xtreme/landing/fleet-trucks_jpg.jpg",
    linkLabel: "Explore Fleet Plans",
    href: "/fleet-solutions",
  },
  {
    title: "Coast to Coast Coverage",
    description:
      "Serving VA, MD, KY, NC, TN, Washington DC, and Ontario Canada. Dependable on-site tire solutions wherever your vehicles operate.",
    note: "VA • MD • KY • NC • TN • DC • ON",
    image:
      "https://res.cloudinary.com/ebjikx52/image/upload/c_crop,g_west,w_0.5,h_0.62/v1792689325/xtreme/landing/coast-to-coast-coverage_jpg.jpg",
    linkLabel: "View Coverage Areas",
    href: "/services",
  },
];

export default function ServicesCards() {
  return (
    <Section>
      <SectionHeading eyebrow="CALL TIRE Inc. Solutions" title="Professional" accent="mobile tire services" />
      <div className="grid gap-5 md:grid-cols-2 lg:gap-6 xl:grid-cols-3 md:max-xl:[&>*:last-child]:col-span-2 md:max-xl:[&>*:last-child_p]:min-h-0">
        {SERVICE_ITEMS.map((item) => (
          <PhotoCard key={item.title} {...item} />
        ))}
      </div>
    </Section>
  );
}
