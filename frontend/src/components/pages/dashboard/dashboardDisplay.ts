import type { JobRow } from '../../jobs/jobDisplay';
import { jobArrival, jobDriver } from '../../jobs/jobDisplay';

/** Chart colours. Blue is the data, grey is context, and amber means waiting, as in StatusDot. */
export const CHART = {
  main: '#2563eb',
  context: '#cbd5e1',
  waiting: '#f59e0b',
  assigned: '#60a5fa',
  inProgress: '#1d4ed8',
  grid: '#e2e8f0',
  axis: '#64748b',
} as const;

export const JOBS_LEGEND = [
  { label: 'Completed', color: CHART.main },
  { label: 'Open or cancelled', color: CHART.context },
];

/** "9 AM", "Dec 24" or "Dec 2026" for a trend key, which is already in the region's own time. */
export function trendLabel(key: string): string {
  const [year, month, day = 1, hour = 0] = key.split(/[-T]/).map(Number);
  const options: Intl.DateTimeFormatOptions = key.includes('T')
    ? { hour: 'numeric' }
    : key.length === 10
      ? { month: 'short', day: 'numeric' }
      : { month: 'short', year: 'numeric' };
  return new Date(Date.UTC(year, month - 1, day, hour)).toLocaleString('en-US', { ...options, timeZone: 'UTC' });
}

/** "CA$1,200" or "CA$12.5K", for chart axes. */
export function shortMoney(cents: number, symbol: string): string {
  const value = cents / 100;
  const text = value >= 10_000 ? `${Number((value / 1000).toFixed(1))}K` : value.toLocaleString('en-US', { maximumFractionDigits: 0 });
  return `${symbol}${text}`;
}

export function formatDuration(minutes: number): string {
  const rounded = Math.round(minutes);
  if (rounded < 60) return `${rounded} min`;
  if (rounded < 2880) return `${Math.floor(rounded / 60)}h ${rounded % 60}m`;
  return `${Math.round(rounded / 1440)} days`;
}

/** Open jobs by the stage they are in. */
export function countStages(jobs: JobRow[]) {
  const counts = { waiting: 0, assigned: 0, inProgress: 0, late: 0 };
  for (const job of jobs) {
    if (!jobDriver(job)) counts.waiting += 1;
    else if (job.status === 'ASSIGNED' || job.status === 'PENDING') counts.assigned += 1;
    else counts.inProgress += 1;
    if (jobArrival(job)?.isOverdue) counts.late += 1;
  }
  return counts;
}
