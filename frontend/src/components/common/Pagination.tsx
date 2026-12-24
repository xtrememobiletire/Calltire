import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../utils/cn';
import Button from '../ui/Button';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalCount?: number;
  onPageChange: (page: number) => void;
  className?: string;
}

export default function Pagination({
  currentPage,
  totalPages,
  totalCount,
  onPageChange,
  className = '',
}: PaginationProps) {
  const safeTotalPages = Math.max(1, totalPages || 1);

  return (
    <div
      className={cn(
        'flex items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-3 sm:px-5',
        className
      )}
    >
      <p className="text-xs tabular-nums text-slate-500">
        Page {currentPage} of {safeTotalPages}
        {totalCount !== undefined && ` · ${totalCount} in total`}
      </p>
      <div className="flex shrink-0 items-center gap-2">
        <Button
          size="sm"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1}
          aria-label="Previous page"
          className="min-h-11 sm:min-h-8"
        >
          <ChevronLeft className="size-4" />
          Previous
        </Button>
        <Button
          size="sm"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= safeTotalPages}
          aria-label="Next page"
          className="min-h-11 sm:min-h-8"
        >
          Next
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </div>
  );
}
