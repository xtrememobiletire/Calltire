import type { ReactNode } from 'react';
import StatusDot from '../ui/StatusDot';
import { formatCents, invoiceDate, recordSymbol } from './invoiceDisplay';

export interface UnbilledJob {
  id: string;
  jobCode: string;
  status?: string;
  currency?: string;
  totalCents?: number;
  [key: string]: any;
}

interface UnbilledJobsProps {
  jobs: UnbilledJob[];
  selectedIds: string[];
  onToggle: (jobId: string) => void;
  onToggleAll: () => void;
  /** Shown at the end of the selection bar. */
  children: ReactNode;
}

/** Fleet jobs without an invoice, picked with checkboxes to go on one invoice. */
export default function UnbilledJobs({ jobs, selectedIds, onToggle, onToggleAll, children }: UnbilledJobsProps) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-slate-200 px-4 py-2.5 sm:px-5">
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[13px] font-medium text-slate-900 sm:min-h-9">
          <input type="checkbox" checked={selectedIds.length === jobs.length} onChange={onToggleAll} className="size-4" />
          Select all {jobs.length}
        </label>
        {children}
      </div>

      <ul className="divide-y divide-slate-100">
        {jobs.map((job) => (
          <li key={job.id}>
            <label className="flex cursor-pointer items-start gap-3 px-4 py-3.5 text-[13px] leading-5 transition-colors hover:bg-slate-50 has-checked:bg-slate-50 sm:px-5">
              <input
                type="checkbox"
                checked={selectedIds.includes(job.id)}
                onChange={() => onToggle(job.id)}
                className="mt-0.5 size-4 shrink-0"
              />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold tabular-nums text-slate-900">{job.jobCode}</span>
                {job.vehicle && (
                  <span className="block text-slate-600">
                    {[job.vehicle.year, job.vehicle.make, job.vehicle.model].filter(Boolean).join(' ')}
                  </span>
                )}
                <span className="block break-words text-xs leading-4.5 text-slate-500">{job.serviceAddress}</span>
              </span>
              <span className="shrink-0 text-right">
                <span className="block font-semibold tabular-nums text-slate-900">
                  {formatCents(job.totalCents || 0, recordSymbol(job))}
                </span>
                {job.completedAt ? (
                  <span className="block text-xs leading-4.5 text-slate-500">Completed {invoiceDate(job.completedAt)}</span>
                ) : (
                  <StatusDot status={job.status || 'COMPLETED'} className="text-xs leading-4.5" />
                )}
              </span>
            </label>
          </li>
        ))}
      </ul>
    </>
  );
}
