interface ChartTooltipProps {
  title: string;
  rows: { label: string; value: string; color?: string }[];
}

export default function ChartTooltip({ title, rows }: ChartTooltipProps) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg">
      <p className="mb-1 text-slate-500">{title}</p>
      {rows.map(({ label, value, color }) => (
        <p key={label} className="flex items-center gap-2 leading-5">
          {color && <span aria-hidden="true" className="h-0.5 w-3 rounded-full" style={{ backgroundColor: color }} />}
          <span className="font-semibold tabular-nums text-slate-900">{value}</span>
          <span className="text-slate-500">{label}</span>
        </p>
      ))}
    </div>
  );
}
