import { prisma } from '../config/database.js';
import { getTimeframeBounds } from '../utils/timezone.js';
import {
  TREND_UNIT,
  buildTrend,
  getPreviousBounds,
  rankNames,
  type DashboardTimeframe,
} from '../utils/dashboardTrend.js';

type Region = 'CA' | 'US' | 'UK';

const TOP_SERVICES = 5;

// `not startsWith` alone drops drivers whose assignedVehicle is null, so null is matched explicitly.
const INTERNAL_DRIVER = {
  role: 'DRIVER' as const,
  deletedAt: null,
  OR: [{ assignedVehicle: null }, { NOT: { assignedVehicle: { startsWith: 'EXTERNAL' } } }],
};

interface MeasuredJob {
  createdAt: Date;
  assignedAt: Date | null;
  urgency: string;
  status: string;
  totalCents: number;
}

/** Revenue counts completed jobs only. Assignment time leaves out FUTURE jobs, which wait on purpose. */
function summarise(jobs: MeasuredJob[]) {
  const completed = jobs.filter((job) => job.status === 'COMPLETED');
  const waits = jobs.flatMap((job) =>
    job.assignedAt && job.urgency !== 'FUTURE'
      ? [Math.max(0, job.assignedAt.getTime() - job.createdAt.getTime()) / 60000]
      : []
  );
  return {
    receivedJobs: jobs.length,
    completedJobs: completed.length,
    revenueCents: completed.reduce((sum, job) => sum + job.totalCents, 0),
    avgAssignMinutes: waits.length ? waits.reduce((sum, wait) => sum + wait, 0) / waits.length : null,
    assignedJobsMeasured: waits.length,
  };
}

/**
 * Operational figures for one region, in that region's currency.
 * activeJobs and driver figures are current; everything else covers jobs created in the
 * timeframe. Revenue matches the Accounting summary (completed jobs only). Web bookings nobody
 * has verified yet are not counted as jobs. Assignment time reflects the latest assignment,
 * because reassigning a job overwrites assignedAt.
 */
export async function getDashboardStats(countryCode: Region, timeframe: DashboardTimeframe) {
  const now = new Date();
  const start = timeframe === 'all' ? undefined : getTimeframeBounds(timeframe, countryCode).gte;
  const previousBounds = start ? getPreviousBounds(timeframe, countryCode, start, now) : null;
  const received = { countryCode, status: { not: 'UNVERIFIED_PUBLIC' as const } };
  const period = { ...received, ...(start ? { createdAt: { gte: start } } : {}) };
  const active = { countryCode, status: { in: ['ASSIGNED' as const, 'IN_PROGRESS' as const] } };
  const measured = { createdAt: true, assignedAt: true, urgency: true, status: true, totalCents: true } as const;

  // ponytail: reads one small row per job in the period. Group in SQL if a region passes ~50k jobs.
  const [jobs, previousJobs, services, sources, activeJobs, driversTotal, busyDrivers] = await Promise.all([
    prisma.job.findMany({ where: period, select: measured }),
    previousBounds
      ? prisma.job.findMany({ where: { ...received, createdAt: previousBounds }, select: measured })
      : null,
    prisma.jobServiceItem.groupBy({ by: ['serviceName'], where: { job: period }, _count: { _all: true } }),
    prisma.job.groupBy({ by: ['source'], where: period, _count: { _all: true } }),
    prisma.job.count({ where: active }),
    prisma.user.count({ where: { ...INTERNAL_DRIVER, countryCode } }),
    prisma.job.findMany({
      where: { ...active, driver: { is: { ...INTERNAL_DRIVER, countryCode } } },
      select: { driverId: true },
      distinct: ['driverId'],
    }),
  ]);

  return {
    ...summarise(jobs),
    previous: previousJobs && summarise(previousJobs),
    trend: buildTrend(jobs, TREND_UNIT[timeframe], countryCode, start, now),
    topServices: rankNames(services.map((row) => ({ name: row.serviceName, count: row._count._all })), TOP_SERVICES),
    sources: sources.map((row) => ({ source: row.source, count: row._count._all })),
    activeJobs,
    driversTotal,
    busyDriverIds: busyDrivers.map((job) => job.driverId!),
  };
}

/**
 * Cash collected on jobs whose payment is not yet verified, grouped by driver and
 * sorted by amount. Jobs without a CRM driver are grouped under a null driverId.
 */
export async function getCashOnHand(countryCode: Region) {
  const groups = await prisma.job.groupBy({
    by: ['driverId'],
    where: {
      countryCode,
      cashCollectedCents: { gt: 0 },
      paymentStatus: { notIn: ['VERIFIED_PAID', 'REFUNDED'] },
    },
    _sum: { cashCollectedCents: true },
    _count: { _all: true },
  });

  const driverIds = groups.flatMap((g) => (g.driverId ? [g.driverId] : []));
  const drivers = await prisma.user.findMany({
    where: { id: { in: driverIds } },
    select: { id: true, fullName: true },
  });
  const names = new Map(drivers.map((d) => [d.id, d.fullName]));

  return groups
    .map((g) => ({
      driverId: g.driverId,
      driverName: g.driverId ? (names.get(g.driverId) ?? 'Unknown driver') : 'External contractors',
      jobCount: g._count._all,
      cashCents: g._sum.cashCollectedCents ?? 0,
    }))
    .sort((a, b) => b.cashCents - a.cashCents);
}
