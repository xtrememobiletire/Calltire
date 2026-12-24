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
import { isClosed, jobDriver } from '../../jobs/jobDisplay';
import { jobService } from '../../../services/jobService';
import { toast } from 'sonner';
import {
  AddressFact,
  ArrivalFact,
  DriverSection,
  Fact,
  Facts,
  InvoiceSection,
  JobDetailDialog,
  NotesSection,
  PaymentSection,
  PhoneLink,
  ServicesSection,
  VehicleFacts,
} from './JobDetailParts';

const PAYMENT_TERMS: Record<string, string> = {
  DUE_ON_RECEIPT: 'Pays on receipt',
  NET_7: 'Pays within 7 days',
  NET_15: 'Pays within 15 days',
  NET_30: 'Pays within 30 days',
  NET_60: 'Pays within 60 days',
};

interface FleetJobDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  job: any;
}

export default function FleetJobDetailModal({ isOpen, onClose, job }: FleetJobDetailModalProps) {
  const { user } = useAuth();
  const isAdminOrAccountant = user?.role === 'ADMIN' || user?.role === 'GENERAL_MANAGER' || user?.role === 'ACCOUNTANT';
  const isManagement = user?.role === 'ADMIN' || user?.role === 'GENERAL_MANAGER' || user?.role === 'DISPATCHER';
  const canManageInvoices = isAdminOrAccountant || user?.role === 'DISPATCHER';
  const updateStatusMutation = useUpdateJobStatus();
  const queryClient = useQueryClient();

  const [updating, setUpdating] = useState(false);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(job?.invoice?.id || null);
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

  if (!isOpen || !job) return null;

  const region = REGIONS[job.countryCode as RegionCode] ?? REGIONS.CA;
  const currencySymbol = region.symbol;
  const money = (cents: number) => formatCurrency(centsToDollars(cents), currencySymbol);

  const totalCents = job.totalCents || job.totalAmount || 0;
  const currentUpfrontCents = Math.round((parseFloat(upfrontDollars) || 0) * 100);
  const balanceDueCents = Math.max(0, totalCents - currentUpfrontCents);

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

      // Synchronously patch cache for immediate UI feedback
      queryClient.setQueriesData({ queryKey: ['fleet-jobs'] }, (old: any) => {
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

      await queryClient.invalidateQueries({ queryKey: ['fleet-jobs'] });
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

      await queryClient.invalidateQueries({ queryKey: ['fleet-jobs'] });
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
      await queryClient.invalidateQueries({ queryKey: ['fleet-jobs'] });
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
  const isTrial = Boolean(job.isTestService);
  const fleetName =
    job.fleet?.companyName || job.fleet?.name || job.lead?.companyName || job.recipientName || 'No fleet recorded';
  const fleetPhone = job.fleet?.phone || job.lead?.phone;
  const fleetNote = [job.fleet?.fleetCode, isTrial && 'Trial service for a prospect', PAYMENT_TERMS[job.fleet?.paymentTerms]]
    .filter(Boolean)
    .join(' · ');

  return (
    <>
      <JobDetailDialog
        kind="Fleet job"
        job={current}
        isUpdating={updating}
        onStatusChange={handleStatusChange}
        onClose={onClose}
      >
        <Facts>
          <ArrivalFact job={current} />
          <Fact label="Fleet">
            <p className="text-sm font-semibold text-slate-900">{fleetName}</p>
            {fleetNote && <p className="text-xs text-slate-500">{fleetNote}</p>}
            {fleetPhone && <PhoneLink phone={fleetPhone} />}
          </Fact>
          <Fact label="On scene">
            {job.recipientName || job.recipientPhone ? (
              <>
                <p className="font-medium text-slate-900">{job.recipientName || 'Driver'}</p>
                {job.recipientPhone && <PhoneLink phone={job.recipientPhone} />}
              </>
            ) : (
              'No contact recorded'
            )}
          </Fact>
          <AddressFact job={current} />
          <VehicleFacts job={current} />
        </Facts>

        <ServicesSection
          job={current}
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
          total={isTrial && totalCents === 0 ? 'Free trial' : money(totalCents)}
          balanceLabel="Balance due on account"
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
                    serviceId: 'TIRE_SWAP_OFF_RIM',
                    serviceName: 'Tire Swap (OFF RIM)',
                    category: 'TIRE_SERVICE',
                    unitPriceCents: 16000,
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
          onClose={() => setSelectedInvoiceId(null)}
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
