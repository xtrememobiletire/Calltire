import { RefreshCw } from 'lucide-react';
import type { AvailableBatch } from '../../services/leadService';
import Button from '../ui/Button';
import ListMessage, { LoadingRows } from './ListMessage';
import { plural, regionName } from './leadDisplay';

interface VaBatchHubProps {
  batches: AvailableBatch[];
  isLoading: boolean;
  isError: boolean;
  onRefresh: () => void;
  onSelectBatch: (batchId: string | null) => void;
}

/** Batches a caller can work on. Sits inside the page's list surface. */
export default function VaBatchHub({
  batches,
  isLoading,
  isError,
  onRefresh,
  onSelectBatch,
}: VaBatchHubProps) {
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-5">
        <h2 className="text-[15px] font-semibold leading-6 text-slate-900">Choose a batch to call</h2>
        <div className="flex items-center gap-2">
          <Button
            onClick={onRefresh}
            title="Refresh the batches"
            aria-label="Refresh the batches"
            className="w-9 px-0 max-sm:min-h-11 max-sm:w-11"
          >
            <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
          </Button>
          <Button
            variant="primary"
            className="max-sm:min-h-11"
            onClick={() => onSelectBatch(null)}
            title="Gives you the next lead in line from any active batch"
          >
            Call from any batch
          </Button>
        </div>
      </div>

      {isLoading ? (
        <LoadingRows label="Loading batches" />
      ) : isError ? (
        <ListMessage title="Could not load batches" text="Check your connection, then try again.">
          <Button onClick={onRefresh}>Try again</Button>
        </ListMessage>
      ) : batches.length === 0 ? (
        <ListMessage
          title="No batches to call right now"
          text="Every active batch has been worked through, or the next one has not started yet."
        >
          <Button onClick={onRefresh}>Check again</Button>
        </ListMessage>
      ) : (
        <ul className="divide-y divide-slate-100">
          {batches.map((batch) => (
            <li
              key={batch.id}
              className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-4 transition-colors hover:bg-slate-50 sm:px-5"
            >
              <div className="min-w-0">
                <p className="break-words text-sm font-semibold leading-5 text-slate-900">{batch.batchName}</p>
                <p className="text-xs leading-4.5 tabular-nums text-slate-500">
                  {regionName(batch.countryCode)} · {plural(batch.unassignedLeads, 'lead')} waiting
                </p>
              </div>
              <Button
                className="max-sm:min-h-11"
                aria-label={`Start calling ${batch.batchName}`}
                onClick={() => onSelectBatch(batch.id)}
              >
                Start calling
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
