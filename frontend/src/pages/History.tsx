import { useState, useMemo } from 'react';
import { RefreshCw } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import { useJobs } from '../hooks/useJobs';
import { useAuth } from '../context/AuthContext';
import { useTenant } from '../context/TenantContext';
import { formatCurrency, centsToDollars } from '../utils/currency';
import { formatDate } from '../utils/date';
import Button from '../components/ui/Button';
import Select from '../components/ui/Select';
import StatusDot from '../components/ui/StatusDot';
import Tabs from '../components/ui/Tabs';
import { jobWork } from '../components/jobs/jobDisplay';
import { PAYMENT_METHODS, jobSymbol } from '../components/technician/technicianJob';

export type TimeframeFilter = 'THIS_MONTH' | 'THIS_YEAR' | 'LAST_7_DAYS' | 'TODAY' | 'LIFETIME';

const timeframeLabels: Record<TimeframeFilter, string> = {
  THIS_MONTH: 'This month',
  THIS_YEAR: 'This year',
  LAST_7_DAYS: 'Last 7 days',
  TODAY: 'Today',
  LIFETIME: 'All time',
};

const isWithinTimeframe = (dateStr: string | null | undefined, tf: TimeframeFilter) => {
  if (tf === 'LIFETIME') return true;
  if (!dateStr) return false;
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return false;

  const now = new Date();
  if (tf === 'TODAY') {
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return date >= startOfToday;
  }
  if (tf === 'LAST_7_DAYS') {
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    return date >= sevenDaysAgo;
  }
  if (tf === 'THIS_MONTH') {
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    return date >= startOfMonth;
  }
  if (tf === 'THIS_YEAR') {
    const startOfYear = new Date(now.getFullYear(), 0, 1);
    return date >= startOfYear;
  }
  return true;
};

