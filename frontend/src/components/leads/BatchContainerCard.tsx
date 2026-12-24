import type { MouseEvent } from 'react';
import { formatDate } from '../../utils/date';
import { openRow } from '../jobs/jobDisplay';
import Button from '../ui/Button';
import { regionName, shortDate } from './leadDisplay';

export interface BatchItem {
  id: string;
  batchName: string;
  countryCode: 'CA' | 'US' | 'UK';
  status: 'ACTIVE' | 'SCHEDULED' | 'COMPLETED' | string;
  scheduledDate: string | null;
  totalLeads: number;
  unassignedLeads: number;
  heldLeads: number;
  completedLeads: number;
  currentPass?: number;
  maxPasses?: number;
  createdAt: string;
}

interface BatchContainerCardProps {
  batch: BatchItem;
  onInspect: (batchId: string) => void;
  onStart?: (batchId: string) => void;
  onClose?: (batchId: string) => void;
  onDistribute?: (batchId: string) => void;
  onRevive?: (batch: BatchItem) => void;
  isAdmin?: boolean;
}

/** One batch in the list: what it is, how far the calling has come, and what can be done with it. The whole row opens it. */
export default function BatchContainerCard({
  batch,
  onInspect,
  onStart,
  onClose,
  onDistribute,
  onRevive,
  isAdmin = false,
}: BatchContainerCardProps) {
  const isScheduled = batch.status === 'SCHEDULED';
  const isActive = batch.status === 'ACTIVE';

  const total = Number(batch.totalLeads) || 0;
  const unassigned = Number(batch.unassignedLeads) || 0;
  const held = Number(batch.heldLeads) || 0;
  const completed = Number(batch.completedLeads) || 0;

  const completedPct = total > 0 ? Math.round((completed / total) * 100) : 0;
  const currentPass = batch.currentPass || 1;
  const canDistribute = isActive && onDistribute && unassigned > 0;

  const run = (action: () => void) => (e: MouseEvent) => {
    e.stopPropagation();
    action();
  };

  return (
    <li
      onClick={openRow(() => onInspect(batch.id))}
      className="grid cursor-pointer gap-x-8 gap-y-3 px-4 py-4 transition-colors hover:bg-slate-50 sm:px-5 @min-[56rem]:grid-cols-[minmax(0,1fr)_15rem_24rem] @min-[56rem]:items-center"
    >
      <div className="min-w-0">
        <button
          type="button"
          className="cursor-pointer break-words rounded-sm text-left text-sm font-semibold leading-5 text-slate-900 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
        >
          {batch.batchName}
        </button>
        <p className="text-xs leading-4.5 text-slate-500">
          {regionName(batch.countryCode)} · Pass {currentPass} of {batch.maxPasses || 4} · Added {shortDate(batch.createdAt)}
        </p>
        {batch.scheduledDate && (
          <p className="text-xs leading-4.5 text-slate-500">Scheduled for {formatDate(batch.scheduledDate)}</p>
        )}
      </div>

      <div className="text-xs leading-4.5 tabular-nums text-slate-500">
        <p className="flex justify-between gap-3">
          <span className="font-medium text-slate-900">
            {completed} of {total} closed
          </span>
          <span>{completedPct}%</span>
        </p>
        <div aria-hidden="true" className="my-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
          <div style={{ width: `${completedPct}%` }} className="h-full rounded-full bg-slate-900" />
        </div>
        <p>
          {unassigned} waiting · {held} with callers
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 @min-[56rem]:justify-end">
        {isAdmin && isScheduled && onStart && (
          <Button size="sm" className="max-sm:min-h-11" onClick={run(() => onStart(batch.id))}>
            Start now
          </Button>
        )}
        {isAdmin && canDistribute && (
          <Button
            size="sm"
            className="max-sm:min-h-11"
            title="Gives waiting leads to the callers in the selected region"
            onClick={run(() => onDistribute(batch.id))}
          >
            Hand out leads
          </Button>
        )}
        {isAdmin && onRevive && (
          <Button size="sm" className="max-sm:min-h-11" onClick={run(() => onRevive(batch))}>
            New pass
          </Button>
        )}
        {isAdmin && isActive && onClose && (
          <Button
            variant="ghost"
            size="sm"
            className="max-sm:min-h-11"
            title="Ends calling on this batch now"
            onClick={run(() => onClose(batch.id))}
          >
            Close batch
          </Button>
        )}
        <Button size="sm" className="max-sm:min-h-11" onClick={run(() => onInspect(batch.id))}>
          Open
        </Button>
      </div>
    </li>
  );
}
