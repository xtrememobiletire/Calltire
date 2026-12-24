import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

interface PanelProps {
  title: string;
  /** Shown next to the title, for lists. */
  count?: number;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}

/** Titled white surface. The body has no padding, so rows and tables can reach the edges. */
export default function Panel({ title, count, action, children, className }: PanelProps) {
  return (
    <section className={cn('overflow-clip rounded-xl border border-slate-200 bg-white', className)}>
      <header className="flex min-h-13 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-slate-200 px-4 py-2.5 sm:px-5">
        <h2 className="text-[15px] font-semibold leading-6 text-slate-900">
          {title}
          {count !== undefined && <span className="ml-2 font-medium tabular-nums text-slate-500">{count}</span>}
        </h2>
        {action}
      </header>
      {children}
    </section>
  );
}
