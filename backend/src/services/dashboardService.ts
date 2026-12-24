import { prisma } from '../config/database.js';
import { getTimeframeBounds } from '../utils/timezone.js';

type Region = 'CA' | 'US' | 'UK';
type Timeframe = 'today' | 'week' | 'month' | 'all';

// `not startsWith` alone drops drivers whose assignedVehicle is null, so null is matched explicitly.
const INTERNAL_DRIVER = {
  role: 'DRIVER' as const,
  deletedAt: null,
  OR: [{ assignedVehicle: null }, { NOT: { assignedVehicle: { startsWith: 'EXTERNAL' } } }],
};

/**
 * Operational figures for one region, in that region's currency.
 * activeJobs and driver figures are current; revenue and assignment time cover jobs
 * created in the timeframe. Revenue matches the Accounting summary (completed jobs only).
 * Assignment time excludes FUTURE jobs and reflects the latest assignment, because
 * reassigning a job overwrites assignedAt.
 */
export async function getDashboardStats(countryCode: Region, timeframe: Timeframe) {
  const createdAt = timeframe === 'all' ? undefined : getTimeframeBounds(timeframe, countryCode);
  const period = { countryCode, ...(createdAt ? { createdAt } : {}) };
  const active = { countryCode, status: { in: ['ASSIGNED' as const, 'IN_PROGRESS' as const] } };

  const [activeJobs, revenue, assignedJobs, driversTotal, busyDrivers] = await Promise.all([
    prisma.job.count({ where: active }),
    prisma.job.aggregate({
      where: { ...period, status: 'COMPLETED' },
      _sum: { totalCents: true },
      _count: { _all: true },
    }),
    prisma.job.findMany({
      where: { ...period, assignedAt: { not: null }, urgency: { not: 'FUTURE' } },
      select: { createdAt: true, assignedAt: true },
    }),
    prisma.user.count({ where: { ...INTERNAL_DRIVER, countryCode } }),
    prisma.job.findMany({
      where: { ...active, driver: { is: { ...INTERNAL_DRIVER, countryCode } } },
      select: { driverId: true },
      distinct: ['driverId'],
    }),
  ]);

  const totalMs = assignedJobs.reduce(
    (sum, job) => sum + Math.max(0, job.assignedAt!.getTime() - job.createdAt.getTime()),
    0
  );

  return {
    activeJobs,
    completedJobs: revenue._count._all,
    revenueCents: revenue._sum.totalCents ?? 0,
    avgAssignMinutes: assignedJobs.length ? totalMs / assignedJobs.length / 60000 : null,
    assignedJobsMeasured: assignedJobs.length,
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
