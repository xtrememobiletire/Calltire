import type { ReactNode } from 'react';

/** Empty or failed list, shown in place of the rows. */
export default function ListMessage({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return (
    <div className="px-4 py-14 text-center">
      <p className="text-[15px] font-semibold text-slate-900">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-[13px] text-slate-600">{text}</p>
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}

export function LoadingRows({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label} className="animate-pulse divide-y divide-slate-100">
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i} className="flex gap-6 px-4 py-5 sm:px-5">
          <div className="h-4 flex-1 rounded bg-slate-100" />
          <div className="h-4 w-28 rounded bg-slate-100" />
          <div className="h-4 w-20 rounded bg-slate-100" />
        </div>
      ))}
    </div>
  );
}
