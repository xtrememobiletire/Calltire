import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

interface PhotoCardProps {
  image: string;
  title: string;
  description: string;
  /** Short line under the description */
  note: string;
  icon?: ReactNode;
  /** Makes the whole card a link */
  href?: string;
  linkLabel?: string;
}

export default function PhotoCard({ image, title, description, note, icon, href, linkLabel }: PhotoCardProps) {
  return (
    <article className="group relative flex min-h-[460px] flex-col justify-end overflow-hidden rounded-lg bg-zinc-950 text-white lg:min-h-[520px]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={image}
        alt=""
        loading="lazy"
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/75 via-45% to-black/5" />

      <div className="relative p-6 sm:p-7">
        {icon && <div className="mb-3 text-white">{icon}</div>}
        <h3 className="text-2xl font-bold leading-tight tracking-tight">{title}</h3>
        <p className="mt-3 text-[15px] leading-relaxed text-zinc-300 md:min-h-[8.2em] lg:min-h-[6.5em]">{description}</p>
        <div className="mt-5 border-t border-white/20 pt-4 text-sm">
          <p className="text-zinc-300">{note}</p>
          {href && (
            <Link
              href={href}
              className="mt-3 inline-flex items-center gap-1.5 text-[15px] font-semibold after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-white"
            >
              {linkLabel}
              <ArrowUpRight
                aria-hidden="true"
                className="size-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
