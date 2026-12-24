"use client";

import React, { Suspense, useState } from "react";
import PageShell from "@/components/layout/page-shell";
import BookingModal from "@/components/booking/booking-modal";
import Button from "@/components/ui/button";
import { Wrench, ShieldCheck, Clock } from "lucide-react";

function BookingContent() {
  const [isModalOpen, setIsModalOpen] = useState(true);

  return (
    <PageShell>
      <div className="container-layout flex flex-1 flex-col items-center justify-center py-14 text-center sm:py-20">
        <div className="flex items-center gap-2.5 mb-2.5 sm:mb-3.5">
          <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 bg-[var(--brand-primary)] inline-block shrink-0 rounded-none shadow-sm" />
          <span className="text-xs sm:text-sm font-bold tracking-widest uppercase text-zinc-800 dark:text-zinc-200 font-sans">
            Online Booking &amp; 24/7 Dispatch
          </span>
        </div>
        <h1 className="mb-5 text-balance text-[2.25rem] font-extrabold leading-[1.08] tracking-tight text-zinc-950 sm:text-5xl lg:text-[3.5rem] dark:text-white">
          Book Your Mobile Tire Service
        </h1>
        <p className="mx-auto mb-8 max-w-2xl text-base leading-relaxed text-zinc-600 sm:text-lg dark:text-zinc-400">
          Schedule tire installation at your location or request immediate 24/7 roadside emergency dispatch.
        </p>

        <Button onClick={() => setIsModalOpen(true)} arrow>
          Open 24/7 Booking Calendar
        </Button>

        {/* Feature Badges */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 mt-14 w-full max-w-4xl text-left">
          <div className="rounded-lg bg-white p-6 dark:bg-[#0c0d10]">
            <Clock className="w-5 h-5 text-[var(--brand-primary)] mb-2" />
            <h2 className="text-lg font-bold tracking-tight text-zinc-900 dark:text-white">24/7 Availability</h2>
            <p className="mt-1 text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-400">
              Book anytime day or night. Emergency mobile units dispatched immediately.
            </p>
          </div>
          <div className="rounded-lg bg-white p-6 dark:bg-[#0c0d10]">
            <Wrench className="w-5 h-5 text-[var(--brand-primary)] mb-2" />
            <h2 className="text-lg font-bold tracking-tight text-zinc-900 dark:text-white">On-Site Service</h2>
            <p className="mt-1 text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-400">
              We arrive at your driveway, office parking, or highway shoulder fully equipped.
            </p>
          </div>
          <div className="rounded-lg bg-white p-6 dark:bg-[#0c0d10]">
            <ShieldCheck className="w-5 h-5 text-[var(--brand-primary)] mb-2" />
            <h2 className="text-lg font-bold tracking-tight text-zinc-900 dark:text-white">Live Tracking</h2>
            <p className="mt-1 text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-400">
              Your request lands directly in dispatch triage with live technician coordination.
            </p>
          </div>
        </div>

        {/* Booking Dialog */}
        <BookingModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          initialServiceTitle="Flat Tire Repair"
        />
      </div>
    </PageShell>
  );
}

export default function BookingView() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[var(--neutral-light)]" />}>
      <BookingContent />
    </Suspense>
  );
}
