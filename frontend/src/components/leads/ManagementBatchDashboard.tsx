import { useState } from 'react';
import { RefreshCw, Search, UploadCloud } from 'lucide-react';
import { REGIONS, type RegionCode } from '../../constants/regions';
import Button from '../ui/Button';
import Input from '../ui/Input';
import PageHeader from '../ui/PageHeader';
import Select from '../ui/Select';
import Tabs from '../ui/Tabs';
import BatchContainerCard, { type BatchItem } from './BatchContainerCard';
import ListMessage, { LoadingRows } from './ListMessage';

const VIEWS = [
  { id: 'ACTIVE', label: 'Active' },
  { id: 'SCHEDULED', label: 'Scheduled' },
  { id: 'COMPLETED', label: 'Completed' },
] as const;

type BatchStatus = (typeof VIEWS)[number]['id'];

const EMPTY: Record<BatchStatus, { title: string; text: string }> = {
  ACTIVE: { title: 'No active batches', text: 'Upload a spreadsheet or start a scheduled batch to begin calling.' },
  SCHEDULED: { title: 'No scheduled batches', text: 'Batches with a later start date show up here.' },
  COMPLETED: { title: 'No completed batches', text: 'Batches show up here when they are finished or closed.' },
};

interface ManagementBatchDashboardProps {
  batches: BatchItem[];
  isLoading: boolean;
  isError: boolean;
  onRefresh: () => void;
  onInspectBatch: (batchId: string) => void;
  onOpenUpload: () => void;
  onOpenGlobalLedger: () => void;
  onStartBatch?: (batchId: string) => void;
  onCloseBatch?: (batchId: string) => void;
  onDistributeBatch?: (batchId: string) => void;
  onReviveBatch?: (batch: BatchItem) => void;
  isAdmin?: boolean;
}

export default function ManagementBatchDashboard({
  batches,
  isLoading,
  isError,
  onRefresh,
  onInspectBatch,
  onOpenUpload,
  onOpenGlobalLedger,
  onStartBatch,
  onCloseBatch,
  onDistributeBatch,
  onReviveBatch,
  isAdmin = false,
}: ManagementBatchDashboardProps) {
  const [selectedStatus, setSelectedStatus] = useState<BatchStatus>('ACTIVE');
  const [countryFilter, setCountryFilter] = useState<'ALL' | RegionCode>('ALL');
  const [search, setSearch] = useState('');

  const views = VIEWS.map((view) => ({
    ...view,
    count: batches.length ? batches.filter((b) => b.status === view.id).length : undefined,
  }));

  const filteredBatches = batches.filter((b) => {
    if (b.status !== selectedStatus) return false;
    if (countryFilter !== 'ALL' && b.countryCode !== countryFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return b.batchName.toLowerCase().includes(q);
    }
    return true;
  });

  const hasFilters = countryFilter !== 'ALL' || search.trim() !== '';

  return (
    <div>
      <PageHeader
        title="Lead batches"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={onRefresh} title="Refresh the list" aria-label="Refresh the list" className="w-9 px-0">
              <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
            </Button>
            <Button onClick={onOpenGlobalLedger}>All leads</Button>
            {isAdmin && (
              <Button variant="primary" onClick={onOpenUpload}>
                <UploadCloud size={16} />
                <span>Upload leads</span>
              </Button>
            )}
          </div>
        }
      />

      <div className="overflow-clip rounded-xl border border-slate-200 bg-white">
        <Tabs items={views} value={selectedStatus} onChange={setSelectedStatus} />

        <div className="flex flex-wrap gap-2 border-b border-slate-200 px-4 py-3 sm:flex-nowrap sm:px-5">
          <div className="relative w-full sm:flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
            <Input
              type="search"
              aria-label="Search batches"
              placeholder="Batch name"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select
            aria-label="Region"
            value={countryFilter}
            onChange={(e) => setCountryFilter(e.target.value as 'ALL' | RegionCode)}
            className="sm:w-44"
          >
            <option value="ALL">All regions</option>
            {Object.values(REGIONS).map(({ code, name }) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </Select>
        </div>

        {isLoading ? (
          <LoadingRows label="Loading batches" />
        ) : isError ? (
          <ListMessage title="Could not load batches" text="Check your connection, then try again.">
            <Button onClick={onRefresh}>Try again</Button>
          </ListMessage>
        ) : filteredBatches.length === 0 ? (
          hasFilters ? (
            <ListMessage title="No batches match these filters" text="Try another name or region.">
              <Button
                onClick={() => {
                  setSearch('');
                  setCountryFilter('ALL');
                }}
              >
                Clear filters
              </Button>
            </ListMessage>
          ) : (
            <ListMessage {...EMPTY[selectedStatus]} />
          )
        ) : (
          <div className="@container">
            <ul className="divide-y divide-slate-100">
              {filteredBatches.map((b) => (
                <BatchContainerCard
                  key={b.id}
                  batch={b}
                  onInspect={onInspectBatch}
                  onStart={onStartBatch}
                  onClose={onCloseBatch}
                  onDistribute={onDistributeBatch}
                  onRevive={onReviveBatch}
                  isAdmin={isAdmin}
                />
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
