import { useState } from 'react';
import { toast } from 'sonner';
import { useRecordPayment, useRecordFleetLumpSumPayment } from '../../hooks/useInvoices';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Dialog from '../ui/Dialog';
import { Field } from './InvoiceFields';
import { formatCents, recordSymbol } from './invoiceDisplay';

const PAYMENT_METHODS = [
  { id: 'E_TRANSFER', label: 'E-transfer' },
  { id: 'POS', label: 'Card machine (POS)' },
  { id: 'CASH', label: 'Cash' },
  { id: 'MOTO', label: 'Card over the phone (MOTO)' },
  { id: 'STRIPE', label: 'Stripe online' },
] as const;

type PaymentMethod = (typeof PAYMENT_METHODS)[number]['id'];

interface RecordPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice?: any;
  fleet?: any;
  onSuccess?: () => void;
}

/**
 * Render payment entry when open; a fleet without an invoice selects lump-sum
 * allocation, otherwise the supplied invoice receives the payment.
 */
export default function RecordPaymentModal({
  isOpen,
  onClose,
  invoice,
  fleet,
  onSuccess,
}: RecordPaymentModalProps) {
  const isLumpSum = !!fleet && !invoice;
  const currencySymbol = recordSymbol(invoice ?? fleet);

  const maxAmountCents = invoice
    ? (invoice.balanceDueCents > 0 ? invoice.balanceDueCents : invoice.totalCents)
    : 0;

  const [amountInput, setAmountInput] = useState<string>(
    invoice ? (maxAmountCents / 100).toFixed(2) : ''
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('E_TRANSFER');
  const [referenceId, setReferenceId] = useState('');
  const [notes, setNotes] = useState('');

  const recordPaymentMutation = useRecordPayment();
  const recordLumpSumMutation = useRecordFleetLumpSumPayment();

  if (!isOpen) return null;

  /**
   * Require a positive amount in major currency units and submit it as cents to
   * the invoice or fleet payment mutation. Notify and close on success;
   * validation and request failures are shown as error toasts.
   */
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amountNumber = parseFloat(amountInput);
    if (!amountNumber || amountNumber <= 0) {
      toast.error('Please enter a valid payment amount');
      return;
    }

    const amountCents = Math.round(amountNumber * 100);

    if (isLumpSum) {
      recordLumpSumMutation.mutate(
        {
          fleetId: fleet.id,
          amountCents,
          paymentMethod,
          referenceId: referenceId.trim() || undefined,
          notes: notes.trim() || undefined,
        },
        {
          onSuccess: (data) => {
            toast.success(data.message || 'Lump-sum payment recorded successfully!');
            onSuccess?.();
            onClose();
          },
          onError: (err: any) => {
            toast.error(err?.response?.data?.message || 'Failed to record lump sum payment');
          },
        }
      );
    } else {
      recordPaymentMutation.mutate(
        {
          invoiceId: invoice.id,
          payload: {
            amountCents,
            paymentMethod,
            referenceId: referenceId.trim() || undefined,
            notes: notes.trim() || undefined,
          },
        },
        {
          onSuccess: () => {
            toast.success(`Payment of ${currencySymbol}${amountNumber.toFixed(2)} recorded on ${invoice.invoiceNumber}`);
            onSuccess?.();
            onClose();
          },
          onError: (err: any) => {
            toast.error(err?.response?.data?.message || 'Failed to record payment');
          },
        }
      );
    }
  };

  const isPending = recordPaymentMutation.isPending || recordLumpSumMutation.isPending;

  return (
    <Dialog
      title={isLumpSum ? 'Record fleet payment' : 'Record payment'}
      description={isLumpSum ? fleet.companyName : invoice?.invoiceNumber}
      onClose={onClose}
      busy={isPending}
      className="max-w-md"
    >
      <form onSubmit={handleSubmit}>
        {invoice && (
          <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-4 py-3 sm:px-5">
            <dl>
              <dt className="text-[13px] text-slate-600">Amount due</dt>
              <dd className="text-lg font-semibold tabular-nums text-slate-900">
                {formatCents(maxAmountCents, currencySymbol)}
              </dd>
            </dl>
            <Button onClick={() => setAmountInput((maxAmountCents / 100).toFixed(2))} className="min-h-11 sm:min-h-9">
              Use full amount
            </Button>
          </div>
        )}
        {isLumpSum && (
          <p className="border-b border-slate-200 px-4 py-3 text-[13px] leading-5 text-slate-600 sm:px-5">
            The payment goes to this fleet's unpaid invoices, earliest due date first. Any amount above what the fleet owes
            is not recorded.
          </p>
        )}

        <div className="space-y-4 px-4 py-4 sm:px-5">
          <Field label={`Amount received (${currencySymbol})`}>
            <Input
              type="number"
              step="0.01"
              min="0.01"
              required
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              placeholder="0.00"
              className="tabular-nums"
            />
          </Field>
          <Field label="Payment method">
            <Select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}>
              {PAYMENT_METHODS.map(({ id, label }) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Reference or check number (optional)">
            <Input
              type="text"
              value={referenceId}
              onChange={(e) => setReferenceId(e.target.value)}
              placeholder="e.g. Interac ref 10924"
            />
          </Field>
          <Field label="Internal note (optional)">
            <Input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-200 px-4 py-3 sm:px-5">
          <Button onClick={onClose} disabled={isPending} className="min-h-11 sm:min-h-9">
            Cancel
          </Button>
          <Button type="submit" disabled={isPending} variant="primary" className="min-h-11 sm:min-h-9">
            {isPending ? 'Recording' : 'Record payment'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
