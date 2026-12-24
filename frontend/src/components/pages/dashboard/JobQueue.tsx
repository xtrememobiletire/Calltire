import { useState, type ReactNode } from 'react';
import Button from '../../ui/Button';
import Panel from '../../ui/Panel';
import JobTable from '../../jobs/JobTable';
import type { JobRow } from '../../jobs/jobDisplay';

const PREVIEW = 5;

interface JobQueueProps {
  title: string;
  jobs: JobRow[];
  /** Shown in place of the rows while loading, on error, or when there are none. */
  message?: string;
  action?: ReactNode;
  onViewJob: (job: JobRow) => void;
  onAssignDriver: (job: JobRow) => void;
}

/** One dashboard list: the first few jobs, with the rest a click away. */
export default function JobQueue({ title, jobs, message, action, onViewJob, onAssignDriver }: JobQueueProps) {
  const [showAll, setShowAll] = useState(false);

  return (
    <Panel title={title} count={message ? undefined : jobs.length} action={action}>
      {message ? (
        <p className="px-4 py-6 text-[13px] text-slate-600 sm:px-5">{message}</p>
      ) : (
        <JobTable jobs={showAll ? jobs : jobs.slice(0, PREVIEW)} onViewJob={onViewJob} onAssignDriver={onAssignDriver} />
      )}
      {!message && jobs.length > PREVIEW && (
        <div className="border-t border-slate-200 px-2 py-1.5 sm:px-3">
          <Button variant="ghost" size="sm" aria-expanded={showAll} onClick={() => setShowAll(!showAll)}>
            {showAll ? 'Show fewer' : `Show all ${jobs.length}`}
          </Button>
        </div>
      )}
    </Panel>
  );
}
