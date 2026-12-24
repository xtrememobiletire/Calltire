import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { LeadPoolTab } from '../../config/pipelineAccessConfig';
import { api } from '../../utils/api';
import { cn } from '../../utils/cn';
import Select from '../ui/Select';
import type { TimeframePeriod } from '../ui/TimeframeSelector';
import { plural, regionName } from './leadDisplay';

interface BatchStatsSummary {
  id: string;
  batchName: string;
  countryCode: string;
  totalLeads: number;
  unassignedLeads: number;
  heldLeads: number;
  completedLeads: number;
}

interface LeadCommandCenterProps {
  country: string;
  isAdminOrGm: boolean;
  isDispatcher?: boolean;
  activeTab: LeadPoolTab;
  onSelectTab: (tab: LeadPoolTab) => void;
  batch?: BatchStatsSummary | null;
}

/** Number of leads at each step. A figure opens its list. */
export default function LeadCommandCenter({
  country,
  isAdminOrGm,
  isDispatcher = false,
  activeTab,
  onSelectTab,
  batch = null,
}: LeadCommandCenterProps) {
  const [timeframe, setTimeframe] = useState<TimeframePeriod>('ALL_TIME');
  const isAuthorized = isAdminOrGm || isDispatcher;

  const batchId = batch?.id;
  const { data: statsResponse, isLoading } = useQuery({
    queryKey: ['lead-stats', country, timeframe, batchId],
    queryFn: async () => {
      const res = await api.get('/leads/stats', {
        params: {
          countryCode: country,
          timeframe: batch ? undefined : timeframe,
          batchId: batchId || undefined,
        },
      });
      return res.data?.data;
    },
    enabled: isAuthorized,
    refetchInterval: 15000,
  });

  if (!isAuthorized) return null;

  const stats = statsResponse;
  const callbacks = stats?.callbacks || 0;
  const steps: { tab: LeadPoolTab; label: string; count: number; note: string }[] = [
    { tab: 'unassigned', label: 'Waiting', count: stats?.unassigned || 0, note: 'No caller yet' },
    { tab: 'assigned', label: 'With callers', count: stats?.inProgress || 0, note: plural(callbacks, 'callback') },
    { tab: 'dispatcher', label: 'Dispatch review', count: stats?.dispatcherReview || 0, note: 'Checking we can serve them' },
    {
      tab: 'approval',
      label: 'Manager approval',
      count: stats?.pendingGmSignoff || stats?.adminApproval || 0,
      note: 'Waiting for sign-off',
    },
    { tab: 'converted', label: 'Converted', count: stats?.converted || 0, note: 'Now a fleet' },
    { tab: 'disqualified', label: 'Disqualified', count: stats?.disqualified || 0, note: 'Closed without a deal' },
  ];

  return (
    <section aria-label="Leads by step" className="space-y-3">
      {!batch && (
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[15px] font-semibold leading-6 text-slate-900">Leads in {regionName(country)}</h2>
          <Select
            aria-label="Period"
            value={timeframe}
            onChange={(e) => setTimeframe(e.target.value as TimeframePeriod)}
            className="w-auto"
          >
            <option value="MONTH">This month</option>
            <option value="YEAR">This year</option>
            <option value="ALL_TIME">All time</option>
          </Select>
        </div>
      )}

      <div
        aria-busy={isLoading}
        className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 sm:grid-cols-3 xl:grid-cols-6"
      >
        {steps.map(({ tab, label, count, note }) => (
          <button
            key={tab}
            type="button"
            aria-pressed={activeTab === tab}
            onClick={() => onSelectTab(tab)}
            className={cn(
              'cursor-pointer px-4 py-3 text-left transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-slate-900',
              activeTab === tab ? 'bg-slate-50' : 'bg-white'
            )}
          >
            <span className="block text-[13px] font-medium leading-5 text-slate-600">{label}</span>
            <span className="block text-xl font-semibold leading-8 tracking-tight tabular-nums text-slate-900">
              {isLoading ? <span className="block h-8 w-12 animate-pulse rounded bg-slate-100" /> : stats ? count : '—'}
            </span>
            <span className="block text-xs leading-4.5 text-slate-500">
              {isLoading ? 'Loading' : stats ? note : 'Could not load'}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
