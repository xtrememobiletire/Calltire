import { useState, useMemo, lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Plus, RefreshCw, Search } from 'lucide-react';

const FleetJobDetailModal = lazy(() => import('../components/pages/jobs/FleetJobDetailModal'));
const AssignDriverModal = lazy(() => import('../components/pages/jobs/AssignDriverModal'));
const CreateFleetJobModal = lazy(() => import('../components/pages/jobs/CreateFleetJobModal'));
import JobListContainer from '../components/pages/jobs/JobListContainer';
import { REGIONS } from '../constants/regions';
import { useTenant } from '../context/TenantContext';
import { fleetService } from '../services/fleetService';
import { jobService } from '../services/jobService';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import PageHeader from '../components/ui/PageHeader';
import Select from '../components/ui/Select';
import Tabs from '../components/ui/Tabs';

const VIEWS = [
  { id: 'ACTIVE', label: 'Active' },
  { id: 'PENDING', label: 'Pending' },
  { id: 'ASSIGNED', label: 'Assigned' },
  { id: 'IN_PROGRESS', label: 'In progress' },
  { id: 'COMPLETED', label: 'Completed' },
] as const;

type FleetJobView = (typeof VIEWS)[number]['id'];

export default function FleetJobs() {
  const { country: tenantCountry } = useTenant();
  const [view, setView] = useState<FleetJobView>('ACTIVE');
  const [selectedCountry, setSelectedCountry] = useState<string>(tenantCountry || 'CA');
  const [selectedFleetId, setSelectedFleetId] = useState<string>('');
  const [search, setSearch] = useState<string>('');
  const [page, setPage] = useState<number>(1);

  const [selectedJob, setSelectedJob] = useState<any>(null);
  const [assignJob, setAssignJob] = useState<any>(null);
  const [isCreateOpen, setIsCreateOpen] = useState<boolean>(false);

  const {
    data: jobsResponse,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['fleet-jobs', selectedCountry, selectedFleetId, view, search, page],
    queryFn: () => jobService.getJobs({
      page,
      limit: 25,
      countryCode: selectedCountry,
      status: view,
      search: search || undefined,
      fleetId: selectedFleetId || undefined,
      isFleetJob: 'true' as any,
    } as any),
    refetchInterval: 15000,
  });

  const { data: fleets = [] } = useQuery({
    queryKey: ['fleets-filter', selectedCountry],
    queryFn: async () => {
      const res = await fleetService.getFleets({ countryCode: selectedCountry });
      return res?.data || [];
    },
  });

  const rawJobs = (jobsResponse?.data || []).filter(
    (j: any) => {
      if (!j.fleetId && !j.isTestService) return false;
      if (j.status === 'UNVERIFIED_PUBLIC') return false;
      return (view === 'COMPLETED') === (j.status === 'COMPLETED');
    }
  );
  const meta = jobsResponse?.pagination || { page: 1, totalPages: 1, total: 0 };

  const liveSelectedJob = useMemo(
    () => rawJobs.find((j: any) => j.id === selectedJob?.id) || selectedJob,
    [rawJobs, selectedJob]
  );

  // Figures for the region and fleet, whatever view is open
  const { data: summaryResponse } = useQuery({
    queryKey: ['fleet-jobs-summary', selectedCountry, selectedFleetId],
    queryFn: () => jobService.getJobs({
      page: 1,
      limit: 100,
      countryCode: selectedCountry,
      fleetId: selectedFleetId || undefined,
      isFleetJob: 'true' as any,
    } as any),
    staleTime: 15000,
    refetchInterval: 15000,
  });

  const summaryJobs = useMemo(() => {
    return (summaryResponse?.data || []).filter(
      (j: any) => Boolean(j.fleetId || j.isTestService)
    );
  }, [summaryResponse]);

  const counters = useMemo(() => {
    const pending = summaryJobs.filter((j: any) => j.status === 'PENDING').length;
    const inProgress = summaryJobs.filter((j: any) => ['ASSIGNED', 'IN_PROGRESS'].includes(j.status)).length;
    const unverified = summaryJobs.filter((j: any) => j.status === 'UNVERIFIED_PUBLIC').length;
    const completed = summaryJobs.filter((j: any) => ['COMPLETED', 'PAID'].includes(j.status)).length;
    return {
      pending,
      inProgress,
      unverified,
      completed,
    };
  }, [summaryJobs]);

  const countedJobs = summaryResponse?.data.length ?? 0;
  const isPartialCount = (summaryResponse?.pagination.total ?? 0) > countedJobs;
  const figures = [
    { label: 'Pending', value: counters.pending, note: 'Waiting for a driver' },
    { label: 'Under way', value: counters.inProgress, note: 'Assigned or in progress' },
    {
      label: 'Bookings to verify',
      value: counters.unverified,
      note: (
        <Link to="/bookings" className="-my-1.5 inline-block rounded-sm py-1.5 underline underline-offset-2 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-slate-900">
          Open bookings
        </Link>
      ),
    },
    {
      label: 'Completed',
      value: counters.completed,
      note: isPartialCount ? `Among the latest ${countedJobs} jobs` : 'All time',
    },
  ];

  const clearFilters = search || selectedFleetId
    ? () => {
        setSearch('');
        setSelectedFleetId('');
        setPage(1);
      }
    : undefined;

  return (
    <div>
      <PageHeader
        title="Fleet jobs"
        subtitle="Jobs for fleet accounts, and trial services for prospects."
        actions={
          <div className="flex items-center gap-2">
            <Button onClick={() => refetch()} title="Refresh the list" aria-label="Refresh the list" className="w-9 px-0">
              <RefreshCw size={16} className={isFetching ? 'animate-spin' : ''} />
            </Button>
            <Button variant="primary" onClick={() => setIsCreateOpen(true)}>
              <Plus size={16} />
              <span>New fleet job</span>
            </Button>
          </div>
        }
      />

      <dl
        aria-busy={!summaryResponse}
        className="mb-4 grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 sm:mb-6 sm:grid-cols-2 xl:grid-cols-4"
      >
        {figures.map(({ label, value, note }) => (
          <div
            key={label}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 bg-white px-4 py-3 sm:block sm:px-5 sm:py-4"
          >
            <dt className="text-[13px] font-medium leading-5 text-slate-600">{label}</dt>
            <dd className="row-span-2 text-xl font-semibold leading-8 tracking-tight tabular-nums text-slate-900 sm:mt-1 sm:text-[26px] sm:leading-9">
              {summaryResponse ? value : '—'}
            </dd>
            <dd className="text-xs leading-4.5 text-slate-500">{note}</dd>
          </div>
        ))}
      </dl>

      <div className="overflow-clip rounded-xl border border-slate-200 bg-white">
        <Tabs
          items={VIEWS.map((item) => (item.id === view ? { ...item, count: jobsResponse?.pagination.total } : item))}
          value={view}
          onChange={(next) => {
            setView(next);
            setPage(1);
          }}
        />

        <div className="grid grid-cols-2 gap-2 border-b border-slate-200 px-4 py-3 sm:px-5 lg:flex">
          <div className="relative col-span-2 lg:flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
            <Input
              type="search"
              aria-label="Search fleet jobs"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Job, contact, phone, address or notes"
              className="pl-9"
            />
          </div>
          <Select
            aria-label="Region"
            value={selectedCountry}
            onChange={(e) => {
              setSelectedCountry(e.target.value);
              setPage(1);
            }}
            className="lg:w-40"
          >
            {Object.values(REGIONS).map(({ code, name }) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Fleet"
            value={selectedFleetId}
            onChange={(e) => {
              setSelectedFleetId(e.target.value);
              setPage(1);
            }}
            className="lg:w-56"
          >
            <option value="">All fleets</option>
            {fleets.map((f: any) => (
              <option key={f.id} value={f.id}>
                {f.name} ({f.fleetCode})
              </option>
            ))}
          </Select>
          {clearFilters && (
            <Button variant="ghost" onClick={clearFilters} className="min-h-11 sm:min-h-9">
              Clear filters
            </Button>
          )}
        </div>

        <JobListContainer
          isLoading={isLoading}
          isError={isError && !jobsResponse}
          isStale={false}
          jobs={rawJobs}
          pagination={{ ...meta, page }}
          onPageChange={setPage}
          onViewJob={setSelectedJob}
          onAssignDriver={setAssignJob}
          onCreateJobClick={() => setIsCreateOpen(true)}
          onRetry={refetch}
          onClearFilters={clearFilters}
        />
      </div>

      {selectedJob && (
        <Suspense fallback={null}>
          <FleetJobDetailModal
            isOpen={Boolean(selectedJob)}
            onClose={() => setSelectedJob(null)}
            job={liveSelectedJob}
          />
        </Suspense>
      )}

      {assignJob && (
        <Suspense fallback={null}>
          <AssignDriverModal
            isOpen={Boolean(assignJob)}
            onClose={() => {
              setAssignJob(null);
              refetch();
            }}
            job={assignJob}
          />
        </Suspense>
      )}

      {isCreateOpen && (
        <Suspense fallback={null}>
          <CreateFleetJobModal
            isOpen={isCreateOpen}
            onClose={() => {
              setIsCreateOpen(false);
              refetch();
            }}
          />
        </Suspense>
      )}
    </div>
  );
}
