import { ArrowDown, ArrowUp } from 'lucide-react';
import { formatCurrency, centsToDollars } from '../../../utils/currency';
import { useTenant } from '../../../context/TenantContext';
import type { DashboardStats, DashboardTotals } from '../../../services/jobService';
import { formatDuration } from './dashboardDisplay';

interface DashboardKpiGridProps {
  isLoading: boolean;
  stats?: DashboardStats;
  /** What the change is measured against, e.g. "yesterday". */
  comparedWith?: string;
}

const averageValue = ({ revenueCents, completedJobs }: DashboardTotals) =>
  completedJobs ? revenueCents / completedJobs : null;

/** The four figures that follow the chosen period, each with its change from the period before. */
export default function DashboardKpiGrid({ isLoading, stats, comparedWith }: DashboardKpiGridProps) {
  const { currencySymbol } = useTenant();
  const money = (cents: number) => formatCurrency(centsToDollars(cents), currencySymbol);

  const figures = [
    { label: 'Completed revenue', read: (t: DashboardTotals) => t.revenueCents, format: money },
    { label: 'Jobs completed', read: (t: DashboardTotals) => t.completedJobs, format: (n: number) => n.toLocaleString('en-US') },
    { label: 'Average job value', read: averageValue, format: money },
    {
      label: 'Average time to assign',
      read: (t: DashboardTotals) => t.avgAssignMinutes,
      format: formatDuration,
      lowerIsBetter: true,
    },
  ];

  return (
    <dl aria-busy={isLoading} className="grid grid-cols-2 gap-3 @min-[42rem]:gap-4 @min-[60rem]:grid-cols-4">
      {figures.map(({ label, read, format, lowerIsBetter }) => {
        const value = stats && read(stats);
        const before = stats?.previous && read(stats.previous);
        return (
          <div key={label} className="min-w-0 rounded-xl border border-slate-200 bg-white px-4 py-3 @min-[42rem]:px-5 @min-[42rem]:py-4">
            <dt className="text-[13px] font-medium leading-5 text-slate-600">{label}</dt>
            <dd className="mt-1 text-lg font-semibold leading-9 tracking-tight text-slate-900 @min-[26rem]:text-xl @min-[42rem]:text-[26px]">
              {isLoading ? (
                <span className="block h-9 w-28 animate-pulse rounded bg-slate-100" />
              ) : value === undefined || value === null ? (
                '—'
              ) : (
                format(value)
              )}
            </dd>
            <dd className="mt-1 flex min-h-5 flex-wrap items-center gap-x-1.5 text-xs text-slate-500">
              {isLoading ? (
                'Loading'
              ) : !stats ? (
                'Could not load'
              ) : value !== undefined && value !== null && before && comparedWith ? (
                <Change now={value} before={before} lowerIsBetter={lowerIsBetter} comparedWith={comparedWith} />
              ) : comparedWith ? (
                'Nothing earlier to compare'
              ) : (
                'All time'
              )}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

interface ChangeProps {
  now: number;
  before: number;
  lowerIsBetter?: boolean;
  comparedWith: string;
}

function Change({ now, before, lowerIsBetter = false, comparedWith }: ChangeProps) {
  const percent = Math.round(((now - before) / before) * 100);
  if (percent === 0) return <>Same as {comparedWith}</>;
  const isUp = percent > 0;
  const Icon = isUp ? ArrowUp : ArrowDown;
  return (
    <>
      <span
        className={`inline-flex items-center gap-0.5 font-semibold ${isUp === lowerIsBetter ? 'text-red-700' : 'text-emerald-700'}`}
      >
        <Icon aria-hidden="true" className="size-3.5" strokeWidth={2.5} />
        <span className="sr-only">{isUp ? 'Up' : 'Down'}</span>
        {Math.abs(percent).toLocaleString('en-US')}%
      </span>
      vs {comparedWith}
    </>
  );
}
