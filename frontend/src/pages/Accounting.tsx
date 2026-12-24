import { useState, type ReactNode } from 'react';
import { Plus, RefreshCw, Search } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import PageHeader from '../components/ui/PageHeader';
import Tabs from '../components/ui/Tabs';
import { FigureStrip, RegionFigures } from '../components/accounting/AccountingFigures';
import ReconciliationTable from '../components/accounting/ReconciliationTable';
import ExpenseStatingModal from '../components/accounting/ExpenseStatingModal';
import InvoicePdfModal from '../components/invoices/InvoicePdfModal';
import InvoiceTable from '../components/invoices/InvoiceTable';
import { ListMessage, ListSkeleton } from '../components/invoices/ListState';
import { formatCents, plural } from '../components/invoices/invoiceDisplay';
import { REGIONS } from '../constants/regions';
import { useAccountingSummary, useReconciliationJobs } from '../hooks/useAccounting';
import { useTenant } from '../context/TenantContext';
import { accountingService, type JobReconciliationRecord } from '../services/accountingService';
import { cn } from '../utils/cn';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';

const PERIODS = [
  { key: 'all', label: 'All time' },
  { key: 'yesterday', label: 'Yesterday' },
  { key: '3days', label: 'Last 3 days' },
  { key: '7days', label: 'Last 7 days' },
  { key: 'month', label: 'This month' },
];

