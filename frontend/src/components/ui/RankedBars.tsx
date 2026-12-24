interface RankedBarsProps {
  items: { id: string; label: string; value: number; note?: string }[];
  format?: (value: number) => string;
}

/** One bar per row against the largest value, with the figure written out. Pass the items largest first. */
export default function RankedBars({ items, format = (value) => value.toLocaleString('en-US') }: RankedBarsProps) {
  const largest = Math.max(...items.map((item) => item.value), 1);
  return (
    <ul className="space-y-4">
      {items.map(({ id, label, value, note }) => (
        <li key={id}>
          <div className="flex items-baseline justify-between gap-3 text-[13px] leading-5">
            <span className="min-w-0 truncate text-slate-700" title={label}>
              {label}
              {note && <span className="ml-2 text-xs text-slate-500">{note}</span>}
            </span>
            <span className="shrink-0 font-semibold tabular-nums text-slate-900">{format(value)}</span>
          </div>
          <div aria-hidden="true" className="mt-1.5 h-2 rounded-r bg-slate-100">
            <div className="h-full rounded-r bg-blue-600" style={{ width: `${(value / largest) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
