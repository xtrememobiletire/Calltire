import { getDefaultTimezoneForCountry, zonedWallTimeToUtc } from './timezone.js';

export type DashboardTimeframe = 'today' | 'week' | 'month' | 'all';
export type TrendUnit = 'hour' | 'day' | 'month';

interface TrendJob {
  createdAt: Date;
  status: string;
  totalCents: number;
}

export interface TrendPoint {
  /** Wall-clock start in the region: "2026-12-24T09", "2026-12-24" or "2026-12". */
  key: string;
  receivedJobs: number;
  completedJobs: number;
  revenueCents: number;
}

export const TREND_UNIT: Record<DashboardTimeframe, TrendUnit> = {
  today: 'hour',
  week: 'day',
  month: 'day',
  all: 'month',
};

const KEY_LENGTH: Record<TrendUnit, number> = { hour: 13, day: 10, month: 7 };
const DAY_MS = 86_400_000;

/** Returns a function that names the hour, day or month a moment falls in, on the region's clock. */
function keyMaker(unit: TrendUnit, countryCode: string) {
  const format = new Intl.DateTimeFormat('en-CA', {
    timeZone: getDefaultTimezoneForCountry(countryCode),
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hourCycle: 'h23',
  });
  return (date: Date) => {
    const parts = Object.fromEntries(format.formatToParts(date).map((part) => [part.type, part.value]));
    return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}`.slice(0, KEY_LENGTH[unit]);
  };
}

function nextKey(key: string, unit: TrendUnit): string {
  const [year, month, day = 1, hour = 0] = key.split(/[-T]/).map(Number);
  const next = {
    hour: Date.UTC(year, month - 1, day, hour + 1),
    day: Date.UTC(year, month - 1, day + 1),
    month: Date.UTC(year, month, 1),
  }[unit];
  return new Date(next).toISOString().slice(0, KEY_LENGTH[unit]);
}

/** Jobs grouped by when they came in, oldest first, with empty hours, days and months included. */
export function buildTrend(
  jobs: TrendJob[],
  unit: TrendUnit,
  countryCode: string,
  start: Date | undefined,
  now: Date
): TrendPoint[] {
  const first = start ?? jobs.reduce<Date | undefined>((min, { createdAt }) => (!min || createdAt < min ? createdAt : min), undefined);
  if (!first) return [];

  const keyOf = keyMaker(unit, countryCode);
  const points = new Map<string, TrendPoint>();
  const last = keyOf(now);
  for (let key = keyOf(first); key <= last; key = nextKey(key, unit)) {
    points.set(key, { key, receivedJobs: 0, completedJobs: 0, revenueCents: 0 });
  }

  for (const job of jobs) {
    const point = points.get(keyOf(job.createdAt));
    if (!point) continue;
    point.receivedJobs += 1;
    if (job.status === 'COMPLETED') {
      point.completedJobs += 1;
      point.revenueCents += job.totalCents;
    }
  }
  return [...points.values()];
}

/**
 * The equally long stretch to compare a timeframe with: yesterday until this time, the days
 * just before the week, or last month until the same point. Null for all time.
 */
export function getPreviousBounds(
  timeframe: DashboardTimeframe,
  countryCode: string,
  start: Date,
  now: Date
): { gte: Date; lt: Date } | null {
  if (timeframe === 'all') return null;
  if (timeframe !== 'month') {
    // The week timeframe is today plus the seven days before it.
    const shift = (timeframe === 'today' ? 1 : 8) * DAY_MS;
    return { gte: new Date(start.getTime() - shift), lt: new Date(now.getTime() - shift) };
  }
  const [year, month] = keyMaker('month', countryCode)(start).split('-').map(Number);
  const previousMonth = new Date(Date.UTC(year, month - 2, 1)).toISOString().slice(0, 10);
  const gte = zonedWallTimeToUtc(previousMonth, 0, 0, getDefaultTimezoneForCountry(countryCode));
  return { gte, lt: new Date(Math.min(start.getTime(), gte.getTime() + now.getTime() - start.getTime())) };
}

/** Totals names that differ only in case or spacing together, largest first. */
export function rankNames(rows: { name: string; count: number }[], limit: number) {
  const totals = new Map<string, { name: string; count: number }>();
  for (const { name, count } of rows) {
    const label = name.trim().replace(/\s+/g, ' ');
    const entry = totals.get(label.toLowerCase());
    if (entry) entry.count += count;
    else totals.set(label.toLowerCase(), { name: label, count });
  }
  return [...totals.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)).slice(0, limit);
}
