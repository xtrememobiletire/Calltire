import { useState, lazy, Suspense } from 'react';
import { Plus } from 'lucide-react';
import { Link, Navigate } from 'react-router-dom';
import PageHeader from '../components/ui/PageHeader';
import TimeframeDropdown from '../components/ui/TimeframeDropdown';
import DashboardKpiGrid from '../components/pages/dashboard/DashboardKpiGrid';
import JobQueue from '../components/pages/dashboard/JobQueue';
import { jobDriver, type JobRow } from '../components/jobs/jobDisplay';
import ProximityDistanceTool from '../components/dispatch/ProximityDistanceTool';
import DriverCashTracker from '../components/dispatch/DriverCashTracker';
import { useJobs } from '../hooks/useJobs';
import { useDashboardStats } from '../hooks/useDashboardStats';
import { useTenant } from '../context/TenantContext';
import { useAuth } from '../context/AuthContext';
import Button from '../components/ui/Button';

const CreateRoadsideJobModal = lazy(() => import('../components/pages/jobs/CreateRoadsideJobModal'));
const JobDetailModal = lazy(() => import('../components/jobs/JobDetailModal'));
const AssignDriverModal = lazy(() => import('../components/jobs/AssignDriverModal'));

export default function Dashboard() {
  const { user } = useAuth();
  const { region } = useTenant();
  const [timeframe, setTimeframe] = useState('today');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedJob, setSelectedJob] = useState<JobRow | null>(null);
  const [assignJob, setAssignJob] = useState<JobRow | null>(null);

  const { data: openJobs, isLoading, isError, refetch } = useJobs({ page: 1, limit: 100, status: 'ACTIVE' });
  const { data: stats, isLoading: statsLoading } = useDashboardStats(timeframe);

  if (user?.role === 'ACCOUNTANT') {
    return <Navigate to="/accounting" replace />;
  }

  const jobs: JobRow[] = openJobs?.data ?? [];
  const waiting = jobs.filter((job) => !jobDriver(job));
  const underWay = jobs.filter((job) => jobDriver(job));
  const total = openJobs?.pagination.total ?? 0;
  const problem = isLoading ? 'Loading jobs' : isError && !openJobs ? 'Could not load jobs.' : undefined;
  const retry = isError && !openJobs && (
    <Button size="sm" onClick={() => refetch()}>
      Try again
    </Button>
  );
  const rowActions = { onViewJob: setSelectedJob, onAssignDriver: setAssignJob };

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

      <div className="space-y-6">
        <DashboardKpiGrid isLoading={statsLoading} stats={stats} />

        <div className="grid grid-cols-1 items-start gap-6 @min-[68rem]:grid-cols-[minmax(0,1fr)_18rem]">
          <div className="min-w-0 space-y-6">
            <JobQueue
              title="Waiting for a driver"
              jobs={waiting}
              message={problem ?? (waiting.length === 0 ? 'No open job is waiting for a driver.' : undefined)}
              action={retry}
              {...rowActions}
            />
            <JobQueue
              title="Under way"
              jobs={underWay}
              message={problem ?? (underWay.length === 0 ? 'No driver is on a job right now.' : undefined)}
              action={
                <Link
                  to="/jobs"
                  className="-my-1 inline-block rounded-sm py-1 text-[13px] font-medium text-slate-600 underline-offset-2 hover:text-slate-900 hover:underline focus-visible:outline-2 focus-visible:outline-slate-900"
                >
                  All jobs
                </Link>
              }
              {...rowActions}
            />
            {total > jobs.length && (
              <p className="text-xs text-slate-500">
                Showing the newest {jobs.length} of {total} open jobs.
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 items-start gap-6 @min-[45rem]:grid-cols-2 @min-[68rem]:grid-cols-1">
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
