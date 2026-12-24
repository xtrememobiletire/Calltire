import Image from "next/image";
import { Mail } from "lucide-react";
import Button from "@/components/ui/button";

export default function FleetDowntimeBanner() {
  return (
    <section className="relative w-full overflow-hidden bg-black text-white">
      <Image
        src="/images/semi-truck.jpg"
        alt=""
        fill
        unoptimized
        className="object-cover object-center opacity-40"
        sizes="100vw"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-black via-black/80 to-black/40" />

      <div className="container-layout section-y relative">
        <div className="mb-4 flex items-center gap-2.5">
          <span className="size-2.5 shrink-0 bg-[var(--brand-primary)]" />
          <span className="text-xs font-bold tracking-widest uppercase text-zinc-300 sm:text-sm">
            National Commercial Coverage
          </span>
        </div>
        <h2 className="max-w-3xl text-3xl font-extrabold leading-[1.12] tracking-tight text-balance sm:text-4xl lg:text-5xl">
          Ready to Eliminate Fleet Downtime Across the{" "}
          <span className="font-serif font-normal italic text-[var(--brand-primary)]">USA, UK and Canada?</span>
        </h2>
        <div className="mt-8 flex flex-col gap-3 xs:flex-row sm:gap-4">
          <Button href="#create-fleet-account" arrow>
            Open Fleet Account
          </Button>
          <Button href="/booking" variant="light">
            Request Live Quote
          </Button>
        </div>
        <p className="mt-10 flex flex-wrap items-center gap-x-3 text-base text-zinc-300">
          24/7 Fleet Dispatch:
          <a
            href="mailto:info@calltire.net"
            className="inline-flex min-h-11 items-center gap-2 font-semibold text-white underline-offset-4 hover:underline"
          >
            <Mail aria-hidden="true" className="size-4" />
            info@calltire.net
          </a>
        </p>
      </div>
    </section>
  );
}