export default function History() {
  const { user } = useAuth();
  const { currencySymbol } = useTenant();
  const isDriver = user?.role === 'DRIVER';

  const [timeframe, setTimeframe] = useState<TimeframeFilter>('THIS_MONTH');
  const [filterTab, setFilterTab] = useState<'ALL' | 'PENDING_AUDIT' | 'AUDITED' | 'CANCELLED'>('ALL');

  const { data: jobsResponse, isLoading, isError, isFetching, refetch } = useJobs({
    limit: 100,
    driverId: isDriver ? user?.id : undefined,
  });

  const rawJobs = jobsResponse?.data || [];
  // Scoped to driver if driver, then filter for completed or cancelled orders
  const scopedJobs = isDriver && user?.id
    ? rawJobs.filter((j: any) => j.driverId === user.id || j.driver?.id === user.id || j.lastDeclinedDriverId === user.id)
    : rawJobs;

  const getJobDate = (job: any) => job.completedAt || job.updatedAt || job.createdAt;

  const timeframeJobs = useMemo(() => {
    return scopedJobs.filter((j: any) => {
      const isDeclinedByMe = isDriver && j.lastDeclinedDriverId === user?.id;
      const isHistoryStatus = j.status === 'COMPLETED' || j.status === 'CANCELLED' || isDeclinedByMe;
      if (!isHistoryStatus) return false;
      return isWithinTimeframe(getJobDate(j), timeframe);
    });
  }, [scopedJobs, timeframe, isDriver, user?.id]);

  const isJobAudited = (job: any): boolean => {
    return Boolean(job.isAudited || job.auditedById || job.expenseStatedById);
  };

  const completedJobs = useMemo(() => {
    return timeframeJobs.filter((j: any) => j.status === 'COMPLETED');
  }, [timeframeJobs]);

  const auditedJobs = useMemo(() => {
    return completedJobs.filter((j: any) => isJobAudited(j) && (j.repairerFeeCents || 0) > 0);
  }, [completedJobs]);

  const pendingAuditJobs = useMemo(() => {
    return completedJobs.filter((j: any) => !isJobAudited(j) || !(j.repairerFeeCents && j.repairerFeeCents > 0));
  }, [completedJobs]);

  const cancelledJobs = useMemo(() => {
    return timeframeJobs.filter((j: any) => j.status === 'CANCELLED' || (isDriver && j.lastDeclinedDriverId === user?.id));
  }, [timeframeJobs, isDriver, user?.id]);

  const auditedEarnedCents = useMemo(() => {
    return auditedJobs.reduce((sum: number, j: any) => sum + (j.repairerFeeCents || 0), 0);
  }, [auditedJobs]);

  const displayedJobs = useMemo(() => {
    if (filterTab === 'PENDING_AUDIT') return pendingAuditJobs;
    if (filterTab === 'AUDITED') return auditedJobs;
    if (filterTab === 'CANCELLED') return cancelledJobs;
    return timeframeJobs;
  }, [filterTab, timeframeJobs, pendingAuditJobs, auditedJobs, cancelledJobs]);

  const figures = [
    { label: 'Confirmed pay', value: formatCurrency(centsToDollars(auditedEarnedCents), currencySymbol) },
    { label: 'Completed jobs', value: String(completedJobs.length) },
    { label: 'Waiting for pay to be confirmed', value: String(pendingAuditJobs.length) },
  ];

  return (
    <div>
      <PageHeader
        title="History"
        subtitle="Finished jobs and your pay for them"
        actions={
          <>
            <Select
              aria-label="Period"
              value={timeframe}
              onChange={(e) => setTimeframe(e.target.value as TimeframeFilter)}
              className="w-auto"
            >
              {(Object.keys(timeframeLabels) as TimeframeFilter[]).map((option) => (
                <option key={option} value={option}>
                  {timeframeLabels[option]}
                </option>
              ))}
            </Select>
            <Button onClick={() => refetch()} disabled={isFetching} className="min-h-11 sm:min-h-9">
              <RefreshCw className={isFetching ? 'size-4 animate-spin' : 'size-4'} />
              Refresh
            </Button>
          </>
        }
      />

      <dl
        aria-busy={isLoading}
        className="mb-4 grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 sm:mb-6 sm:grid-cols-3"
      >
        {figures.map(({ label, value }) => (
          <div key={label} className="flex items-center justify-between gap-4 bg-white px-4 py-3 sm:block sm:px-5 sm:py-4">
            <dt className="text-[13px] font-medium leading-5 text-slate-600">{label}</dt>
            <dd className="text-xl font-semibold leading-8 tracking-tight tabular-nums text-slate-900 sm:mt-1">
              {jobsResponse ? value : '—'}
            </dd>
          </div>
        ))}
      </dl>

      <div className="overflow-clip rounded-xl border border-slate-200 bg-white">
        <Tabs
          items={[
            { id: 'ALL', label: 'All', count: jobsResponse && timeframeJobs.length },
            { id: 'AUDITED', label: 'Pay confirmed', count: jobsResponse && auditedJobs.length },
            { id: 'PENDING_AUDIT', label: 'Pay not confirmed', count: jobsResponse && pendingAuditJobs.length },
            { id: 'CANCELLED', label: 'Cancelled or declined', count: jobsResponse && cancelledJobs.length },
          ]}
          value={filterTab}
          onChange={setFilterTab}
        />

        {isLoading ? (
          <p role="status" className="px-4 py-10 text-center text-sm text-slate-600">
            Loading your history…
          </p>
        ) : isError && !jobsResponse ? (
          <div role="alert" className="space-y-3 px-4 py-10 text-center text-sm text-slate-700">
            <p>Your history could not be loaded. Check your connection.</p>
            <Button size="lg" onClick={() => refetch()}>
              Try again
            </Button>
          </div>
        ) : displayedJobs.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-slate-600">No jobs here for this period.</p>
        ) : (
          <ul className="@container divide-y divide-slate-200">
            {displayedJobs.map((job: any) => {
              const isCompleted = job.status === 'COMPLETED';
              const isDeclinedByMe = isDriver && !isCompleted && job.lastDeclinedDriverId === user?.id;
              const feeCents = job.repairerFeeCents || 0;
              const symbol = jobSymbol(job, currencySymbol);
              const work = jobWork(job);
              const total = formatCurrency(centsToDollars(job.totalCents || job.cashCollectedCents || 0), symbol);

              return (
                <li key={job.id} className="px-4 py-4 text-[13px] leading-5 text-slate-600 sm:px-5">
                  <div className="flex items-start justify-between gap-3">
                    <p>
                      <span className="block font-semibold tabular-nums text-slate-900">
                        {job.jobCode || job.jobNumber}
                      </span>
                      <span className="block text-xs">{formatDate(job.completedAt || job.createdAt)}</span>
                    </p>
                    <StatusDot status={isDeclinedByMe ? 'DECLINED' : job.status} />
                  </div>

                  <div className="mt-2 grid gap-x-6 gap-y-2 @min-[44rem]:grid-cols-3">
                    <div className="min-w-0">
                      <p className="break-words text-sm font-semibold text-slate-900">
                        {job.customer?.fullName || job.recipientName || 'Customer'}
                      </p>
                      {job.customer?.phone && (
                        <a
                          href={`tel:${job.customer.phone}`}
                          className="inline-flex min-h-11 items-center tabular-nums underline underline-offset-2 hover:text-slate-900 sm:min-h-0"
                        >
                          {job.customer.phone}
                        </a>
                      )}
                    </div>
                    <div className="min-w-0 break-words">
                      <p>{job.serviceAddress || 'No address recorded'}</p>
                      <p>{[work.vehicle, work.tire].filter(Boolean).join(' · ')}</p>
                    </div>
                    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-right">
                      <dt className="text-left">Job total</dt>
                      <dd className="font-medium tabular-nums text-slate-900">
                        {total}
                        {isCompleted && (
                          <span className="block font-normal text-slate-600">
                            {PAYMENT_METHODS[job.paymentMethod || 'CASH'] ?? job.paymentMethod}
                          </span>
                        )}
                      </dd>
                      {isCompleted && (
                        <>
                          <dt className="text-left">Your pay</dt>
                          <dd className="font-medium tabular-nums text-slate-900">
                            {isJobAudited(job) && feeCents > 0
                              ? formatCurrency(centsToDollars(feeCents), symbol)
                              : 'Not confirmed yet'}
                          </dd>
                        </>
                      )}
                    </dl>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
