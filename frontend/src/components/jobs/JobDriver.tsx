import { Copy, ExternalLink, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import Button from '../ui/Button';
import { isClosed, jobDecline, jobDriver, type JobRow } from './jobDisplay';

interface JobDriverProps {
  job: JobRow;
  onAssignDriver: (job: JobRow) => void;
}

/** Who has the job, with the action to assign or change them. Sits inside a clickable row, so its buttons stop the click. */
export default function JobDriver({ job, onAssignDriver }: JobDriverProps) {
  const driver = jobDriver(job);
  const decline = jobDecline(job);
  const closed = isClosed(job);

  if (!driver) {
    if (closed) return <span className="text-slate-500">No driver</span>;
    return (
      <div className="space-y-1">
        <Button
          size="sm"
          className="-mt-1"
          onClick={(e) => {
            e.stopPropagation();
            onAssignDriver(job);
          }}
        >
          Assign driver
        </Button>
        {decline && <p className="text-xs leading-4.5 text-red-700">{decline}</p>}
      </div>
    );
  }

  const link = job.externalDispatchToken ? `/dispatch/external/${job.externalDispatchToken}` : '';
  const detail = driver.isExternal && job.externalDispatchStatus === 'PENDING' ? 'Has not accepted yet' : driver.eta;

  const copyLink = () => {
    navigator.clipboard
      .writeText(`${window.location.origin}${link}`)
      .then(() => toast.success('Contractor link copied'))
      .catch(() => toast.error('Could not copy the link'));
  };

  return (
    <div className="min-w-0">
      <div className="flex items-start gap-1">
        <p className="min-w-0 break-words font-medium text-slate-900">{driver.name}</p>
        {!closed && (
          <button
            type="button"
            title="Change driver"
            aria-label={`Change driver for ${job.jobNumber}`}
            onClick={(e) => {
              e.stopPropagation();
              onAssignDriver(job);
            }}
            className="-my-0.5 grid size-6 shrink-0 cursor-pointer place-items-center rounded-md text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-slate-900"
          >
            <Pencil className="size-3.5" />
          </button>
        )}
      </div>
      {detail && <p className="text-xs leading-4.5 text-slate-500">{detail}</p>}
      {driver.isExternal && (
        <div className="flex items-center gap-1 text-xs leading-4.5 text-slate-500">
          <span>Contractor</span>
          {link && (
            <span className="flex" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                title="Copy contractor link"
                aria-label="Copy contractor link"
                onClick={copyLink}
                className="grid size-6 cursor-pointer place-items-center rounded-md transition-colors hover:bg-slate-200 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-slate-900"
              >
                <Copy className="size-3.5" />
              </button>
              <a
                href={link}
                target="_blank"
                rel="noopener noreferrer"
                title="Open contractor page"
                aria-label="Open contractor page"
                className="grid size-6 place-items-center rounded-md transition-colors hover:bg-slate-200 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-slate-900"
              >
                <ExternalLink className="size-3.5" />
              </a>
            </span>
          )}
        </div>
      )}
    </div>
  );
}
