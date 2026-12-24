import type { ReactNode } from 'react';
import StatusDot from '../ui/StatusDot';
import { cn } from '../../utils/cn';
import { jobWork } from '../jobs/jobDisplay';
import { formatDay, isOpenRequest, recordMoney, requestStatusLabel, requestTime, type PortalJob } from './portalDisplay';

const URGENCY_LABELS: Record<string, string> = { URGENT: 'Urgent', FUTURE: 'Scheduled' };

interface RequestListProps {
  jobs: PortalJob[];
  /** Fleet accounts: shows the contact on site, or this number when the request has none. */
  accountPhone?: string;
  /** Lets the customer call the technician. */
  showTechnicianPhone?: boolean;
}

/** Service requests as rows that stack on a phone. There is no detail screen, so a row holds everything. */
export default function RequestList({ jobs, accountPhone, showTechnicianPhone = false }: RequestListProps) {
  return (
    <ul className="@container divide-y divide-slate-100">
      {jobs.map((job) => {
        const work = jobWork(job);
        const time = requestTime(job);
        const { driver } = job;
        const contact = job.recipientPhone || accountPhone;

        return (
          <li
            key={job.id}
            className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-3 px-4 py-4 text-[13px] leading-5 text-slate-600 sm:px-5 @min-[52rem]:grid-cols-[12rem_minmax(0,1fr)_minmax(0,1.3fr)_7rem]"
          >
            <div className="col-span-2 flex items-start justify-between gap-3 @min-[52rem]:col-span-1 @min-[52rem]:block @min-[52rem]:space-y-1">
              <StatusDot status={job.status} label={requestStatusLabel(job.status)} />
              <div className="shrink-0 text-right text-xs leading-4.5 text-slate-500 @min-[52rem]:text-left">
                <p className="font-medium tabular-nums text-slate-700">{job.jobCode || `JOB-${job.id.slice(0, 6)}`}</p>
                <p>Sent {formatDay(job.createdAt)}</p>
              </div>
            </div>

            <div className="min-w-0">
              <p className="break-words text-[15px] font-semibold leading-5 text-slate-900" title={work.allServices}>
                {work.service || 'Tire service'}
                {work.more > 0 && <span className="font-normal text-slate-500"> +{work.more} more</span>}
              </p>
              <p
                className={cn(
                  'text-xs leading-4.5 text-slate-500',
                  job.urgency === 'URGENT' && isOpenRequest(job) && 'font-semibold text-red-700'
                )}
              >
                {URGENCY_LABELS[job.urgency] ?? 'Standard'}
              </p>
              <p className="mt-1 break-words">{work.vehicle}</p>
              {work.tire && <p className="break-words text-xs leading-4.5 text-slate-500">{work.tire}</p>}
            </div>

            <p className="text-right font-semibold tabular-nums text-slate-900 @min-[52rem]:order-last">
              {job.totalCents ? recordMoney(job.totalCents, job) : '—'}
            </p>

            <dl className="col-span-2 grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-3 gap-y-1 @min-[52rem]:col-span-1">
              <Detail label={time.label}>
                <span className="font-medium text-slate-900">{time.text}</span>
              </Detail>
              <Detail label="Technician">
                {driver?.fullName ||
                  (['UNVERIFIED_PUBLIC', 'PENDING'].includes(job.status) ? 'Not assigned yet' : 'Name not available')}
                {showTechnicianPhone && driver?.phone && (
                  <a
                    href={`tel:${driver.phone}`}
                    className="ml-2 inline-block font-medium tabular-nums text-slate-900 underline underline-offset-2 max-sm:py-2"
                  >
                    {driver.phone}
                  </a>
                )}
              </Detail>
              <Detail label="Address">{job.serviceAddress || 'Not given'}</Detail>
              {accountPhone !== undefined && contact && <Detail label="Contact">{contact}</Detail>}
              {job.problemNotes && <Detail label="Your notes">{job.problemNotes}</Detail>}
            </dl>
          </li>
        );
      })}
    </ul>
  );
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-slate-500">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </>
  );
}
