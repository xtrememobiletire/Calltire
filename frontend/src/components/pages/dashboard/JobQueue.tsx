import { useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../../ui/Button';
import StatusDot from '../../ui/StatusDot';
import Tabs from '../../ui/Tabs';
import { cn } from '../../../utils/cn';
import { jobArrival, jobCustomer, jobDriver, jobStatus, jobTotal, jobWork, openRow, type JobRow } from '../../jobs/jobDisplay';

const PREVIEW = 6;

type Queue = 'waiting' | 'underWay';

interface JobQueueProps {
  jobs: JobRow[];
  /** All open jobs in the region. The list holds the newest of them. */
  total: number;
  /** Shown in place of the rows while loading or on error. */
  message?: string;
  onRetry?: () => void;
  onViewJob: (job: JobRow) => void;
  onAssignDriver: (job: JobRow) => void;
}

/** Open jobs, two short lines each. A row opens the job, which holds the phone, address and vehicle. */
export default function JobQueue({ jobs, total, message, onRetry, onViewJob, onAssignDriver }: JobQueueProps) {
  const [queue, setQueue] = useState<Queue>('waiting');
  const [showAll, setShowAll] = useState(false);

  const lists: Record<Queue, JobRow[]> = {
    waiting: jobs.filter((job) => !jobDriver(job)),
    underWay: jobs.filter((job) => jobDriver(job)),
  };
  const current = lists[queue];
  const text =
    message ??
    (current.length ? undefined : queue === 'waiting' ? 'No open job is waiting for a driver.' : 'No driver is on a job right now.');

  return (
    <section aria-label="Open jobs" className="@container min-w-0 overflow-clip rounded-xl border border-slate-200 bg-white">
      <div className="flex items-center border-b border-slate-200 pr-4 sm:pr-5">
        <Tabs
          items={[
            { id: 'waiting', label: 'Waiting for a driver', count: message ? undefined : lists.waiting.length },
            { id: 'underWay', label: 'Under way', count: message ? undefined : lists.underWay.length },
          ]}
          value={queue}
          onChange={(next) => {
            setQueue(next);
            setShowAll(false);
          }}
          className="min-w-0 flex-1 border-b-0"
        />
        <Link
          to="/jobs"
          className="shrink-0 rounded-sm py-1 text-[13px] font-medium text-slate-600 underline-offset-2 hover:text-slate-900 hover:underline focus-visible:outline-2 focus-visible:outline-slate-900"
        >
          All jobs
        </Link>
      </div>

      {text ? (
        <div className="flex flex-wrap items-center gap-3 px-4 py-6 text-[13px] text-slate-600 sm:px-5">
          {text}
          {onRetry && (
            <Button size="sm" onClick={onRetry}>
              Try again
            </Button>
          )}
        </div>
      ) : (
        <ul className="divide-y divide-slate-100">
          {(showAll ? current : current.slice(0, PREVIEW)).map((job) => (
            <QueueRow key={job.id} job={job} onViewJob={onViewJob} onAssignDriver={onAssignDriver} />
          ))}
        </ul>
      )}

      {!text && (current.length > PREVIEW || total > jobs.length) && (
        <div className="flex flex-wrap items-center gap-x-3 border-t border-slate-200 px-2 py-1.5 sm:px-3">
          {current.length > PREVIEW && (
            <Button variant="ghost" size="sm" aria-expanded={showAll} onClick={() => setShowAll(!showAll)}>
              {showAll ? 'Show fewer' : `Show all ${current.length}`}
            </Button>
          )}
          {total > jobs.length && (
            <p className="px-2 text-xs text-slate-500">
              From the newest {jobs.length} of {total} open jobs.
            </p>
          )}
        </div>
      )}
    </section>
  );
}

type QueueRowProps = Pick<JobQueueProps, 'onViewJob' | 'onAssignDriver'> & { job: JobRow };

function QueueRow({ job, onViewJob, onAssignDriver }: QueueRowProps) {
  const arrival = jobArrival(job);
  const work = jobWork(job);
  const driver = jobDriver(job);

  return (
    <li
      onClick={openRow(() => onViewJob(job))}
      className="grid cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-4 py-3 text-[13px] leading-5 transition-colors hover:bg-slate-50 sm:px-5 @min-[42rem]:grid-cols-[8.5rem_minmax(0,1fr)_minmax(0,11rem)_8.5rem]"
    >
      <div className="@max-[42rem]:order-2 @max-[42rem]:text-right">
        {/* The click reaches the row. The button is here so the keyboard can open the job too. */}
        <button
          type="button"
          className="cursor-pointer whitespace-nowrap rounded-sm font-semibold tabular-nums text-slate-900 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
        >
          {job.jobNumber}
        </button>
        <p className="flex gap-2 text-xs leading-4.5 @max-[42rem]:justify-end">
          <StatusDot status={jobStatus(job)} className="text-xs leading-4.5" />
          {job.urgency === 'URGENT' && <span className="font-semibold text-red-700">Urgent</span>}
        </p>
      </div>
      <div className="min-w-0 @max-[42rem]:order-1">
        <p className="truncate font-medium text-slate-900">{jobCustomer(job).name}</p>
        <p className="truncate text-xs leading-4.5 text-slate-500" title={work.allServices}>
          {work.service || work.vehicle}
          {work.more > 0 && ` +${work.more}`}
        </p>
      </div>
      <div className="min-w-0 @max-[42rem]:order-3">
        <p className={cn('truncate font-medium', arrival?.isOverdue ? 'text-red-700' : 'text-slate-900')}>
          {arrival?.headline ?? 'No time set'}
        </p>
        <p className="truncate text-xs leading-4.5 text-slate-500">{arrival?.local ?? jobTotal(job)}</p>
      </div>
      <div className="min-w-0 text-right @max-[42rem]:order-4">
        {driver ? (
          <>
            <p className="truncate font-medium text-slate-900">{driver.name}</p>
            <p className="truncate text-xs leading-4.5 text-slate-500">{driver.isExternal ? 'Contractor' : driver.eta}</p>
          </>
        ) : (
          <Button
            size="sm"
            aria-label={`Assign driver to ${job.jobNumber}`}
            onClick={(e) => {
              e.stopPropagation();
              onAssignDriver(job);
            }}
          >
            Assign driver
          </Button>
        )}
      </div>
    </li>
  );
}
