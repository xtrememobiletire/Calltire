import { Search } from 'lucide-react';
import { JOB_URGENCIES, URGENCIES } from '../../constants/statuses';
import { REGIONS } from '../../constants/regions';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Tabs from '../ui/Tabs';

/** The server's own job statuses. "En route" and "On scene" are stages of these and cannot be filtered on. */
const VIEWS = [
  { id: 'ACTIVE', label: 'Active' },
  { id: 'PENDING', label: 'Pending' },
  { id: 'ASSIGNED', label: 'Assigned' },
  { id: 'IN_PROGRESS', label: 'In progress' },
  { id: 'COMPLETED', label: 'Completed' },
  { id: 'CANCELLED', label: 'Cancelled' },
] as const;

export type JobView = (typeof VIEWS)[number]['id'];

export interface JobFilterValues {
  search: string;
  region: 'ALL' | 'CA' | 'UK' | 'US';
  category: string;
  urgency: string;
}

interface JobFiltersProps {
  view: JobView;
  onViewChange: (view: JobView) => void;
  /** Number of jobs in the current view; undefined while unknown. */
  total?: number;
  filters: JobFilterValues;
  onFiltersChange: (change: Partial<JobFilterValues>) => void;
  /** Present when any filter is set. */
  onClear?: () => void;
}

export default function JobFilters({ view, onViewChange, total, filters, onFiltersChange, onClear }: JobFiltersProps) {
  return (
    <>
      <Tabs
        items={VIEWS.map((item) => (item.id === view ? { ...item, count: total } : item))}
        value={view}
        onChange={onViewChange}
      />

      <div className="grid grid-cols-2 gap-2 border-b border-slate-200 px-4 py-3 sm:px-5 lg:flex">
        <div className="relative col-span-2 lg:flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
          <Input
            type="search"
            aria-label="Search jobs"
            value={filters.search}
            onChange={(e) => onFiltersChange({ search: e.target.value })}
            placeholder="Job, name, phone or address"
            className="pl-9"
          />
        </div>
        <Select
          aria-label="Region"
          value={filters.region}
          onChange={(e) => onFiltersChange({ region: e.target.value as JobFilterValues['region'] })}
          className="lg:w-40"
        >
          <option value="ALL">All regions</option>
          {Object.values(REGIONS).map(({ code, name }) => (
            <option key={code} value={code}>
              {name}
            </option>
          ))}
        </Select>
        <Select
          aria-label="Customer type"
          value={filters.category}
          onChange={(e) => onFiltersChange({ category: e.target.value })}
          className="lg:w-40"
        >
          <option value="ALL">All customers</option>
          <option value="RETAIL">Retail</option>
          <option value="MEMBER">Members</option>
        </Select>
        <Select
          aria-label="Urgency"
          value={filters.urgency}
          onChange={(e) => onFiltersChange({ urgency: e.target.value })}
          className="lg:w-36"
        >
          <option value="">Any urgency</option>
          {JOB_URGENCIES.map((u) => (
            <option key={u} value={u}>
              {URGENCIES[u].label}
            </option>
          ))}
        </Select>
        {onClear && (
          <Button variant="ghost" onClick={onClear} className="min-h-11 sm:min-h-9">
            Clear filters
          </Button>
        )}
      </div>
    </>
  );
}
