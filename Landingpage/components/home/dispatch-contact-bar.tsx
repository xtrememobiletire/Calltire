import { Mail } from "lucide-react";

export default function DispatchContactBar() {
  return (
    <section
      aria-label="Fleet dispatch contact"
      className="w-full border-b border-black/10 bg-white dark:border-white/10 dark:bg-[#0c0d10]"
    >
      <div className="container-layout flex flex-wrap items-center justify-center gap-x-3 py-2 text-sm sm:text-[15px]">
        <span className="font-bold text-zinc-950 dark:text-white">24/7 Fleet Dispatch:</span>
        <a
          href="mailto:info@calltire.net"
          className="inline-flex min-h-11 items-center gap-2 font-semibold text-zinc-700 transition-colors hover:text-[var(--brand-primary)] dark:text-zinc-300"
        >
          <Mail aria-hidden="true" className="size-4 text-[var(--brand-primary)]" />
          info@calltire.net
        </a>
      </div>
    </section>
  );
}
