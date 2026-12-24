import { formatCurrency, centsToDollars } from '../../../utils/currency';
import { useTenant } from '../../../context/TenantContext';
import type { DashboardStats } from '../../../services/jobService';

interface DashboardKpiGridProps {
  isLoading: boolean;
  stats?: DashboardStats;
}

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${Math.round(minutes)} min`;
  const rounded = Math.round(minutes);
  return `${Math.floor(rounded / 60)}h ${rounded % 60}m`;
}

const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`;

/** Live figures first, then the two that follow the chosen period. */
export default function DashboardKpiGrid({ isLoading, stats }: DashboardKpiGridProps) {
  const { currencySymbol } = useTenant();

  const figures = [
    {
      label: 'Jobs under way',
      value: stats && String(stats.activeJobs),
      note: 'Assigned or in progress now',
    },
    {
      label: 'Drivers on jobs',
      value: stats && `${stats.busyDriverIds.length} of ${stats.driversTotal}`,
      note: 'Own drivers, right now',
    },
    {
      label: 'Average time to assign',
      value: stats && (stats.avgAssignMinutes === null ? '—' : formatDuration(stats.avgAssignMinutes)),
      note:
        stats && stats.assignedJobsMeasured > 0
          ? `From ${plural(stats.assignedJobsMeasured, 'assigned job')}`
          : 'No assigned jobs in this period',
    },
    {
      label: 'Completed revenue',
      value: stats && formatCurrency(centsToDollars(stats.revenueCents), currencySymbol),
      note: stats && plural(stats.completedJobs, 'completed job'),
    },
  ];

  return (
    <dl
      aria-busy={isLoading}
      className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 sm:grid-cols-2 xl:grid-cols-4"
    >
      {figures.map(({ label, value, note }) => (
        <div
          key={label}
          className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 bg-white px-4 py-3 sm:block sm:px-5 sm:py-4"
        >
          <dt className="text-[13px] font-medium leading-5 text-slate-600">{label}</dt>
          <dd className="row-span-2 text-xl font-semibold leading-8 tracking-tight tabular-nums text-slate-900 sm:mt-1 sm:text-[26px] sm:leading-9">
            {isLoading ? <span className="block h-8 w-20 animate-pulse rounded bg-slate-100 sm:h-9" /> : (value ?? '—')}
          </dd>
          <dd className="text-xs leading-4.5 text-slate-500">{isLoading ? 'Loading' : stats ? note : 'Could not load'}</dd>
        </div>
      ))}
    </dl>
  );
}
