import { useState, lazy, Suspense } from 'react';
import { Plus } from 'lucide-react';
import { Navigate } from 'react-router-dom';
import PageHeader from '../components/ui/PageHeader';
import TimeframeDropdown from '../components/ui/TimeframeDropdown';
import DashboardKpiGrid from '../components/pages/dashboard/DashboardKpiGrid';
import ChartPanel from '../components/pages/dashboard/ChartPanel';
import { JobsChart, RevenueChart } from '../components/pages/dashboard/TrendCharts';
import { JOBS_LEGEND } from '../components/pages/dashboard/dashboardDisplay';
import RightNow from '../components/pages/dashboard/RightNow';
import JobQueue from '../components/pages/dashboard/JobQueue';
import RankedBars from '../components/ui/RankedBars';
import { sourceLabel, type JobRow } from '../components/jobs/jobDisplay';
import ProximityDistanceTool from '../components/dispatch/ProximityDistanceTool';
import DriverCashTracker from '../components/dispatch/DriverCashTracker';
import { useJobs } from '../hooks/useJobs';
import { useDashboardStats } from '../hooks/useDashboardStats';
import { useTenant } from '../context/TenantContext';
import { useAuth } from '../context/AuthContext';
import Button from '../components/ui/Button';
import { cn } from '../utils/cn';

const CreateRoadsideJobModal = lazy(() => import('../components/pages/jobs/CreateRoadsideJobModal'));
const JobDetailModal = lazy(() => import('../components/jobs/JobDetailModal'));
const AssignDriverModal = lazy(() => import('../components/jobs/AssignDriverModal'));

const COMPARED_WITH: Record<string, string> = {
  today: 'this time yesterday',
  week: 'the days before',
  month: 'same days last month',
};

/** Adds up sources that share a name, because two codes both mean the website. */
function rankSources(sources: { source: string; count: number }[]) {
  const totals = new Map<string, number>();
  for (const { source, count } of sources) {
    const label = sourceLabel(source) || 'Other';
    totals.set(label, (totals.get(label) ?? 0) + count);
  }
  return [...totals].map(([label, value]) => ({ id: label, label, value })).sort((a, b) => b.value - a.value);
}

export default function Dashboard() {
  const { user } = useAuth();
  const { region, currencySymbol } = useTenant();
  const [timeframe, setTimeframe] = useState('month');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedJob, setSelectedJob] = useState<JobRow | null>(null);
  const [assignJob, setAssignJob] = useState<JobRow | null>(null);

  const { data: openJobs, isLoading, isError, refetch } = useJobs({ page: 1, limit: 100, status: 'ACTIVE' });
  const { data: stats, isLoading: statsLoading, isPlaceholderData } = useDashboardStats(timeframe);

  if (user?.role === 'ACCOUNTANT') {
    return <Navigate to="/accounting" replace />;
  }

  const jobs: JobRow[] = openJobs?.data ?? [];
  const total = openJobs?.pagination.total ?? 0;
  const problem = isLoading ? 'Loading jobs' : isError && !openJobs ? 'Could not load jobs.' : undefined;

  const trend = stats?.trend ?? [];
  const noStats = statsLoading ? 'Loading' : !stats?.trend ? 'Could not load.' : undefined;
  const noJobs = noStats ?? (trend.some((point) => point.receivedJobs > 0) ? undefined : 'No jobs came in during this period.');
  const noRevenue = noStats ?? (stats?.revenueCents ? undefined : 'No job from this period is completed yet.');
  const topServices = (stats?.topServices ?? []).map(({ name, count }) => ({ id: name, label: name, value: count }));

  return (
    <div className="@container">
      <PageHeader
        title="Dashboard"
        subtitle={`${region.name}, amounts in ${region.currency}`}
        actions={
          <div className="flex items-center gap-2">
            <TimeframeDropdown value={timeframe} onChange={setTimeframe} />
            <Button type="button" onClick={() => setIsCreateOpen(true)} variant="primary">
              <Plus size={16} />
              <span>New job</span>
            </Button>
          </div>
        }
      />

      <div className="space-y-4">
        <div className={cn('space-y-4 transition-opacity', isPlaceholderData && 'opacity-60')}>
          <DashboardKpiGrid isLoading={statsLoading} stats={stats} comparedWith={COMPARED_WITH[timeframe]} />

          <div className="grid grid-cols-1 gap-4 @min-[60rem]:grid-cols-3">
            <ChartPanel title="Completed revenue" message={noRevenue} className="@min-[60rem]:col-span-2">
              <RevenueChart trend={trend} currencySymbol={currencySymbol} />
            </ChartPanel>
            <RightNow jobs={jobs} total={total} message={problem} stats={stats} />
          </div>

          <div className="grid grid-cols-1 gap-4 @min-[42rem]:grid-cols-2 @min-[60rem]:grid-cols-3">
            <ChartPanel
              title="Jobs received"
              message={noJobs}
              legend={JOBS_LEGEND}
              className="@min-[42rem]:col-span-2 @min-[60rem]:col-span-1"
            >
              <JobsChart trend={trend} />
            </ChartPanel>
            <ChartPanel title="Top services" message={noJobs ?? (topServices.length ? undefined : 'No services recorded.')}>
              <RankedBars items={topServices} />
            </ChartPanel>
            <ChartPanel title="Where jobs come from" message={noJobs}>
              <RankedBars items={rankSources(stats?.sources ?? [])} />
            </ChartPanel>
          </div>
        </div>

        <div className="grid grid-cols-1 items-start gap-4 @min-[60rem]:grid-cols-3">
          <div className="min-w-0 @min-[60rem]:col-span-2">
            <JobQueue
              jobs={jobs}
              total={total}
              message={problem}
              onRetry={isError && !openJobs ? () => refetch() : undefined}
              onViewJob={setSelectedJob}
              onAssignDriver={setAssignJob}
            />
          </div>
          <div className="grid grid-cols-1 items-start gap-4 @min-[42rem]:grid-cols-2 @min-[60rem]:grid-cols-1">
            <ProximityDistanceTool busyDriverIds={stats?.busyDriverIds} />
            {/* The cash endpoint is restricted to accounting and management roles */}
            {user?.role !== 'DISPATCHER' && <DriverCashTracker />}
          </div>
        </div>
      </div>

      {isCreateOpen && (
        <Suspense fallback={null}>
          <CreateRoadsideJobModal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} />
        </Suspense>
      )}
      {selectedJob && (
        <Suspense fallback={null}>
          <JobDetailModal isOpen={!!selectedJob} onClose={() => setSelectedJob(null)} job={selectedJob} />
        </Suspense>
      )}
      {assignJob && (
        <Suspense fallback={null}>
          <AssignDriverModal isOpen={!!assignJob} onClose={() => setAssignJob(null)} job={assignJob} />
        </Suspense>
      )}
    </div>
  );
}
