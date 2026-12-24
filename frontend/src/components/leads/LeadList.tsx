import type { ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Select from '../ui/Select';
import ListMessage, { LoadingRows } from './ListMessage';

interface LeadListProps {
  search: string;
  onSearchChange: (search: string) => void;
  /** Extra filters, right of the search box. */
  filters?: ReactNode;
  isLoading: boolean;
  isError: boolean;
  isEmpty: boolean;
  onRetry: () => void;
  pagination: { page: number; limit: number; total: number; totalPages: number };
  currentPage: number;
  onPageChange: (page: number) => void;
  pageSize: number;
  onPageSizeChange: (size: number) => void;
  /** The rows. */
  children: ReactNode;
}

/** Search box, rows and page controls of a lead list. Sits under the tabs of its surface. */
export default function LeadList({
  search,
  onSearchChange,
  filters,
  isLoading,
  isError,
  isEmpty,
  onRetry,
  pagination,
  currentPage,
  onPageChange,
  pageSize,
  onPageSizeChange,
  children,
}: LeadListProps) {
  const { page, limit, total, totalPages } = pagination;

  return (
    <>
      <div className="flex flex-wrap gap-2 border-b border-slate-200 px-4 py-3 sm:flex-nowrap sm:px-5">
        <div className="relative w-full sm:flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
          <Input
            type="search"
            aria-label="Search leads"
            placeholder="Company, name, phone or email"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-9"
          />
        </div>
        {filters}
      </div>

      {isLoading ? (
        <LoadingRows label="Loading leads" />
      ) : isError ? (
        <ListMessage title="Could not load leads" text="Check your connection, then try again.">
          <Button onClick={onRetry}>Try again</Button>
        </ListMessage>
      ) : isEmpty ? (
        search ? (
          <ListMessage title="No leads match this search" text="Try another name, phone number or email.">
            <Button onClick={() => onSearchChange('')}>Clear search</Button>
          </ListMessage>
        ) : (
          <ListMessage title="No leads here" text="Leads at this step will show up in this list." />
        )
      ) : (
        children
      )}

      {total > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 text-xs text-slate-600 sm:px-5">
          <p className="tabular-nums">
            {(page - 1) * limit + 1} to {Math.min(page * limit, total)} of {total}
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <label className="flex items-center gap-2">
              Per page
              <Select value={pageSize} onChange={(e) => onPageSizeChange(Number(e.target.value))} className="w-auto">
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </Select>
            </label>
            <div className="flex items-center gap-2">
              <Button
                size="icon"
                className="max-sm:size-11"
                title="Previous page"
                aria-label="Previous page"
                disabled={currentPage <= 1 || isLoading}
                onClick={() => onPageChange(Math.max(1, currentPage - 1))}
              >
                <ChevronLeft className="size-4" />
              </Button>
              <span className="whitespace-nowrap tabular-nums">
                Page {currentPage} of {totalPages}
              </span>
              <Button
                size="icon"
                className="max-sm:size-11"
                title="Next page"
                aria-label="Next page"
                disabled={currentPage >= totalPages || isLoading}
                onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
              >
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
