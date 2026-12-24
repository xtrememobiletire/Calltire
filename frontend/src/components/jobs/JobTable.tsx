import type { ReactNode } from 'react';
import StatusDot from '../ui/StatusDot';
import { formatDate } from '../../utils/date';
import { cn } from '../../utils/cn';
import CopyPhone from './CopyPhone';
import JobCard from './JobCard';
import JobDriver from './JobDriver';
import { jobAge, jobArrival, jobCustomer, jobSource, jobStatus, jobTotal, jobWork, openRow, type JobRow } from './jobDisplay';

interface JobTableProps {
  jobs: JobRow[];
  onViewJob: (job: JobRow) => void;
  onAssignDriver: (job: JobRow) => void;
}

const HEAD = 'px-3 py-2.5 text-xs font-medium text-slate-500 first:pl-5 last:pr-5';
const CELL = 'px-3 py-3.5 first:pl-5 last:pr-5';

/**
 * Job list that adapts to the width it is given, not to the screen: cards when narrow,
 * then a table, which gains a total and a status column as room appears. A row opens the job.
 */
export default function JobTable({ jobs, onViewJob, onAssignDriver }: JobTableProps) {
  if (!jobs.length) return null;

  return (
    <div className="@container">
      <ul className="divide-y divide-slate-100 @min-[45rem]:hidden">
        {jobs.map((job) => (
          <li key={job.id}>
            <JobCard job={job} onViewJob={onViewJob} onAssignDriver={onAssignDriver} />
          </li>
        ))}
      </ul>

      <table className="hidden w-full table-fixed border-collapse text-left text-[13px] leading-5 text-slate-600 @min-[45rem]:table">
        <thead>
          <tr className="border-b border-slate-200">
            <th className={cn(HEAD, 'w-37')}>Job</th>
            <th className={cn(HEAD, 'w-43')}>Arrival</th>
            <th className={HEAD}>Customer</th>
            <th className={HEAD}>Service and vehicle</th>
            <th className={cn(HEAD, 'w-39')}>Driver</th>
            <th className={cn(HEAD, 'hidden w-28 @min-[66rem]:table-cell')}>Status</th>
            <th className={cn(HEAD, 'hidden w-30 text-right @min-[56rem]:table-cell')}>Total</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {jobs.map((job) => {
            const arrival = jobArrival(job);
            const customer = jobCustomer(job);
            const work = jobWork(job);

            return (
              <tr
                key={job.id}
                onClick={openRow(() => onViewJob(job))}
                className="cursor-pointer align-top transition-colors hover:bg-slate-50"
              >
                <td className={CELL}>
                  {/* The click reaches the row. The button is here so the keyboard can open the job too. */}
                  <button
                    type="button"
                    className="cursor-pointer whitespace-nowrap rounded-sm font-semibold tabular-nums text-slate-900 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                  >
                    {job.jobNumber}
                  </button>
                  <StatusDot status={jobStatus(job)} className="flex text-xs leading-4.5 @min-[66rem]:hidden" />
                  <Line title={`Created ${formatDate(job.createdAt)}`}>
                    {[jobAge(job), jobSource(job)].filter(Boolean).join(' · ')}
                  </Line>
                  {job.urgency === 'URGENT' && <p className="text-xs font-semibold leading-4.5 text-red-700">Urgent</p>}
                </td>
                <td className={CELL}>
                  {arrival ? (
                    <>
                      <p className={cn('font-medium', arrival.isOverdue ? 'text-red-700' : 'text-slate-900')}>
                        {arrival.headline}
                      </p>
                      <Line title={`Customer's time (${arrival.timeZone})`}>{arrival.local}</Line>
                      <Line title="Pakistan shift time">{arrival.shift}</Line>
                    </>
                  ) : (
                    <span className="text-slate-500">No time set</span>
                  )}
                </td>
                <td className={CELL}>
                  <p className="line-clamp-2 break-words font-medium text-slate-900" title={customer.name}>
                    {customer.name}
                  </p>
                  <Line>{customer.note}</Line>
                  {customer.phone && (
                    <Line>
                      <CopyPhone phone={customer.phone} />
                    </Line>
                  )}
                  <p className="line-clamp-2 text-xs leading-4.5 text-slate-500" title={job.locationAddress}>
                    {job.locationAddress}
                  </p>
                </td>
                <td className={CELL}>
                  {work.service && (
                    <p className="line-clamp-2 font-medium text-slate-900" title={work.allServices}>
                      {work.service}
                      {work.more > 0 && <span className="font-normal text-slate-500"> +{work.more}</span>}
                    </p>
                  )}
                  <Line>{work.vehicle}</Line>
                  <Line>{work.tire}</Line>
                </td>
                <td className={CELL}>
                  <JobDriver job={job} onAssignDriver={onAssignDriver} />
                </td>
                <td className={cn(CELL, 'hidden @min-[66rem]:table-cell')}>
                  <StatusDot status={jobStatus(job)} />
                </td>
                <td className={cn(CELL, 'hidden text-right @min-[56rem]:table-cell')}>
                  <p className="whitespace-nowrap font-semibold tabular-nums text-slate-900">{jobTotal(job)}</p>
                  {(job.invoiceId || job.invoice) && <Line>Invoiced</Line>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Line({ title, children }: { title?: string; children: ReactNode }) {
  if (!children) return null;
  return (
    <p className="break-words text-xs leading-4.5 text-slate-500" title={title}>
      {children}
    </p>
  );
}
