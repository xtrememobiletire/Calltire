import { useState, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { REGIONS, type RegionCode } from '../../../constants/regions';
import { formatCurrency, centsToDollars } from '../../../utils/currency';
import { useAuth } from '../../../context/AuthContext';
import { useUpdateJobStatus } from '../../../hooks/useJobs';
import InvoicePdfModal from '../../invoices/InvoicePdfModal';
import GenerateInvoicePopover from '../../invoices/GenerateInvoicePopover';
import AssignDriverModal from '../../jobs/AssignDriverModal';
import EditJobServicesModal from '../../jobs/EditJobServicesModal';
import { isClosed, jobCustomer, jobDriver } from '../../jobs/jobDisplay';
import { accountingService } from '../../../services/accountingService';
import { jobService } from '../../../services/jobService';
import { toast } from 'sonner';
import Button from '../../ui/Button';
import Input from '../../ui/Input';
import {
  AddressFact,
  Amount,
  ArrivalFact,
  DriverSection,
  Fact,
  Facts,
  InvoiceSection,
  JobDetailDialog,
  NotesSection,
  PaymentSection,
  PhoneLink,
  Section,
  ServicesSection,
  VehicleFacts,
} from './JobDetailParts';

interface JobDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  job: any;
}

export default function JobDetailModal({ isOpen, onClose, job }: JobDetailModalProps) {
  const { user } = useAuth();
  const isAdminOrAccountant = user?.role === 'ADMIN' || user?.role === 'GENERAL_MANAGER' || user?.role === 'ACCOUNTANT';
  const isManagement = user?.role === 'ADMIN' || user?.role === 'GENERAL_MANAGER' || user?.role === 'DISPATCHER';
  const canManageInvoices = isAdminOrAccountant || user?.role === 'DISPATCHER';
  const updateStatusMutation = useUpdateJobStatus();
  const queryClient = useQueryClient();

  const [updating, setUpdating] = useState(false);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string>('');
  const [showGeneratePopover, setShowGeneratePopover] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showEditServicesModal, setShowEditServicesModal] = useState(false);

  const [status, setStatus] = useState<string>(job?.status || 'PENDING');
  const [isEditingUpfront, setIsEditingUpfront] = useState(false);
  const [upfrontDollars, setUpfrontDollars] = useState<string>(
    job?.upfrontAmountCents ? (job.upfrontAmountCents / 100).toFixed(2) : '0.00'
  );
  const [upfrontReceiptFile, setUpfrontReceiptFile] = useState<File | null>(null);
  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [notesInput, setNotesInput] = useState<string>(job?.problemNotes || job?.notes || '');

  // Keep modal state in sync with incoming reactive job updates
  useEffect(() => {
    if (job) {
      if (!isEditingUpfront) {
        setUpfrontDollars(job.upfrontAmountCents ? (job.upfrontAmountCents / 100).toFixed(2) : '0.00');
      }
      setStatus(job.status || 'PENDING');
      if (!isEditingNotes) {
        setNotesInput(job.problemNotes || job.notes || '');
      }
    }
  }, [job, isEditingUpfront, isEditingNotes]);

  const [materialCost, setMaterialCost] = useState<string>(
    job?.materialCostCents ? (job.materialCostCents / 100).toFixed(2) : ''
  );
  const [repairerFee, setRepairerFee] = useState<string>(
    job?.repairerFeeCents ? (job.repairerFeeCents / 100).toFixed(2) : ''
  );
  const [otherExpense, setOtherExpense] = useState<string>(
    job?.otherExpenseCents ? (job.otherExpenseCents / 100).toFixed(2) : ''
  );
  const [expenseNotes, setExpenseNotes] = useState<string>(job?.expenseNotes || '');
  const [showExpenseForm, setShowExpenseForm] = useState(false);

  const matCents = Math.round((parseFloat(materialCost) || 0) * 100);
  const repCents = Math.round((parseFloat(repairerFee) || 0) * 100);
  const othCents = Math.round((parseFloat(otherExpense) || 0) * 100);
  const totalJobExpenseCents = matCents + repCents + othCents;
  const netProfitCents = (job?.totalAmount || job?.totalCents || 0) - totalJobExpenseCents;

  if (!isOpen || !job) return null;

  const region = REGIONS[job.countryCode as RegionCode] ?? REGIONS.CA;
  const currencySymbol = region.symbol;
  const money = (cents: number) => formatCurrency(centsToDollars(cents), currencySymbol);
  const itPlatformFeeCents = region.code === 'CA' ? 150 : 100;

  const totalCents = job.totalCents || job.totalAmount || 0;
  const currentUpfrontCents = Math.round((parseFloat(upfrontDollars) || 0) * 100);
  const balanceDueCents = Math.max(0, totalCents - currentUpfrontCents);

  const subtotalCents =
    job.subtotalCents ||
    job.serviceItems?.reduce((sum: number, it: any) => sum + (it.unitPriceCents || 0) * (it.quantity || 1), 0) ||
    totalCents;

  let discountCents = 0;
  let discountLabel = '';
  if (job.fleet?.discountPercent && job.fleet.discountPercent > 0) {
    discountCents = Math.round(subtotalCents * (job.fleet.discountPercent / 100));
    discountLabel = `Contract discount (${job.fleet.discountPercent}%)`;
  } else if (job.source === 'MEMBER_PORTAL' || job.customer?.customerType === 'MEMBERSHIP') {
    discountCents = Math.round(subtotalCents * 0.10);
    discountLabel = 'Member discount (10%)';
  } else if (subtotalCents > 0 && job.taxAmountCents !== undefined && (subtotalCents + (job.taxAmountCents || 0)) > totalCents) {
    discountCents = (subtotalCents + (job.taxAmountCents || 0)) - totalCents;
    discountLabel = 'Contract discount';
  }

  const handleStatusChange = async (newStatus: string) => {
    try {
      setUpdating(true);
      await updateStatusMutation.mutateAsync({ id: job.id, status: newStatus });
      toast.success('Status updated');
      setStatus(newStatus);
    } catch {
      toast.error('Could not change the status. Try again.');
    } finally {
      setUpdating(false);
    }
  };

  const handleSaveUpfront = async () => {
    try {
      setUpdating(true);
      const cents = Math.round((parseFloat(upfrontDollars) || 0) * 100);

      if (upfrontReceiptFile) {
        const formData = new FormData();
        formData.append('upfrontAmountCents', String(cents));
        formData.append('receipt', upfrontReceiptFile);
        await jobService.updateJobStatus(job.id, formData);
      } else {
        await jobService.updateJobStatus(job.id, {
          upfrontAmountCents: cents,
        });
      }

      // Synchronously patch cache for instant UI feedback
      queryClient.setQueriesData({ queryKey: ['jobs'] }, (old: any) => {
        if (!old) return old;
        if (Array.isArray(old)) return old.map((j: any) => j.id === job.id ? { ...j, upfrontAmountCents: cents } : j);
        if (old.data && Array.isArray(old.data)) {
          return {
            ...old,
            data: old.data.map((j: any) => j.id === job.id ? { ...j, upfrontAmountCents: cents } : j),
          };
        }
        return old;
      });

      await queryClient.invalidateQueries({ queryKey: ['jobs'] });
      await queryClient.invalidateQueries({ queryKey: ['job', job.id] });
      setIsEditingUpfront(false);
      setUpfrontReceiptFile(null);
      toast.success('Deposit saved');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'Could not save the deposit. Try again.');
    } finally {
      setUpdating(false);
    }
  };

  const handleSaveServices = async (newServices: any[]) => {
    try {
      setUpdating(true);
      await jobService.updateJobStatus(job.id, {
        serviceItems: newServices.map((s) => ({
          serviceName: s.serviceName,
          category: s.category || 'TIRE_SERVICE',
          unitPriceCents: s.unitPriceCents,
          quantity: s.quantity,
        })),
      });

      await queryClient.invalidateQueries({ queryKey: ['jobs'] });
      await queryClient.invalidateQueries({ queryKey: ['job', job.id] });
      setShowEditServicesModal(false);
      toast.success('Services saved');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'Could not save the services. Try again.');
    } finally {
      setUpdating(false);
    }
  };

  const handleSaveNotes = async () => {
    try {
      setUpdating(true);
      await jobService.updateJobStatus(job.id, {
        problemNotes: notesInput,
      });
      await queryClient.invalidateQueries({ queryKey: ['jobs'] });
      await queryClient.invalidateQueries({ queryKey: ['job', job.id] });
      setIsEditingNotes(false);
      toast.success('Notes saved');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'Could not save the notes. Try again.');
    } finally {
      setUpdating(false);
    }
  };

  const handleSaveExpenses = async () => {
    try {
      await accountingService.stateJobExpenses({
        jobId: job.id,
        materialCostCents: matCents,
        repairerFeeCents: repCents,
        otherExpenseCents: othCents,
        expenseNotes,
      });
      setShowExpenseForm(false);
      toast.success('Costs saved');
    } catch {
      toast.error('Could not save the costs. Try again.');
    }
  };

  const handleToggleDeposit = () => {
    if (!isEditingUpfront && (job.upfrontAmountCents || 0) > 0) {
      const confirmed = window.confirm(
        `A deposit of ${formatCurrency(job.upfrontAmountCents / 100, currencySymbol)} is already recorded. Change it?`
      );
      if (!confirmed) return;
    }
    setIsEditingUpfront(!isEditingUpfront);
  };

  // The status shown here changes before the refreshed job arrives.
  const current = { ...job, status };
  const driver = jobDriver(current);
  const driverPhone = driver?.isExternal ? job.externalDriverPhone : (job.driver?.phone || job.assignedDriver?.phone);
  const needsDriver = isManagement && !driver && !isClosed(current);
  const invoiceId = job.invoice?.id || job.invoiceId || selectedInvoiceId;
  const customer = jobCustomer(current);

  return (
    <>
      <JobDetailDialog
        kind="Job"
        job={current}
        isUpdating={updating}
        onStatusChange={handleStatusChange}
        onClose={onClose}
      >
        <Facts>
          <ArrivalFact job={current} />
          <Fact label="Customer">
            <p className="text-sm font-semibold text-slate-900">{customer.name}</p>
            {customer.note && <p className="text-xs text-slate-500">{customer.note}</p>}
            {customer.phone ? <PhoneLink phone={customer.phone} /> : <p>No phone recorded</p>}
          </Fact>
          <AddressFact job={current} />
          <VehicleFacts job={current} />
        </Facts>

        <ServicesSection
          job={current}
          money={money}
          onEdit={isManagement ? () => setShowEditServicesModal(true) : undefined}
        />

        <DriverSection
          job={current}
          phone={driverPhone}
          isMainAction={needsDriver}
          onAssign={isManagement ? () => setShowAssignModal(true) : undefined}
        />

        <PaymentSection
          currencySymbol={currencySymbol}
          breakdown={
            discountCents > 0
              ? [
                  { label: 'Services', value: money(subtotalCents) },
                  { label: discountLabel, value: `-${money(discountCents)}` },
                  ...(job.taxAmountCents !== undefined
                    ? [{ label: job.taxRateBps ? `Tax (${job.taxRateBps / 100}%)` : 'Tax', value: money(job.taxAmountCents || 0) }]
                    : []),
                ]
              : undefined
          }
          total={money(totalCents)}
          balanceLabel="Balance due on scene"
          deposit={formatCurrency(parseFloat(upfrontDollars) || 0, currencySymbol)}
          balance={money(balanceDueCents)}
          receiptUrl={job.upfrontReceiptUrl || job.receiptUrl}
          canEdit={isManagement}
          isEditing={isEditingUpfront}
          onToggleEdit={handleToggleDeposit}
          amount={upfrontDollars}
          onAmountChange={setUpfrontDollars}
          receipt={upfrontReceiptFile}
          onReceiptChange={setUpfrontReceiptFile}
          isSaving={updating}
          onSave={handleSaveUpfront}
        />

        <InvoiceSection
          job={current}
          hasInvoice={Boolean(invoiceId)}
          canManage={canManageInvoices}
          isMainAction={!needsDriver}
          onView={() => setSelectedInvoiceId(invoiceId)}
          onGenerate={() => setShowGeneratePopover(true)}
        />

        {isAdminOrAccountant && (
          <Section
            title="Costs"
            action={
              <Button size="sm" aria-expanded={showExpenseForm} onClick={() => setShowExpenseForm(!showExpenseForm)}>
                {showExpenseForm ? 'Close' : 'Edit costs'}
              </Button>
            }
          >
            <dl className="space-y-1.5">
              <Amount label="Total costs" value={money(totalJobExpenseCents)} />
              <Amount label="Profit after costs" value={money(netProfitCents)} isLoss={netProfitCents < 0} strong />
              <Amount label="Platform fee" value={money(itPlatformFeeCents)} />
            </dl>

            {showExpenseForm && (
              <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-3">
                <CostField label={`Tires and parts (${currencySymbol})`} value={materialCost} onChange={setMaterialCost} />
                <CostField label={`Driver labor (${currencySymbol})`} value={repairerFee} onChange={setRepairerFee} />
                <CostField label={`Other costs (${currencySymbol})`} value={otherExpense} onChange={setOtherExpense} />
                <label className="block sm:col-span-3">
                  <span className="mb-1 block font-medium text-slate-900">Cost notes</span>
                  <Input
                    type="text"
                    value={expenseNotes}
                    onChange={(e) => setExpenseNotes(e.target.value)}
                    placeholder="Supplier or receipt number"
                  />
                </label>
                <div className="flex justify-end sm:col-span-3">
                  <Button onClick={handleSaveExpenses}>Save costs</Button>
                </div>
              </div>
            )}
          </Section>
        )}

        <NotesSection
          notes={notesInput}
          onChange={setNotesInput}
          canEdit={isManagement}
          isEditing={isEditingNotes}
          onToggleEdit={() => setIsEditingNotes(!isEditingNotes)}
          isSaving={updating}
          onSave={handleSaveNotes}
        />
      </JobDetailDialog>

      {showEditServicesModal && (
        <EditJobServicesModal
          isOpen={showEditServicesModal}
          onClose={() => setShowEditServicesModal(false)}
          currencySymbol={currencySymbol}
          initialServices={
            (job.serviceItems && job.serviceItems.length > 0)
              ? job.serviceItems.map((si: any) => ({
                  serviceId: si.id || si.serviceName,
                  serviceName: si.serviceName,
                  category: si.category || 'TIRE_SERVICE',
                  unitPriceCents: si.unitPriceCents || 0,
                  quantity: si.quantity || 1,
                }))
              : [
                  {
                    serviceId: 'TIRE_REPAIR',
                    serviceName: 'Tire Repair (Plug)',
                    category: 'TIRE_SERVICE',
                    unitPriceCents: 12000,
                    quantity: 1,
                  },
                ]
          }
          onSave={handleSaveServices}
          isSaving={updating}
        />
      )}

      {showAssignModal && (
        <AssignDriverModal
          isOpen={showAssignModal}
          onClose={() => setShowAssignModal(false)}
          job={job}
        />
      )}

      {selectedInvoiceId && (
        <InvoicePdfModal
          isOpen={!!selectedInvoiceId}
          onClose={() => setSelectedInvoiceId('')}
          invoiceId={selectedInvoiceId}
        />
      )}

      {showGeneratePopover && (
        <GenerateInvoicePopover
          isOpen={showGeneratePopover}
          onClose={() => setShowGeneratePopover(false)}
          job={job}
          onSuccess={(inv) => {
            setSelectedInvoiceId(inv.id);
          }}
        />
      )}
    </>
  );
}

function CostField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block">
      <span className="mb-1 block font-medium text-slate-900">{label}</span>
      <Input
        type="number"
        inputMode="decimal"
        step="0.01"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="0.00"
        className="tabular-nums"
      />
    </label>
  );
}
