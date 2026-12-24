import { useState, useMemo } from 'react';
import { Search, Plus, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { useInvoices, useFleetBillingSummary, useGenerateFleetConsolidatedInvoice } from '../hooks/useInvoices';
import { useFleets } from '../hooks/useFleets';
import { useTenant } from '../context/TenantContext';
import type { InvoiceRecord } from '../services/invoiceService';
import InvoicePdfModal from '../components/invoices/InvoicePdfModal';
import CreateInvoiceModal from '../components/invoices/CreateInvoiceModal';
import RecordPaymentModal from '../components/invoices/RecordPaymentModal';
import InvoiceTable from '../components/invoices/InvoiceTable';
import UnbilledJobs, { type UnbilledJob } from '../components/invoices/UnbilledJobs';
import { Field, TaxField, Totals } from '../components/invoices/InvoiceFields';
import { ListMessage, ListSkeleton } from '../components/invoices/ListState';
import { fleetOption, plural, recordSymbol } from '../components/invoices/invoiceDisplay';
import PageHeader from '../components/ui/PageHeader';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import Tabs from '../components/ui/Tabs';
import Dialog from '../components/ui/Dialog';

type InvoicesTabType = 'FLEET' | 'MEMBER' | 'CUSTOMER';
type FleetSubTabType = 'INVOICES' | 'UNBILLED';

const TABS = [
  { id: 'FLEET', label: 'Fleets' },
  { id: 'MEMBER', label: 'Members' },
  { id: 'CUSTOMER', label: 'Customers' },
] as const;

const clientOf = (inv: InvoiceRecord) =>
  inv.fleet?.companyName || inv.customer?.fullName || inv.notes || 'No client recorded';

const balanceOf = (inv: InvoiceRecord) =>
  inv.balanceDueCents > 0 ? inv.balanceDueCents : inv.status === 'PAID' ? 0 : inv.totalCents;

/**
 * Render fleet, member, and customer invoice lists with creation, payment, and
 * print actions, plus fleet job selection for consolidated billing.
 */
export default function Invoices() {
  const { country, region } = useTenant();

  // Tab State: Fleets (default), Members, Customers
  const [activeTab, setActiveTab] = useState<InvoicesTabType>('FLEET');
  const [fleetSubTab, setFleetSubTab] = useState<FleetSubTabType>('INVOICES');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modals
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedInvoiceForPdf, setSelectedInvoiceForPdf] = useState<string | null>(null);
  const [isSendMode, setIsSendMode] = useState<boolean>(false);
  const [paymentModalInvoice, setPaymentModalInvoice] = useState<InvoiceRecord | null>(null);
  const [lumpSumModalFleet, setLumpSumModalFleet] = useState<any | null>(null);
  const [isConsolidateModalOpen, setIsConsolidateModalOpen] = useState(false);
  const [consolidateTaxRate, setConsolidateTaxRate] = useState<number>(
    country === 'CA' ? 13 : country === 'UK' ? 20 : 8.875
  );
  const [consolidateIsTaxExempt, setConsolidateIsTaxExempt] = useState(false);
  const [consolidateNotes, setConsolidateNotes] = useState('');
  const [consolidateDueDate, setConsolidateDueDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().split('T')[0];
  });

  // Fleet Selection
  const [selectedFleetId, setSelectedFleetId] = useState<string>('');
  const [selectedJobIds, setSelectedJobIds] = useState<string[]>([]);
  const [includeActiveJobs, setIncludeActiveJobs] = useState<boolean>(true);

  // Fetch Invoices
  const { data: invoicesResponse, isLoading, isError, isPlaceholderData, refetch, isFetching } = useInvoices({
    countryCode: (country as any) || undefined,
    invoiceType: activeTab,
    status: statusFilter === 'ALL' ? undefined : statusFilter,
    fleetId: activeTab === 'FLEET' && selectedFleetId ? selectedFleetId : undefined,
    search: searchQuery.trim() || undefined,
  });

  // Safe Invoices Array
  const invoices: InvoiceRecord[] = useMemo(() => {
    const raw = invoicesResponse?.data;
    if (Array.isArray(raw)) return raw;
    if (Array.isArray(invoicesResponse)) return invoicesResponse;
    if (raw && typeof raw === 'object' && Array.isArray((raw as any).invoices)) {
      return (raw as any).invoices;
    }
    return [];
  }, [invoicesResponse]);

  // Strict Tab Filtering: Filter invoices by customer type and fleet attribution
  const displayInvoices: InvoiceRecord[] = useMemo(() => {
    return invoices.filter((inv) => {
      if (activeTab === 'FLEET') {
        return (inv.invoiceType as string) === 'FLEET' || Boolean(inv.fleetId) || Boolean(inv.fleet);
      }
      if (activeTab === 'MEMBER') {
        return (inv.invoiceType as string) === 'MEMBER' || inv.customer?.customerType === 'MEMBERSHIP';
      }
      if (activeTab === 'CUSTOMER') {
        return ((inv.invoiceType as string) === 'CUSTOMER' || ((Boolean(inv.customerId) || Boolean(inv.customer)) && !inv.fleetId && !inv.fleet)) && inv.customer?.customerType !== 'MEMBERSHIP';
      }
      return true;
    });
  }, [invoices, activeTab]);

  // Fetch Fleets
  const { data: fleetsData } = useFleets();
  const fleets = fleetsData?.data || [];

  // Fetch Fleet Billing Summary
  const {
    data: fleetBillingSummary,
    isLoading: isSummaryLoading,
    isError: isSummaryError,
    isPlaceholderData: isSummaryStale,
    refetch: refetchFleetSummary,
  } = useFleetBillingSummary(selectedFleetId || null);

  const unbilledJobs = useMemo(() => {
    const list = (includeActiveJobs
      ? (fleetBillingSummary?.unbilledJobs || fleetBillingSummary?.unbilledCompletedJobs || [])
      : (fleetBillingSummary?.unbilledCompletedJobs || [])) as UnbilledJob[];
    return list;
  }, [fleetBillingSummary, includeActiveJobs]);

  const consolidatedMutation = useGenerateFleetConsolidatedInvoice();

  // Toggle job selection in unbilled queue
  /** Toggle a job ID in the selection for consolidated billing. */
  const toggleJobSelection = (jobId: string) => {
    setSelectedJobIds((prev) =>
      prev.includes(jobId) ? prev.filter((id) => id !== jobId) : [...prev, jobId]
    );
  };

  /**
   * Clear selection when its count matches the unbilled list; otherwise select
   * all job IDs in the current unbilled list.
   */
  const handleSelectAllUnbilled = () => {
    if (selectedJobIds.length === unbilledJobs.length) {
      setSelectedJobIds([]);
    } else {
      setSelectedJobIds(unbilledJobs.map((j) => j.id));
    }
  };

  const selectedUnbilledTotalCents = useMemo(() => {
    return unbilledJobs
      .filter((j) => selectedJobIds.includes(j.id))
      .reduce((sum, j) => sum + (j.totalCents || 0), 0);
  }, [unbilledJobs, selectedJobIds]);

  /**
   * Open consolidation options only when a fleet and at least one job are selected;
   * show an error toast for missing selections.
   */
  const handleOpenConsolidateModal = () => {
    if (!selectedFleetId) {
      toast.error('Please select a fleet first');
      return;
    }
    if (selectedJobIds.length === 0) {
      toast.error('Please select at least one job to invoice');
      return;
    }
    setIsConsolidateModalOpen(true);
  };

  /**
   * Submit selected fleet jobs and tax/due-date options; success clears selection,
   * refreshes invoices/billing, and opens the new invoice preview. Missing selections
   * skip submission; request failures are shown as error toasts.
   */
  const handleConfirmConsolidated = () => {
    if (!selectedFleetId || selectedJobIds.length === 0) return;

    consolidatedMutation.mutate(
      {
        fleetId: selectedFleetId,
        jobIds: selectedJobIds,
        includeActiveJobs,
        taxRatePercent: consolidateIsTaxExempt ? 0 : consolidateTaxRate,
        isTaxExempt: consolidateIsTaxExempt,
        dueDate: consolidateDueDate,
        notes: consolidateNotes.trim() || undefined,
      },
      {
        onSuccess: (data) => {
          toast.success(`Invoice ${data.invoiceNumber} created`);
          setSelectedJobIds([]);
          setIsConsolidateModalOpen(false);
          setFleetSubTab('INVOICES');
          refetch();
          refetchFleetSummary();
          setSelectedInvoiceForPdf(data.id);
        },
        onError: (err: any) => {
          toast.error(err?.response?.data?.message || 'Could not create the invoice. Try again.');
        },
      }
    );
  };

  const selectedFleet = fleets.find((f: any) => f.id === selectedFleetId);
  const isUnbilledView = activeTab === 'FLEET' && fleetSubTab === 'UNBILLED';
  const isListPending = isLoading || (isPlaceholderData && displayInvoices.length === 0);
  const serverTotal = (invoicesResponse as { data: unknown; meta?: { total: number } } | undefined)?.meta?.total ?? 0;

  const openInvoice = (id: string, sendMode: boolean) => {
    setSelectedInvoiceForPdf(id);
    setIsSendMode(sendMode);
  };

  const activeJobsToggle = (
    <label className="flex min-h-11 cursor-pointer items-center gap-2 text-[13px] text-slate-600 sm:min-h-9">
      <input
        type="checkbox"
        checked={includeActiveJobs}
        onChange={(e) => {
          setIncludeActiveJobs(e.target.checked);
          setSelectedJobIds([]);
        }}
        className="size-4"
      />
      Include jobs in progress
    </label>
  );

  return (
    <div>
      <PageHeader
        title="Invoices"
        subtitle={`${region.name}, amounts in ${region.currency}`}
        actions={
          <div className="flex items-center gap-2">
            <Button
              onClick={() => refetch()}
              disabled={isFetching}
              title="Refresh the list"
              aria-label="Refresh the list"
              className="w-9 px-0 max-sm:min-h-11 max-sm:w-11"
            >
              <RefreshCw size={16} className={isFetching ? 'animate-spin' : ''} />
            </Button>
            <Button onClick={() => setIsCreateOpen(true)} variant="primary" className="max-sm:min-h-11">
              <Plus size={16} />
              <span>New invoice</span>
            </Button>
          </div>
        }
      />

      <div className="overflow-clip rounded-xl border border-slate-200 bg-white">
        <Tabs
          items={TABS.map((tab) =>
            tab.id === activeTab && !isUnbilledView && !isPlaceholderData && invoicesResponse
              ? { ...tab, count: displayInvoices.length }
              : tab
          )}
          value={activeTab}
          onChange={(tab) => {
            setActiveTab(tab);
            setStatusFilter('ALL');
          }}
        />

        <div className="grid grid-cols-2 gap-2 border-b border-slate-200 px-4 py-3 sm:px-5 lg:flex">
          {activeTab === 'FLEET' && (
            <>
              <Select
                aria-label="Show"
                value={fleetSubTab}
                onChange={(e) => setFleetSubTab(e.target.value as FleetSubTabType)}
                className="lg:w-44"
              >
                <option value="INVOICES">Issued invoices</option>
                <option value="UNBILLED">
                  {selectedFleetId && !isSummaryStale && unbilledJobs.length > 0
                    ? `Unbilled jobs (${unbilledJobs.length})`
                    : 'Unbilled jobs'}
                </option>
              </Select>
              <Select
                aria-label="Fleet"
                value={selectedFleetId}
                onChange={(e) => {
                  setSelectedFleetId(e.target.value);
                  setSelectedJobIds([]);
                }}
                className="lg:w-56"
              >
                <option value="">All fleets</option>
                {fleets.map((f: any) => (
                  <option key={f.id} value={f.id}>
                    {fleetOption(f)}
                  </option>
                ))}
              </Select>
            </>
          )}
          {!isUnbilledView && (
            <>
              <div className="relative col-span-2 lg:flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
                <Input
                  type="search"
                  aria-label="Search invoices"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Invoice number or client"
                  className="pl-9"
                />
              </div>
              <Select
                aria-label="Status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="max-lg:col-span-2 lg:w-48"
              >
                <option value="ALL">All statuses</option>
                <option value="UNPAID_AND_PARTIAL">Unpaid and part paid</option>
                <option value="PENDING">Pending</option>
                <option value="PARTIAL">Part paid</option>
                <option value="OVERDUE">Overdue</option>
                <option value="PAID">Paid</option>
              </Select>
              {activeTab === 'FLEET' && selectedFleet && (
                <Button onClick={() => setLumpSumModalFleet(selectedFleet)} className="col-span-2 min-h-11 sm:min-h-9">
                  Record fleet payment
                </Button>
              )}
            </>
          )}
        </div>

        {isUnbilledView ? (
          !selectedFleetId ? (
            <ListMessage title="Choose a fleet" text="Its jobs without an invoice will be listed here, to put on one invoice." />
          ) : isSummaryLoading || isSummaryStale ? (
            <ListSkeleton label="Loading unbilled jobs" />
          ) : isSummaryError && !fleetBillingSummary ? (
            <ListMessage title="Could not load unbilled jobs" text="Check your connection, then try again.">
              <Button onClick={() => refetchFleetSummary()}>Try again</Button>
            </ListMessage>
          ) : unbilledJobs.length === 0 ? (
            <ListMessage
              title="Nothing to invoice"
              text={
                includeActiveJobs
                  ? `${selectedFleet?.companyName || 'This fleet'} has no jobs without an invoice.`
                  : 'No jobs are listed with this setting.'
              }
            >
              <div className="flex justify-center">{activeJobsToggle}</div>
            </ListMessage>
          ) : (
            <UnbilledJobs
              jobs={unbilledJobs}
              selectedIds={selectedJobIds}
              onToggle={toggleJobSelection}
              onToggleAll={handleSelectAllUnbilled}
            >
              <div className="sm:mr-auto">{activeJobsToggle}</div>
              <Button
                onClick={handleOpenConsolidateModal}
                disabled={selectedJobIds.length === 0 || consolidatedMutation.isPending}
                className="min-h-11 w-full sm:min-h-9 sm:w-auto"
              >
                {selectedJobIds.length === 0 ? 'Create one invoice' : `Create one invoice for ${plural(selectedJobIds.length, 'job')}`}
              </Button>
            </UnbilledJobs>
          )
        ) : isListPending ? (
          <ListSkeleton label="Loading invoices" />
        ) : isError && !invoicesResponse ? (
          <ListMessage title="Could not load invoices" text="Try again, or choose another status.">
            <Button onClick={() => refetch()}>Try again</Button>
          </ListMessage>
        ) : displayInvoices.length === 0 ? (
          <ListMessage title="No invoices found" text="Try another search, status or tab." />
        ) : (
          <>
            <InvoiceTable
              invoices={displayInvoices}
              clientOf={clientOf}
              noteOf={(inv) => (inv.jobs?.length ? plural(inv.jobs.length, 'job') : '')}
              amountLabel="Amount due"
              amountOf={balanceOf}
              onOpen={(inv) => openInvoice(inv.id, false)}
              isStale={isPlaceholderData}
              actionsOf={(inv) => (
                <>
                  <Button size="sm" onClick={() => openInvoice(inv.id, true)} title="Email this invoice">
                    Send
                  </Button>
                  {balanceOf(inv) > 0 && (inv.status as string) !== 'VOID' && (
                    <Button size="sm" onClick={() => setPaymentModalInvoice(inv)}>
                      Record payment
                    </Button>
                  )}
                </>
              )}
            />
            {serverTotal > invoices.length && !isPlaceholderData && (
              <p className="border-t border-slate-200 px-4 py-3 text-xs text-slate-500 sm:px-5">
                Only the newest {invoices.length} of {serverTotal} invoices are loaded. Search or filter to find older ones.
              </p>
            )}
          </>
        )}
      </div>

      {selectedInvoiceForPdf && (
        <InvoicePdfModal
          isOpen={Boolean(selectedInvoiceForPdf)}
          onClose={() => {
            setSelectedInvoiceForPdf(null);
            setIsSendMode(false);
          }}
          invoiceId={selectedInvoiceForPdf}
          initialSendMode={isSendMode}
          onStatusUpdated={() => refetch()}
        />
      )}

      {isCreateOpen && (
        <CreateInvoiceModal
          isOpen={isCreateOpen}
          onClose={() => {
            setIsCreateOpen(false);
            refetch();
          }}
          defaultType={activeTab}
        />
      )}

      {paymentModalInvoice && (
        <RecordPaymentModal
          isOpen={Boolean(paymentModalInvoice)}
          onClose={() => setPaymentModalInvoice(null)}
          invoice={paymentModalInvoice}
          onSuccess={() => refetch()}
        />
      )}

      {lumpSumModalFleet && (
        <RecordPaymentModal
          isOpen={Boolean(lumpSumModalFleet)}
          onClose={() => setLumpSumModalFleet(null)}
          fleet={lumpSumModalFleet}
          onSuccess={() => {
            refetch();
            refetchFleetSummary();
          }}
        />
      )}

      {isConsolidateModalOpen && (
        <Dialog
          title="One invoice for several jobs"
          description={selectedFleet?.companyName}
          onClose={() => setIsConsolidateModalOpen(false)}
          busy={consolidatedMutation.isPending}
          className="max-w-md"
        >
          <div className="space-y-4 px-4 py-4 sm:px-5">
            <TaxField
              rate={consolidateTaxRate}
              onRateChange={setConsolidateTaxRate}
              isExempt={consolidateIsTaxExempt}
              onExemptChange={setConsolidateIsTaxExempt}
            />
            <Field label="Due date">
              <Input type="date" value={consolidateDueDate} onChange={(e) => setConsolidateDueDate(e.target.value)} />
            </Field>
            <Field label="Notes or PO number (optional)">
              <Input
                type="text"
                value={consolidateNotes}
                onChange={(e) => setConsolidateNotes(e.target.value)}
                placeholder="e.g. Weekly billing, week 41"
              />
            </Field>
          </div>
          <div className="border-t border-slate-200 px-4 py-4 sm:px-5">
            <Totals
              symbol={recordSymbol(fleetBillingSummary?.fleet)}
              rows={[]}
              totalLabel={`Total of ${plural(selectedJobIds.length, 'selected job')}`}
              totalCents={selectedUnbilledTotalCents}
              note="As recorded on the jobs. The invoice works out its own tax."
            />
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-200 px-4 py-3 sm:px-5">
            <Button
              onClick={() => setIsConsolidateModalOpen(false)}
              disabled={consolidatedMutation.isPending}
              className="min-h-11 sm:min-h-9"
            >
              Cancel
            </Button>
            <Button
              onClick={handleConfirmConsolidated}
              disabled={consolidatedMutation.isPending}
              variant="primary"
              className="min-h-11 sm:min-h-9"
            >
              {consolidatedMutation.isPending ? 'Creating' : 'Create invoice'}
            </Button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