export default function Accounting() {
  const { region: tenantRegion } = useTenant();

  // Navigation tab
  const [accountingTab, setAccountingTab] = useState<'reconciliation' | 'invoices'>('reconciliation');

  // Country filter for accountants (All, CA, UK, US)
  const [selectedCountry, setSelectedCountry] = useState<'ALL' | 'CA' | 'UK' | 'US'>('ALL');

  // Filters
  const [timeframe, setTimeframe] = useState<string>('all');
  const [search, setSearch] = useState<string>('');

  // Modal State
  const [isExpenseOpen, setIsExpenseOpen] = useState(false);
  const [selectedJob, setSelectedJob] = useState<JobReconciliationRecord | null>(null);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);

  // Queries
  const {
    data: summaryData,
    isLoading: isSummaryLoading,
    isError: isSummaryError,
    isPlaceholderData: isSummaryStale,
    refetch: refetchSummary,
  } = useAccountingSummary({
    countryCode: selectedCountry,
    timeframe: timeframe === 'all' ? undefined : timeframe,
  });

  const {
    data: invoices = [],
    isLoading: isInvoicesLoading,
    isError: isInvoicesError,
    isPlaceholderData: isInvoicesStale,
    refetch: refetchInvoices,
  } = useQuery({
    queryKey: ['accounting-invoices', selectedCountry],
    queryFn: () => accountingService.getInvoices({ countryCode: selectedCountry === 'ALL' ? undefined : selectedCountry }),
  });

  const {
    data: jobsResponse,
    isLoading: isJobsLoading,
    isError: isJobsError,
    isPlaceholderData: isJobsStale,
    refetch: refetchJobs,
  } = useReconciliationJobs({
    countryCode: selectedCountry,
    timeframe: timeframe === 'all' ? undefined : timeframe,
    search: search.trim() || undefined,
  });

  const records = jobsResponse?.data || [];
  const metrics = summaryData?.metrics;

  const grossRevenue = metrics?.grossRevenueCents ?? 0;
  const directCosts = metrics?.totalDirectCostsCents ?? 0;
  const netProfit = metrics?.netProfitCents ?? 0;
  const averageMargin = metrics?.averageMarginPercent ?? (grossRevenue > 0 ? (netProfit / grossRevenue) * 100 : 0);

  const handleRowSelect = (job: JobReconciliationRecord) => {
    setSelectedJob(job);
    setIsExpenseOpen(true);
  };

  const handleOpenNewExpense = () => {
    setSelectedJob(null);
    setIsExpenseOpen(true);
  };

  const handleRefresh = () => {
    refetchSummary();
    refetchJobs();
  };

  const filteredInvoices = invoices.filter((inv) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      inv.invoiceNumber?.toLowerCase().includes(q) ||
      inv.customer?.fullName?.toLowerCase().includes(q) ||
      inv.fleet?.name?.toLowerCase().includes(q)
    );
  });

  const totalInvoicedCents = invoices.reduce((s, inv) => s + (inv.totalCents || 0), 0);
  const totalPaidCents = invoices.filter(i => i.status === 'PAID').reduce((s, inv) => s + (inv.totalCents || 0), 0);
  const totalOutstandingCents = invoices.filter(i => i.status !== 'PAID').reduce((s, inv) => s + (inv.totalCents || 0), 0);

  const isJobsTab = accountingTab === 'reconciliation';
  const isAllRegions = selectedCountry === 'ALL';
  // Without a region the invoice list falls back to the region chosen in the top bar.
  const invoiceRegion = isAllRegions ? tenantRegion : REGIONS[selectedCountry];
  const region = isJobsTab && !isAllRegions ? REGIONS[selectedCountry] : invoiceRegion;
  const jobCount = jobsResponse?.pagination.total;

  return (
    <div>
      <PageHeader
        title="Accounting"
        subtitle={
          isJobsTab && isAllRegions
            ? 'All regions, each in its own currency'
            : `${region.name}, amounts in ${region.currency}`
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Select
              aria-label="Region"
              value={selectedCountry}
              onChange={(e) => setSelectedCountry(e.target.value as typeof selectedCountry)}
              className="w-40"
            >
              <option value="ALL">All regions</option>
              {Object.values(REGIONS).map(({ code, name }) => (
                <option key={code} value={code}>
                  {name}
                </option>
              ))}
            </Select>
            {isJobsTab && (
              <Select
                aria-label="Period in which the job was created"
                title="Period in which the job was created"
                value={timeframe}
                onChange={(e) => setTimeframe(e.target.value)}
                className="w-36"
              >
                {PERIODS.map(({ key, label }) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </Select>
            )}
            <Button
              onClick={() => {
                handleRefresh();
                refetchInvoices();
              }}
              title="Refresh figures and lists"
              aria-label="Refresh figures and lists"
              className="w-9 px-0 max-sm:min-h-11 max-sm:w-11"
            >
              <RefreshCw
                size={16}
                className={isSummaryLoading || isJobsLoading || isInvoicesLoading ? 'animate-spin' : ''}
              />
            </Button>
            {isJobsTab && (
              <Button onClick={handleOpenNewExpense} variant="primary" className="max-sm:min-h-11">
                <Plus size={16} />
                <span>Add costs</span>
              </Button>
            )}
          </div>
        }
      />

      <div className="space-y-6">
        {!isJobsTab ? (
          <FigureStrip
            isLoading={isInvoicesLoading || isInvoicesStale}
            isError={isInvoicesError}
            figures={[
              {
                label: 'Invoiced',
                value: formatCents(totalInvoicedCents, invoiceRegion.symbol),
                note: `Newest ${plural(invoices.length, 'invoice')} in ${invoiceRegion.name}`,
              },
              {
                label: 'Fully paid',
                value: formatCents(totalPaidCents, invoiceRegion.symbol),
                note: 'Of these, invoices marked paid',
              },
              {
                label: 'Not fully paid',
                value: formatCents(totalOutstandingCents, invoiceRegion.symbol),
                note: 'Full invoice totals, part payments not taken off',
              },
            ]}
          />
        ) : isAllRegions ? (
          <RegionFigures byCurrency={summaryData?.byCurrency} isLoading={isSummaryLoading || isSummaryStale} />
        ) : (
          <FigureStrip
            isLoading={isSummaryLoading || isSummaryStale}
            isError={isSummaryError && !summaryData}
            figures={[
              {
                label: 'Revenue',
                value: formatCents(grossRevenue, region.symbol),
                note: `${plural(metrics?.completedJobs ?? 0, 'completed job')}, tax included`,
              },
              {
                label: 'Direct costs',
                value: formatCents(directCosts, region.symbol),
                note: 'Tires and materials, driver fees, other job costs',
              },
              {
                label: 'Profit',
                value: formatCents(netProfit, region.symbol),
                note: 'Revenue minus direct costs',
                isLoss: netProfit < 0,
              },
              {
                label: 'Margin',
                value: `${averageMargin.toFixed(1)}%`,
                note: 'Profit as a share of revenue. Target: above 50%',
                isLoss: averageMargin < 0,
              },
            ]}
          />
        )}

        <div className="overflow-clip rounded-xl border border-slate-200 bg-white">
          <Tabs
            items={[
              { id: 'reconciliation', label: 'Completed jobs', count: isJobsStale ? undefined : jobCount },
              { id: 'invoices', label: 'Invoices', count: isInvoicesStale || isInvoicesLoading ? undefined : invoices.length },
            ]}
            value={accountingTab}
            onChange={setAccountingTab}
          />

          <div className="border-b border-slate-200 px-4 py-3 sm:px-5">
            <div className="relative lg:max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
              <Input
                type="search"
                aria-label={isJobsTab ? 'Search completed jobs' : 'Search invoices'}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={isJobsTab ? 'Job, customer, fleet or address' : 'Invoice number, customer or fleet'}
                className="pl-9"
              />
            </div>
          </div>

          {isJobsTab ? (
            isJobsError && !jobsResponse ? (
              <ListMessage title="Could not load jobs" text="Check your connection, then try again.">
                <Button onClick={() => refetchJobs()}>Try again</Button>
              </ListMessage>
            ) : (
              <div aria-busy={isJobsStale} className={cn('transition-opacity', isJobsStale && 'opacity-50')}>
                <ReconciliationTable records={records} onSelectJob={handleRowSelect} isLoading={isJobsLoading} />
                {jobCount !== undefined && jobCount > records.length && (
                  <Footnote>
                    Only the latest {records.length} of {jobCount} jobs are listed. Search or choose a period to find others.
                  </Footnote>
                )}
              </div>
            )
          ) : isInvoicesLoading ? (
            <ListSkeleton label="Loading invoices" />
          ) : isInvoicesError ? (
            <ListMessage title="Could not load invoices" text="Check your connection, then try again.">
              <Button onClick={() => refetchInvoices()}>Try again</Button>
            </ListMessage>
          ) : (
            <>
              {filteredInvoices.length === 0 ? (
                <ListMessage
                  title="No invoices found"
                  text={search.trim() ? 'Try another search.' : 'Invoices are created from completed jobs or on the Invoices page.'}
                />
              ) : (
                <InvoiceTable
                  invoices={filteredInvoices}
                  clientOf={(inv) => inv.fleet?.name || inv.customer?.fullName || 'No client recorded'}
                  noteOf={(inv) => (inv.fleet ? 'Fleet' : '')}
                  amountLabel="Invoice total"
                  amountOf={(inv) => inv.totalCents}
                  onOpen={(inv) => setSelectedInvoiceId(inv.id)}
                  isStale={isInvoicesStale}
                />
              )}
              {isAllRegions && (
                <Footnote>
                  Only invoices from {tenantRegion.name} are listed here. Choose a region above to see the others.
                </Footnote>
              )}
            </>
          )}
        </div>
      </div>

      {isExpenseOpen && (
        <ExpenseStatingModal
          isOpen={isExpenseOpen}
          onClose={() => {
            setIsExpenseOpen(false);
            setSelectedJob(null);
          }}
          job={selectedJob}
          completedJobs={records}
        />
      )}

      {selectedInvoiceId && (
        <InvoicePdfModal
          isOpen={!!selectedInvoiceId}
          onClose={() => setSelectedInvoiceId(null)}
          invoiceId={selectedInvoiceId}
          onStatusUpdated={() => {
            refetchInvoices();
            refetchJobs();
            refetchSummary();
          }}
        />
      )}
    </div>
  );
}

function Footnote({ children }: { children: ReactNode }) {
  return <p className="border-t border-slate-200 px-4 py-3 text-xs text-slate-500 sm:px-5">{children}</p>;
}
