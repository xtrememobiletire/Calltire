import type { ReactNode } from 'react';

/** Placeholder rows for a list that is loading. */
export function ListSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label} className="animate-pulse divide-y divide-slate-100">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="flex gap-6 px-4 py-5 sm:px-5">
          <div className="h-4 w-28 rounded bg-slate-100" />
          <div className="h-4 flex-1 rounded bg-slate-100" />
          <div className="h-4 w-20 rounded bg-slate-100" />
        </div>
      ))}
    </div>
  );
}

/** Shown in place of the rows when a list is empty or could not load. */
export function ListMessage({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return (
    <div className="px-4 py-14 text-center">
      <p className="text-[15px] font-semibold text-slate-900">{title}</p>
      <p className="mt-1 text-[13px] text-slate-600">{text}</p>
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}
