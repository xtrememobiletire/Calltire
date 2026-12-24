import type { ReactNode } from 'react';
import Panel from '../../ui/Panel';
import { cn } from '../../../utils/cn';

interface ChartPanelProps {
  title: string;
  /** Replaces the chart while loading, on error, or when there is nothing to draw. */
  message?: string;
  legend?: { label: string; color: string }[];
  children: ReactNode;
  className?: string;
}

/** White surface for one chart. Keeps its height whatever it shows, so the page does not jump. */
export default function ChartPanel({ title, message, legend, children, className }: ChartPanelProps) {
  return (
    <Panel title={title} className={cn('flex min-w-0 flex-col', className)}>
      <div className="flex min-h-64 flex-1 flex-col justify-center p-4 sm:p-5">
        {message ? <p className="text-center text-[13px] text-slate-500">{message}</p> : children}
        {legend && !message && (
          <ul className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-slate-600">
            {legend.map(({ label, color }) => (
              <li key={label} className="flex items-center gap-1.5">
                <span aria-hidden="true" className="size-2.5 rounded-[3px]" style={{ backgroundColor: color }} />
                {label}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Panel>
  );
}
