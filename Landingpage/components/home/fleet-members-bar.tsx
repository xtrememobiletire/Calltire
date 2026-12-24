"use client";

import React from "react";
import { Truck, ShieldCheck, Navigation, Wrench, Package, Globe, HardHat, Activity } from "lucide-react";

interface FleetMember {
  id: string;
  name: string;
  icon: React.ReactNode;
}

const FLEET_MEMBERS: FleetMember[] = [
  {
    id: "class-8-semis",
    name: "Heavy-Duty Class 8 Semis",
    icon: <Truck className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={1.75} />,
  },
  {
    id: "commercial-box-trucks",
    name: "Commercial Box Trucks",
    icon: <Package className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={1.75} />,
  },
  {
    id: "last-mile-sprinters",
    name: "Last-Mile Sprinter Vans",
    icon: <Navigation className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={1.75} />,
  },
  {
    id: "municipal-vehicles",
    name: "Municipal Service Fleets",
    icon: <ShieldCheck className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={1.75} />,
  },
  {
    id: "contractor-flatbeds",
    name: "Contractor Flatbeds",
    icon: <Wrench className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={1.75} />,
  },
  {
    id: "construction-earthmoving",
    name: "Construction & Earthmoving",
    icon: <HardHat className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={1.75} />,
  },
  {
    id: "interstate-carriers",
    name: "Interstate Freight Carriers",
    icon: <Globe className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={1.75} />,
  },
  {
    id: "mobile-service-units",
    name: "24/7 Mobile Service Units",
    icon: <Activity className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={1.75} />,
  },
];

export default function FleetMembersBar() {
  return (
    <section
      aria-label="Commercial fleets serviced"
      className="w-full border-b border-black/10 bg-white dark:border-white/10 dark:bg-[#0c0d10]"
    >
      <div className="container-layout flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:gap-7">
        <div className="flex shrink-0 items-center gap-2.5 sm:border-r sm:border-black/15 sm:pr-7 dark:sm:border-white/15">
          <span className="size-2.5 bg-[var(--brand-primary)]" />
          <span className="text-base font-bold tracking-tight whitespace-nowrap text-[var(--neutral-dark)]">
            Commercial Fleets Serviced
          </span>
        </div>

        {/* Continuous Flowing Marquee Track with edge fade masks & pause on hover */}
        <div className="relative min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(to_right,transparent,white_32px,white_calc(100%-32px),transparent)]">
          <div className="animate-marquee hover:[animation-play-state:paused] gap-10 sm:gap-14">
            {/* Render items twice to ensure unbroken, infinite marquee cycle */}
            {[...FLEET_MEMBERS, ...FLEET_MEMBERS].map((member, index) => (
              <div
                key={`${member.id}-${index}`}
                className="flex shrink-0 items-center gap-3 text-zinc-600 select-none dark:text-zinc-400"
              >
                <div className="text-[var(--brand-primary)]">
                  {member.icon}
                </div>
                <span className="text-base font-semibold tracking-tight">
                  {member.name}
                </span>
              </div>
            ))}
          </div>
        </div>

      </div>
    </section>
  );
}
