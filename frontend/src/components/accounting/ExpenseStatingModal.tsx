import { useState, useEffect, useRef } from 'react';
import Modal from '../ui/Modal';
import { useCreateExpense } from '../../hooks/useAccounting';
import { accountingService, type JobReconciliationRecord } from '../../services/accountingService';
import { toast } from 'sonner';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Select from '../ui/Select';
import { Field, Totals } from '../invoices/InvoiceFields';
import { formatCents, recordSymbol } from '../invoices/invoiceDisplay';

interface ExpenseStatingModalProps {
  isOpen: boolean;
  onClose: () => void;
  job?: JobReconciliationRecord | null;
  completedJobs?: JobReconciliationRecord[];
}

export default function ExpenseStatingModal({
  isOpen,
  onClose,
  job,
  completedJobs = [],
}: ExpenseStatingModalProps) {
  const createExpenseMutation = useCreateExpense();

  const [selectedJobId, setSelectedJobId] = useState<string>('');
  const [materialCost, setMaterialCost] = useState<string>('');
  const [driverFee, setDriverFee] = useState<string>('');
  const [otherExpense, setOtherExpense] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Field focus refs for keyboard navigation
  const materialInputRef = useRef<HTMLInputElement>(null);
  const driverFeeInputRef = useRef<HTMLInputElement>(null);
  const otherInputRef = useRef<HTMLInputElement>(null);
  const notesInputRef = useRef<HTMLInputElement>(null);

  // Determine active job
  const activeJob = job || completedJobs.find((j) => j.id === selectedJobId) || null;

  const symbol = recordSymbol(activeJob);

  useEffect(() => {
    if (job) {
      setSelectedJobId(job.id);
      setMaterialCost(job.materialCostCents ? (job.materialCostCents / 100).toFixed(2) : '');
      setDriverFee(job.repairerFeeCents ? (job.repairerFeeCents / 100).toFixed(2) : '');
      setOtherExpense(job.otherExpenseCents ? (job.otherExpenseCents / 100).toFixed(2) : '');
      setNotes(job.expenseNotes || '');
    } else if (completedJobs.length > 0 && !selectedJobId) {
      const first = completedJobs[0];
      setSelectedJobId(first.id);
      setMaterialCost(first.materialCostCents ? (first.materialCostCents / 100).toFixed(2) : '');
      setDriverFee(first.repairerFeeCents ? (first.repairerFeeCents / 100).toFixed(2) : '');
      setOtherExpense(first.otherExpenseCents ? (first.otherExpenseCents / 100).toFixed(2) : '');
      setNotes(first.expenseNotes || '');
    }
  }, [job, isOpen, completedJobs]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => materialInputRef.current?.focus(), 150);
    }
  }, [isOpen]);

  // Live computations
  const revenueCents = activeJob?.revenueCents || 0;
  const tcCents = Math.round((parseFloat(materialCost) || 0) * 100);
  const dcCents = Math.round((parseFloat(driverFee) || 0) * 100);
  const otherCents = Math.round((parseFloat(otherExpense) || 0) * 100);
  const totalCostCents = tcCents + dcCents + otherCents;
  const netProfitCents = revenueCents - totalCostCents;
  const marginPercent = revenueCents > 0 ? (netProfitCents / revenueCents) * 100 : 0;

  // Keyboard navigation: Alt+ArrowDown, Alt+ArrowUp, Alt+Enter
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.altKey && e.key === 'ArrowDown') {
      e.preventDefault();
      if (document.activeElement === materialInputRef.current) {
        driverFeeInputRef.current?.focus();
      } else if (document.activeElement === driverFeeInputRef.current) {
        otherInputRef.current?.focus();
      } else if (document.activeElement === otherInputRef.current) {
        notesInputRef.current?.focus();
      }
    } else if (e.altKey && e.key === 'ArrowUp') {
      e.preventDefault();
      if (document.activeElement === notesInputRef.current) {
        otherInputRef.current?.focus();
      } else if (document.activeElement === otherInputRef.current) {
        driverFeeInputRef.current?.focus();
      } else if (document.activeElement === driverFeeInputRef.current) {
        materialInputRef.current?.focus();
      }
    } else if (e.altKey && e.key === 'Enter') {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const targetJobId = activeJob?.id || selectedJobId;

    if (!targetJobId) {
      toast.error('Choose a completed job first');
      return;
    }

    try {
      setIsSubmitting(true);
      await createExpenseMutation.mutateAsync({
        jobId: targetJobId,
        materialCostCents: tcCents,
        repairerFeeCents: dcCents,
        otherExpenseCents: otherCents,
        expenseNotes: notes.trim() || undefined,
      });

      if (receiptFile) {
        await accountingService.uploadMaterialReceipt(targetJobId, receiptFile);
      }

      toast.success(`Costs saved for ${activeJob?.jobNumber || 'the job'}`);
      onClose();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Could not save the costs. Try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const vehicle = activeJob?.vehicle;
  const amounts = [
    {
      label: 'Tires and materials',
      hint: 'What we paid for tires, plugs, patches or repair kits.',
      ref: materialInputRef,
      value: materialCost,
      setValue: setMaterialCost,
    },
    {
      label: 'Driver fee',
      hint: 'Paid to the driver or contractor for this job.',
      ref: driverFeeInputRef,
      value: driverFee,
      setValue: setDriverFee,
    },
    {
      label: 'Other job costs',
      hint: 'Disposal, valve stems, towing or special hardware.',
      ref: otherInputRef,
      value: otherExpense,
      setValue: setOtherExpense,
    },
  ];

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Job costs" maxWidth="max-w-xl">
      <form onSubmit={handleSubmit} onKeyDown={handleKeyDown} className="space-y-5">
        {!job && completedJobs.length > 0 && (
          <Field label="Completed job">
            <Select
              value={selectedJobId}
              onChange={(e) => {
                setSelectedJobId(e.target.value);
                const found = completedJobs.find((j) => j.id === e.target.value);
                if (found) {
                  setMaterialCost(found.materialCostCents ? (found.materialCostCents / 100).toFixed(2) : '');
                  setOtherExpense(found.otherExpenseCents ? (found.otherExpenseCents / 100).toFixed(2) : '');
                  setNotes(found.expenseNotes || '');
                }
              }}
              required
            >
              {completedJobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.jobNumber}, {j.customerName} ({formatCents(j.revenueCents, recordSymbol(j))})
                </option>
              ))}
            </Select>
          </Field>
        )}

        {activeJob && (
          <dl className="grid grid-cols-[5rem_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-[13px] leading-5">
            <dt className="text-slate-500">Job</dt>
            <dd className="font-medium tabular-nums text-slate-900">{activeJob.jobNumber}</dd>
            <dt className="text-slate-500">Customer</dt>
            <dd className="break-words text-slate-900">{activeJob.customerName}</dd>
            {vehicle && (
              <>
                <dt className="text-slate-500">Vehicle</dt>
                <dd className="break-words text-slate-900">
                  {[[vehicle.year, vehicle.make, vehicle.model].filter(Boolean).join(' '), vehicle.tireSize]
                    .filter(Boolean)
                    .join(' · ')}
                </dd>
              </>
            )}
          </dl>
        )}

        <div className="space-y-4 border-t border-slate-200 pt-4">
          {amounts.map(({ label, hint, ref, value, setValue }) => (
            <Field key={label} label={`${label} (${symbol})`} hint={hint}>
              <Input
                ref={ref}
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                className="tabular-nums"
              />
            </Field>
          ))}
          <Field label="Notes (optional)">
            <Input
              ref={notesInputRef}
              type="text"
              placeholder="e.g. Supplier invoice 8841"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </Field>
          {receiptFile ? (
            <div className="flex items-center justify-between gap-3 text-[13px] leading-5">
              <p className="min-w-0 break-words text-slate-900">
                <span className="block text-slate-600">Supplier receipt</span>
                {receiptFile.name}
              </p>
              <Button variant="ghost" onClick={() => setReceiptFile(null)} className="min-h-11 sm:min-h-9">
                Remove
              </Button>
            </div>
          ) : (
            <Field label="Supplier receipt, image or PDF (optional)">
              <input
                type="file"
                accept="image/*,application/pdf"
                onChange={(e) => setReceiptFile(e.target.files?.[0] || null)}
                className="block w-full cursor-pointer text-[13px] text-slate-600 file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-lg file:border file:border-solid file:border-slate-300 file:bg-white file:px-3.5 file:text-[13px] file:font-semibold file:text-slate-700 sm:file:min-h-9"
              />
            </Field>
          )}
        </div>

        <div className="border-t border-slate-200 pt-4">
          <Totals
            symbol={symbol}
            rows={[
              { label: 'Revenue', cents: revenueCents },
              { label: 'Direct costs', cents: -totalCostCents },
            ]}
            totalLabel="Profit"
            totalCents={netProfitCents}
            note={`${marginPercent.toFixed(1)}% margin`}
          />
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-4">
          <p className="mr-auto hidden text-xs text-slate-500 sm:block">Alt+Up and Alt+Down change field, Alt+Enter saves</p>
          <Button onClick={onClose} className="min-h-11 sm:min-h-9">
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting} variant="primary" className="min-h-11 sm:min-h-9">
            {isSubmitting ? 'Saving' : 'Save costs'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
