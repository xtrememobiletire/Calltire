import { useState, lazy, Suspense, useMemo } from 'react';
import { useSearchParams, Navigate, Link } from 'react-router-dom';
import { Plus, RefreshCw, CheckCircle2, Map } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import JobFilters, { type JobFilterValues, type JobView } from '../components/jobs/JobFilters';
import JobListContainer from '../components/pages/jobs/JobListContainer';
import DriverActiveOrderCard from '../components/jobs/DriverActiveOrderCard';
import EmptyState from '../components/ui/EmptyState';

const CreateRoadsideJobModal = lazy(() => import('../components/pages/jobs/CreateRoadsideJobModal'));
const JobDetailModal = lazy(() => import('../components/pages/jobs/JobDetailModal'));
const AssignDriverModal = lazy(() => import('../components/pages/jobs/AssignDriverModal'));
const ExpenseStatingModal = lazy(() => import('../components/accounting/ExpenseStatingModal'));
import { useJobs } from '../hooks/useJobs';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';
import { toast } from 'sonner';
import Button from '../components/ui/Button';

const NO_FILTERS: JobFilterValues = { search: '', region: 'ALL', category: 'ALL', urgency: '' };

export default function Jobs() {
  const { user } = useAuth();
  const isDriver = user?.role === 'DRIVER';
  const isAccountant = user?.role === 'ACCOUNTANT';

  const [searchParams, setSearchParams] = useSearchParams();
  const intakePhoneParam = searchParams.get('intakePhone') || '';

  const [view, setView] = useState<JobView>('ACTIVE');
  const [filters, setFilters] = useState(NO_FILTERS);
  const [page, setPage] = useState(1);

  const [isCreateOpen, setIsCreateOpen] = useState(Boolean(intakePhoneParam));
  const [selectedJob, setSelectedJob] = useState<any>(null);
  const [assignJob, setAssignJob] = useState<any>(null);
  const [cogsJob, setCogsJob] = useState<any>(null);

  const {
    data: jobsResponse,
    isLoading,
    isFetching,
    isError,
    isPlaceholderData,
    refetch,
  } = useJobs({
    page: isDriver ? 1 : page,
    limit: isDriver ? 50 : 20,
    status: isAccountant ? 'COMPLETED' : view,
    urgency: filters.urgency || undefined,
    search: filters.search || undefined,
    driverId: isDriver ? user?.id : undefined,
    countryCode: filters.region,
    jobCategory: filters.category,
    isFleetJob: 'false',
  });

  const rawJobs = jobsResponse?.data || [];
  // Strict non-fleet job visibility for /jobs: fleet jobs belong exclusively to /fleet-jobs
  // Tab isolation: completed jobs show only on the Completed tab, and nothing else shows there
  const visibleJobs = rawJobs.filter((j: any) => {
    if (j.status === 'UNVERIFIED_PUBLIC') return false;
    if (j.fleetId || j.isFleetJob || j.fleet || j.isTestService) return false;
    if (!isDriver) {
      if ((view === 'COMPLETED') !== (j.status === 'COMPLETED')) return false;
    }
    return true;
  });
  // Strict driver isolation: only show jobs where driverId matches current user ID
  const jobs = isDriver && user?.id
    ? visibleJobs.filter((j: any) => j.driverId === user.id || j.driver?.id === user.id)
    : visibleJobs;

  const liveSelectedJob = useMemo(
    () => jobs.find((j: any) => j.id === selectedJob?.id) || selectedJob,
    [jobs, selectedJob]
  );

  if (isAccountant) {
    return <Navigate to="/accounting" replace />;
  }

  // For driver, only show fresh/active orders (not completed, not cancelled)
  const activeJobs = isDriver
    ? jobs.filter((j: any) => j.status !== 'COMPLETED' && j.status !== 'CANCELLED')
    : jobs;

  const pagination = jobsResponse?.pagination || { total: jobs.length, totalPages: 1, page: 1 };

  const handleFiltersChange = (change: Partial<JobFilterValues>) => {
    setFilters((current) => ({ ...current, ...change }));
    setPage(1);
  };

  const hasFilters = Object.entries(NO_FILTERS).some(([key, value]) => filters[key as keyof JobFilterValues] !== value);
  const clearFilters = hasFilters ? () => handleFiltersChange(NO_FILTERS) : undefined;

  const handleCloseCreate = () => {
    setIsCreateOpen(false);
    if (intakePhoneParam) {
      searchParams.delete('intakePhone');
      setSearchParams(searchParams);
    }
  };

  const handleCompleteOrder = async (jobId: string, cashAmountCents: number) => {
    try {
      await api.patch(`/jobs/${jobId}/status`, {
        status: 'COMPLETED',
        cashAmountCents,
      });
      toast.success('Order completed successfully! Cash collection recorded.');
      refetch();
    } catch (err: any) {
      const errorMsg = err?.response?.data?.message || 'Failed to complete order';
      toast.error(errorMsg);
      throw err;
    }
  };

  const pageTitle = isDriver 
    ? 'Orders' 
    : isAccountant 
    ? 'Completed Work Orders' 
    : 'Jobs';

  const pageSubtitle = isDriver 
    ? 'Active service dispatches' 
    : isAccountant 
    ? 'Review resolved roadside dispatches and record COGS across regions' 
    : 'Roadside work orders. Fleet jobs have their own page.';

  return (
    <div>
      <PageHeader
        title={pageTitle}
        subtitle={pageSubtitle}
        actions={
          <div className="flex items-center gap-2">
            <Link
              to="/jobs/map"
              className="btn-secondary"
            >
              <Map size={16} />
              <span>Map</span>
            </Link>
            <Button
              type="button"
              onClick={() => refetch()}
              title="Refresh the list"
              aria-label="Refresh the list"
              className="w-9 px-0"
            >
              <RefreshCw size={16} className={isFetching ? 'animate-spin' : ''} />
            </Button>
            {!isDriver && !isAccountant && (
              <Button
                type="button"
                onClick={() => setIsCreateOpen(true)}
                variant="primary"
              >
                <Plus size={16} />
                <span>New job</span>
              </Button>
            )}
          </div>
        }
      />

      {isDriver ? (
        isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {[1, 2, 3].map((n) => (
              <div key={n} className="bg-white rounded-2xl border border-slate-200 p-5 h-72 animate-pulse" />
            ))}
          </div>
        ) : activeJobs.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title="No active orders"
            description="No open roadside dispatches."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {activeJobs.map((job: any) => (
              <DriverActiveOrderCard
                key={job.id}
                job={job}
                onCompleteOrder={handleCompleteOrder}
              />
            ))}
          </div>
        )
      ) : (
        <div className="overflow-clip rounded-xl border border-slate-200 bg-white">
          {!isAccountant && (
            <JobFilters
              view={view}
              onViewChange={(next) => { setView(next); setPage(1); }}
              total={isPlaceholderData ? undefined : jobsResponse?.pagination.total}
              filters={filters}
              onFiltersChange={handleFiltersChange}
              onClear={clearFilters}
            />
          )}

          <JobListContainer
            isLoading={isLoading}
            isError={isError && (!jobsResponse || isPlaceholderData)}
            isStale={isPlaceholderData}
            jobs={jobs}
            pagination={pagination}
            onPageChange={setPage}
            onViewJob={(job) => {
              if (isAccountant) {
                setCogsJob(job);
              } else {
                setSelectedJob(job);
              }
            }}
            onAssignDriver={setAssignJob}
            onCreateJobClick={() => setIsCreateOpen(true)}
            onRetry={refetch}
            onClearFilters={clearFilters}
          />
        </div>
      )}

      {isCreateOpen && (
        <Suspense fallback={null}>
          <CreateRoadsideJobModal
            isOpen={isCreateOpen}
            onClose={handleCloseCreate}
            prefillPhone={intakePhoneParam}
          />
        </Suspense>
      )}
      {selectedJob && (
        <Suspense fallback={null}>
          <JobDetailModal
            isOpen={!!selectedJob}
            onClose={() => setSelectedJob(null)}
            job={liveSelectedJob}
          />
        </Suspense>
      )}
      {assignJob && (
        <Suspense fallback={null}>
          <AssignDriverModal
            isOpen={!!assignJob}
            onClose={() => setAssignJob(null)}
            job={assignJob}
          />
        </Suspense>
      )}
      {cogsJob && (
        <Suspense fallback={null}>
          <ExpenseStatingModal
            isOpen={!!cogsJob}
            onClose={() => {
              setCogsJob(null);
              refetch();
            }}
            job={{
              id: cogsJob.id,
              jobNumber: cogsJob.jobCode || cogsJob.jobNumber,
              customerName: cogsJob.customer?.name || cogsJob.recipientName || 'Customer',
              countryCode: cogsJob.countryCode,
              currencySymbol: cogsJob.countryCode === 'UK' ? '£' : cogsJob.countryCode === 'CA' ? 'CA$' : '$',
              revenueCents: cogsJob.totalAmount || cogsJob.totalCents || 0,
              costCents: (cogsJob.materialCostCents || 0) + (cogsJob.repairerFeeCents || 0) + (cogsJob.otherExpenseCents || 0),
              materialCostCents: cogsJob.materialCostCents || 0,
              repairerFeeCents: cogsJob.repairerFeeCents || 0,
              otherExpenseCents: cogsJob.otherExpenseCents || 0,
              expenseNotes: cogsJob.expenseNotes,
              profitCents: (cogsJob.totalAmount || cogsJob.totalCents || 0) - ((cogsJob.materialCostCents || 0) + (cogsJob.repairerFeeCents || 0) + (cogsJob.otherExpenseCents || 0)),
              marginPercent: 0,
              paymentStatus: cogsJob.paymentStatus || 'UNPAID',
              date: cogsJob.createdAt,
              itPlatformFeeCents: cogsJob.countryCode === 'CA' ? 150 : 100,
              netAfterItRoyaltyCents: 0,
            }}
          />
        </Suspense>
      )}
    </div>
  );
}
