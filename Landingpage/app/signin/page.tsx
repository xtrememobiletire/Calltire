"use client";

import { useEffect } from "react";
import PageShell from "@/components/layout/page-shell";
import Button from "@/components/ui/button";
import { LOGIN_URL } from "@/lib/config";

export default function SignInPage() {
  const loginUrl = LOGIN_URL;

  useEffect(() => {
    window.location.replace(loginUrl);
  }, [loginUrl]);

  return (
    <PageShell>
      <div className="container-layout flex flex-1 flex-col items-center justify-center py-20 text-center">
        <div className="flex items-center gap-2.5 mb-3.5">
          <span className="w-3 h-3 bg-black dark:bg-[var(--brand-primary)] inline-block shrink-0 rounded-none shadow-sm" />
          <span className="text-xs sm:text-sm font-bold tracking-widest uppercase text-zinc-800 dark:text-zinc-200 font-sans">
            Fleet and Member Portal
          </span>
        </div>
        <h1 className="mb-5 text-balance text-[2.25rem] font-extrabold leading-[1.08] tracking-tight text-zinc-950 sm:text-5xl lg:text-[3.5rem] dark:text-white">
          Redirecting to Portal...
        </h1>
        <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-400 max-w-2xl mx-auto leading-relaxed font-normal mb-8">
          Access your fleet dashboard, track active service requests, and view consolidated billing.
        </p>

        <Button href={loginUrl} arrow>
          Continue to Portal Login
        </Button>
      </div>
    </PageShell>
  );
}
