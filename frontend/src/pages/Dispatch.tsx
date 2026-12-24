import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import JobMap from '../components/maps/JobMap';
import FleetMap from '../components/maps/FleetMap';
import CustomerMap from '../components/maps/CustomerMap';
import MapJobList from '../components/maps/MapJobList';
import { mapService, type MapCustomer, type MapFleet, type MapJob } from '../services/mapService';
import { useTenant } from '../context/TenantContext';
import { useSocket } from '../context/SocketContext';
import Button from '../components/ui/Button';
import Tabs from '../components/ui/Tabs';

type DispatchTab = 'jobs' | 'fleets' | 'customers';

// Stable while loading, so the maps do not redraw their markers on every render.
const NO_FLEETS: MapFleet[] = [];
const NO_CUSTOMERS: MapCustomer[] = [];

export default function Dispatch() {
  const { country, region } = useTenant();
  const { socket } = useSocket();
  const [activeTab, setActiveTab] = useState<DispatchTab>('jobs');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [selectedJob, setSelectedJob] = useState<MapJob | null>(null);

  // 1. Fetch Jobs with coordinates
  const {
    data: jobs = [],
    isLoading: isJobsLoading,
    refetch: refetchJobs,
  } = useQuery({
    queryKey: ['dispatch-map-jobs', country],
    queryFn: () => mapService.getJobs({ countryCode: country }),
    staleTime: 1000 * 30,
  });

  // 2. Fetch Fleets with coordinates
  const {
    data: fleets,
    refetch: refetchFleets,
  } = useQuery({
    queryKey: ['dispatch-map-fleets', country],
    queryFn: () => mapService.getFleets({ countryCode: country }),
    enabled: activeTab === 'fleets',
    staleTime: 1000 * 60,
  });

  // 3. Fetch Customers with coordinates
  const {
    data: customers,
    refetch: refetchCustomers,
  } = useQuery({
    queryKey: ['dispatch-map-customers', country],
    queryFn: () => mapService.getCustomers(country),
    enabled: activeTab === 'customers',
    staleTime: 1000 * 60,
  });

  // Socket updates for real-time dispatch map
  useEffect(() => {
    if (!socket) return;
    const handleJobChange = () => {
      refetchJobs();
    };
    socket.on('job:created', handleJobChange);
    socket.on('job:assigned', handleJobChange);
    socket.on('job:status_updated', handleJobChange);
    return () => {
      socket.off('job:created', handleJobChange);
      socket.off('job:assigned', handleJobChange);
      socket.off('job:status_updated', handleJobChange);
    };
  }, [socket, refetchJobs]);

  // Filter jobs by search and status
  const filteredJobs = jobs.filter((job) => {
    const matchesStatus =
      statusFilter === 'ALL'
        ? true
        : statusFilter === 'ACTIVE'
        ? ['ASSIGNED', 'IN_PROGRESS', 'PENDING', 'EN_ROUTE', 'ON_SCENE', 'ARRIVED'].includes(job.status)
        : job.status === statusFilter;

    const term = search.toLowerCase().trim();
    if (!term) return matchesStatus;

    const matchesSearch =
      job.jobCode.toLowerCase().includes(term) ||
      (job.serviceAddress && job.serviceAddress.toLowerCase().includes(term)) ||
      (job.customer?.fullName && job.customer.fullName.toLowerCase().includes(term)) ||
      (job.vehicle?.licensePlate && job.vehicle.licensePlate.toLowerCase().includes(term)) ||
      (job.driver?.fullName && job.driver.fullName.toLowerCase().includes(term));

    return matchesStatus && matchesSearch;
  });

  const openJobs = jobs.filter((j) =>
    ['ASSIGNED', 'IN_PROGRESS', 'PENDING', 'EN_ROUTE', 'ON_SCENE', 'ARRIVED'].includes(j.status)
  );
  const urgentCount = openJobs.filter((j) => j.urgency === 'URGENT').length;

  const refresh = { jobs: refetchJobs, fleets: refetchFleets, customers: refetchCustomers }[activeTab];

  return (
    <div>
      <PageHeader
        title="Dispatch"
        subtitle={`${region.name}. Records without a map position are not shown.`}
        actions={
          <Button onClick={() => refresh()} title="Refresh the map" aria-label="Refresh the map" className="w-9 px-0">
            <RefreshCw size={16} />
          </Button>
        }
      />

      <div className="overflow-clip rounded-xl border border-slate-200 bg-white">
        <Tabs
          items={[
            { id: 'jobs', label: 'Jobs', count: isJobsLoading ? undefined : jobs.length },
            { id: 'fleets', label: 'Fleets', count: fleets?.length },
            { id: 'customers', label: 'Customers', count: customers?.length },
          ]}
          value={activeTab}
          onChange={setActiveTab}
        />

        {activeTab === 'jobs' && (
          <>
            <p className="border-b border-slate-200 px-4 py-2.5 text-[13px] text-slate-600 sm:px-5">
              {openJobs.length} open
              {urgentCount > 0 && <span className="font-medium text-red-700"> · {urgentCount} urgent</span>}
            </p>
            <div className="grid lg:h-[calc(100dvh-17rem)] lg:max-h-[45rem] lg:min-h-[28rem] lg:grid-cols-[minmax(0,1fr)_22rem]">
              <JobMap
                jobs={filteredJobs}
                selectedJobId={selectedJob?.id}
                onSelectJob={setSelectedJob}
                height="100%"
                className="h-80 lg:h-full"
              />
              <div className="flex max-h-[32rem] min-h-0 flex-col border-t border-slate-200 lg:max-h-none lg:border-l lg:border-t-0">
                <MapJobList
                  jobs={filteredJobs}
                  message={isJobsLoading ? 'Loading jobs' : undefined}
                  selectedId={selectedJob?.id}
                  onSelect={setSelectedJob}
                  search={search}
                  onSearchChange={setSearch}
                  status={statusFilter}
                  onStatusChange={setStatusFilter}
                />
              </div>
            </div>
          </>
        )}
        {activeTab === 'fleets' && <FleetMap fleets={fleets ?? NO_FLEETS} height="min(40rem, 70dvh)" />}
        {activeTab === 'customers' && <CustomerMap customers={customers ?? NO_CUSTOMERS} height="min(40rem, 70dvh)" />}
      </div>
    </div>
  );
}
