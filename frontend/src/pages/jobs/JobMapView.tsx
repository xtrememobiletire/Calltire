import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import JobMap from '../../components/maps/JobMap';
import MapJobList from '../../components/maps/MapJobList';
import { mapService, type MapJob } from '../../services/mapService';
import { useTenant } from '../../context/TenantContext';
import Button from '../../components/ui/Button';

export default function JobMapView() {
  const { country } = useTenant();
  const [search, setSearch] = useState('');
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const { data: jobs = [], isLoading, refetch } = useQuery({
    queryKey: ['jobs-map-view', country],
    queryFn: () => mapService.getJobs({ countryCode: country }),
  });

  const filtered = jobs.filter((j) => {
    const matchesStatus =
      statusFilter === 'ALL'
        ? true
        : statusFilter === 'ACTIVE'
        ? j.status === 'ASSIGNED' || j.status === 'IN_PROGRESS' || j.status === 'PENDING'
        : j.status === statusFilter;

    const term = search.toLowerCase().trim();
    if (!term) return matchesStatus;

    const matchesSearch =
      j.jobCode.toLowerCase().includes(term) ||
      (j.serviceAddress && j.serviceAddress.toLowerCase().includes(term)) ||
      (j.customer?.fullName && j.customer.fullName.toLowerCase().includes(term));

    return matchesStatus && matchesSearch;
  });

  return (
    <div>
      <PageHeader
        title="Job map"
        subtitle="Jobs without a map position are not shown."
        actions={
          <Button onClick={() => refetch()}>
            <RefreshCw size={16} />
            Refresh
          </Button>
        }
      />

      <div className="grid overflow-clip rounded-xl border border-slate-200 bg-white lg:h-[calc(100dvh-13rem)] lg:max-h-[45rem] lg:min-h-[28rem] lg:grid-cols-[minmax(0,1fr)_22rem]">
        <JobMap
          jobs={filtered}
          selectedJobId={selectedJobId}
          onSelectJob={(j: MapJob) => setSelectedJobId(j.id)}
          height="100%"
          className="h-80 lg:h-full"
        />
        <div className="flex max-h-[32rem] min-h-0 flex-col border-t border-slate-200 lg:max-h-none lg:border-l lg:border-t-0">
          <MapJobList
            jobs={filtered}
            message={isLoading ? 'Loading jobs' : undefined}
            selectedId={selectedJobId}
            onSelect={(j) => setSelectedJobId(j.id)}
            search={search}
            onSearchChange={setSearch}
            status={statusFilter}
            onStatusChange={setStatusFilter}
          />
        </div>
      </div>
    </div>
  );
}
