import StatusDot from '../ui/StatusDot';
import CopyPhone from './CopyPhone';
import JobDriver from './JobDriver';
import { jobArrival, jobCustomer, jobStatus, jobTotal, jobWork, openRow, type JobRow } from './jobDisplay';

interface JobCardProps {
  job: JobRow;
  onViewJob: (job: JobRow) => void;
  onAssignDriver: (job: JobRow) => void;
}

/** One job in a narrow list. The whole card opens the job. */
export default function JobCard({ job, onViewJob, onAssignDriver }: JobCardProps) {
  const arrival = jobArrival(job);
  const customer = jobCustomer(job);
  const work = jobWork(job);

  return (
    <article
      onClick={openRow(() => onViewJob(job))}
      className="cursor-pointer space-y-2.5 px-4 py-4 text-[13px] leading-5 text-slate-600 transition-colors hover:bg-slate-50 active:bg-slate-50"
    >
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0">
          <button
            type="button"
            className="cursor-pointer rounded-sm font-semibold tabular-nums text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            {job.jobNumber}
          </button>
          {job.urgency === 'URGENT' && <span className="ml-2 text-xs font-semibold text-red-700">Urgent</span>}
        </p>
        <StatusDot status={jobStatus(job)} />
      </div>

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="break-words text-[15px] font-semibold leading-5 text-slate-900">{customer.name}</p>
          {customer.note && <p className="text-xs leading-4.5 text-slate-500">{customer.note}</p>}
          {customer.phone && (
            <p className="text-xs leading-4.5 text-slate-500">
              <CopyPhone phone={customer.phone} />
            </p>
          )}
        </div>
        <p className="shrink-0 text-right font-semibold tabular-nums text-slate-900">
          {jobTotal(job)}
          {(job.invoiceId || job.invoice) && <span className="block text-xs font-normal text-slate-500">Invoiced</span>}
        </p>
      </div>

      <dl className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-3 gap-y-1.5">
        <dt className="text-slate-500">Arrival</dt>
        <dd>
          {arrival ? (
            <>
              <span className={arrival.isOverdue ? 'font-medium text-red-700' : 'font-medium text-slate-900'}>
                {arrival.headline}
              </span>{' '}
              <span className="inline-block text-xs leading-4.5">{arrival.local}</span>
              <span className="block text-xs leading-4.5 text-slate-500">{arrival.shift}</span>
            </>
          ) : (
            'No time set'
          )}
        </dd>
        <dt className="text-slate-500">Service</dt>
        <dd>
          {work.service && (
            <span className="block font-medium text-slate-900">
              {work.service}
              {work.more > 0 && <span className="font-normal text-slate-500"> +{work.more}</span>}
            </span>
          )}
          <span className="block text-xs leading-4.5">{work.vehicle}</span>
          {work.tire && <span className="block text-xs leading-4.5 text-slate-500">{work.tire}</span>}
        </dd>
        {job.locationAddress && (
          <>
            <dt className="text-slate-500">Address</dt>
            <dd className="break-words">{job.locationAddress}</dd>
          </>
        )}
        <dt className="pt-1 text-slate-500">Driver</dt>
        <dd className="pt-1">
          <JobDriver job={job} onAssignDriver={onAssignDriver} />
        </dd>
      </dl>
    </article>
  );
}
