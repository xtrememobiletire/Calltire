import type { ReactNode } from 'react';
import { Plus } from 'lucide-react';
import JobTable from './JobTable';
import type { JobRow } from '../../jobs/jobDisplay';
import Pagination from '../../common/Pagination';
import Button from '../../ui/Button';
import { cn } from '../../../utils/cn';

interface JobListContainerProps {
  isLoading: boolean;
  isError: boolean;
  /** The rows belong to the previous filters while new ones load. */
  isStale: boolean;
  jobs: JobRow[];
  pagination: { page: number; totalPages: number; total?: number };
  onPageChange: (page: number) => void;
  onViewJob: (job: JobRow) => void;
  onAssignDriver: (job: JobRow) => void;
  onCreateJobClick: () => void;
  onRetry: () => void;
  /** Present when filters are set, so an empty list can offer to clear them. */
  onClearFilters?: () => void;
}

export default function JobListContainer({
  isLoading,
  isError,
  isStale,
  jobs,
  pagination,
  onPageChange,
  onViewJob,
  onAssignDriver,
  onCreateJobClick,
  onRetry,
  onClearFilters,
}: JobListContainerProps) {
  if (isError) {
    return (
      <Message title="Could not load jobs" text="Check your connection, then try again.">
        <Button onClick={onRetry}>Try again</Button>
      </Message>
    );
  }

  if (isLoading) {
    return (
      <div role="status" aria-label="Loading jobs" className="animate-pulse divide-y divide-slate-100">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="flex gap-6 px-4 py-5 sm:px-5">
            <div className="h-4 w-28 rounded bg-slate-100" />
            <div className="h-4 flex-1 rounded bg-slate-100" />
            <div className="h-4 w-20 rounded bg-slate-100" />
          </div>
        ))}
      </div>
    );
  }

  if (jobs.length === 0) {
    return onClearFilters ? (
      <Message title="No jobs match these filters" text="Try another search, or clear the filters.">
        <Button onClick={onClearFilters}>Clear filters</Button>
      </Message>
    ) : (
      <Message title="No jobs here" text="Jobs with this status will show up in this list.">
        <Button onClick={onCreateJobClick}>
          <Plus size={16} />
          <span>New job</span>
        </Button>
      </Message>
    );
  }

  return (
    <div aria-busy={isStale} className={cn('transition-opacity', isStale && 'opacity-50')}>
      <JobTable jobs={jobs} onViewJob={onViewJob} onAssignDriver={onAssignDriver} />
      <Pagination
        currentPage={pagination.page}
        totalPages={pagination.totalPages}
        totalCount={pagination.total}
        onPageChange={onPageChange}
      />
    </div>
  );
}

function Message({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <div className="px-4 py-14 text-center">
      <p className="text-[15px] font-semibold text-slate-900">{title}</p>
      <p className="mt-1 text-[13px] text-slate-600">{text}</p>
      <div className="mt-4">{children}</div>
    </div>
  );
}
