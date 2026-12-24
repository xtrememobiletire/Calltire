import { Search } from 'lucide-react';
import type { MapJob } from '../../services/mapService';
import { cn } from '../../utils/cn';
import { jobArrival } from '../jobs/jobDisplay';
import Input from '../ui/Input';
import Select from '../ui/Select';
import StatusDot from '../ui/StatusDot';

const STATUS_FILTERS = [
  { id: 'ALL', label: 'Any status' },
  { id: 'ACTIVE', label: 'Open' },
  { id: 'PENDING', label: 'Pending' },
  { id: 'ASSIGNED', label: 'Assigned' },
  { id: 'IN_PROGRESS', label: 'In progress' },
  { id: 'COMPLETED', label: 'Completed' },
];

interface MapJobListProps {
  jobs: MapJob[];
  message?: string;
  selectedId?: string | null;
  onSelect: (job: MapJob) => void;
  search: string;
  onSearchChange: (search: string) => void;
  status: string;
  onStatusChange: (status: string) => void;
}

/** Searchable job list beside a map. Choosing a job centres the map on it. */
export default function MapJobList({
  jobs,
  message,
  selectedId,
  onSelect,
  search,
  onSearchChange,
  status,
  onStatusChange,
}: MapJobListProps) {
  return (
    <>
      <div className="grid shrink-0 grid-cols-[minmax(0,1fr)_8.5rem] gap-2 border-b border-slate-200 p-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
          <Input
            type="search"
            aria-label="Search jobs"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search jobs"
            className="pl-9"
          />
        </div>
        <Select aria-label="Status" value={status} onChange={(e) => onStatusChange(e.target.value)}>
          {STATUS_FILTERS.map(({ id, label }) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </Select>
      </div>

      {message || jobs.length === 0 ? (
        <p className="px-4 py-10 text-center text-[13px] text-slate-500">{message ?? 'No jobs match.'}</p>
      ) : (
        <ul className="min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto">
          {jobs.map((job) => {
            const arrival = jobArrival(job);
            const isSelected = selectedId === job.id;
            return (
              <li key={job.id}>
                <button
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelect(job)}
                  className={cn(
                    'block w-full cursor-pointer px-4 py-3 text-left text-[13px] leading-5 transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-slate-900',
                    isSelected ? 'bg-slate-100' : 'hover:bg-slate-50'
                  )}
                >
                  <span className="flex items-center justify-between gap-3">
                    <span className="font-semibold tabular-nums text-slate-900">{job.jobCode}</span>
                    <StatusDot status={job.status === 'ARRIVED' ? 'ON_SCENE' : job.status} className="text-xs" />
                  </span>
                  <span className="block truncate font-medium text-slate-900">
                    {job.customer?.fullName || job.recipientName || 'Customer'}
                  </span>
                  <span className="line-clamp-2 text-xs leading-4.5 text-slate-500">{job.serviceAddress}</span>
                  <span className="mt-1 flex flex-wrap justify-between gap-x-3 text-xs leading-4.5 text-slate-600">
                    {arrival && (
                      <span className={cn(arrival.isOverdue && 'font-medium text-red-700')} title={arrival.shift}>
                        {arrival.headline}
                      </span>
                    )}
                    <span>
                      {job.driver ? job.driver.fullName : 'No driver yet'}
                      {job.driver && job.driverEtaMinutes ? `, ${job.driverEtaMinutes} min away` : ''}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
