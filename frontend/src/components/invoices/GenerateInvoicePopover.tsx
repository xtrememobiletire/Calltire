import { useState, useMemo } from 'react';
import { toast } from 'sonner';
import { Plus } from 'lucide-react';
import { useGenerateJobInvoice } from '../../hooks/useInvoices';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Dialog from '../ui/Dialog';
import { Field, LineItemRow, TaxField, Totals } from './InvoiceFields';
import { formatCents, recordSymbol } from './invoiceDisplay';

type PaymentTerms = 'DUE_ON_RECEIPT' | 'NET_7' | 'NET_14' | 'NET_30';

const SECTION = 'px-4 py-4 sm:px-5';

interface GenerateInvoicePopoverProps {
  job: any;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (invoice: any) => void;
}

interface EditableLineItem {
  id: string;
  itemDetails: string;
  unitPriceDollars: number;
  quantity: number;
}

/**
 * Render job invoice options with editable items, tax, deposit credit, and totals
 * when open; fleet terms initially use NET_7 and other jobs use receipt terms.
 */
export default function GenerateInvoicePopover({
  job,
  isOpen,
  onClose,
  onSuccess,
}: GenerateInvoicePopoverProps) {
  const isFleet = Boolean(job.fleetId || job.fleet);
  const isReSync = Boolean(job.invoiceId || job.invoice);
  const defaultTaxRate = job.countryCode === 'CA' ? 13 : job.countryCode === 'UK' ? 20 : 8.875;
  const upfrontCents = job.upfrontAmountCents || 0;
  const currencySymbol = recordSymbol(job);

  // Initialize line items from job service items
  const initialItems: EditableLineItem[] = useMemo(() => {
    if (job.serviceItems && Array.isArray(job.serviceItems) && job.serviceItems.length > 0) {
      return job.serviceItems.map((si: any, idx: number) => ({
        id: `item-${idx}-${si.id || idx}`,
        itemDetails: si.serviceName || 'Service Item',
        unitPriceDollars: (si.unitPriceCents || si.priceCents || 0) / 100,
        quantity: si.quantity || 1,
      }));
    }
    const totalDollars = (job.subtotalCents || job.totalCents || job.totalAmount || 12000) / 100;
    return [
      {
        id: `item-0-${job.id || 'service'}`,
        itemDetails: `Roadside Assistance: ${job.serviceAddress || 'On-Site Service'}`,
        unitPriceDollars: totalDollars,
        quantity: 1,
      },
    ];
  }, [job]);

  const [items, setItems] = useState<EditableLineItem[]>(initialItems);
  const [isTaxExempt, setIsTaxExempt] = useState(false);
  const [taxRatePercent, setTaxRatePercent] = useState<number>(defaultTaxRate);
  const [discountDollars, setDiscountDollars] = useState<number>(0);
  const [creditDeposit, setCreditDeposit] = useState(upfrontCents > 0);
  const [paymentTerms, setPaymentTerms] = useState<PaymentTerms>(
    isFleet ? 'NET_7' : 'DUE_ON_RECEIPT'
  );
  const [notes, setNotes] = useState('');

  const generateMutation = useGenerateJobInvoice();

  if (!isOpen) return null;

  // Real-time calculations
  const subtotalCents = Math.round(
    items.reduce((sum, it) => sum + Math.round((it.unitPriceDollars || 0) * 100) * (it.quantity || 1), 0)
  );
  const discountCents = Math.min(subtotalCents, Math.round((discountDollars || 0) * 100));
  const taxableBaseCents = Math.max(0, subtotalCents - discountCents);
  const calculatedTaxCents = isTaxExempt ? 0 : Math.round((taxableBaseCents * (taxRatePercent || 0)) / 100);
  const creditedCents = creditDeposit ? upfrontCents : 0;
  const netDueCents = Math.max(0, taxableBaseCents + calculatedTaxCents - creditedCents);

  /** Append a blank invoice item with zero price and quantity one. */
  const handleAddItem = () => {
    setItems((prev) => [
      ...prev,
      {
        id: `item-${Date.now()}-${Math.random()}`,
        itemDetails: '',
        unitPriceDollars: 0,
        quantity: 1,
      },
    ]);
  };

  /** Remove an item by its editor ID; show an error instead of removing the final item. */
  const handleRemoveItem = (id: string) => {
    if (items.length <= 1) {
      toast.error('Invoice must have at least one line item');
      return;
    }
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  /** Update a matching editor item field; unitPriceDollars is in major currency units. */
  const handleUpdateItem = (id: string, field: keyof EditableLineItem, val: any) => {
    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== id) return it;
        return { ...it, [field]: val };
      })
    );
  };

  /**
   * Validate descriptions and nonnegative prices, then request an invoice with
   * prices in cents and receipt terms for nonfleet jobs. Notify onSuccess and
   * close after success; request failures are shown as error toasts.
   */
  const handleGenerate = () => {
    // Validate line items
    for (const it of items) {
      if (!it.itemDetails.trim()) {
        toast.error('Please provide a description for all line items');
        return;
      }
      if (it.unitPriceDollars < 0) {
        toast.error('Item unit price cannot be negative');
        return;
      }
    }

    generateMutation.mutate(
      {
        jobId: job.id,
        options: {
          updateExisting: isReSync,
          taxRatePercent: isTaxExempt ? 0 : taxRatePercent,
          isTaxExempt,
          creditDeposit,
          paymentTerms: isFleet ? paymentTerms : 'DUE_ON_RECEIPT',
          discountCents,
          notes: notes.trim() || undefined,
          lineItems: items.map((it) => ({
            itemDetails: it.itemDetails.trim(),
            unitPriceCents: Math.round((it.unitPriceDollars || 0) * 100),
            quantity: Math.max(1, Number(it.quantity) || 1),
          })),
        },
      },
      {
        onSuccess: (data) => {
          toast.success(isReSync ? `Invoice ${data.invoiceNumber} re-synced successfully!` : `Invoice ${data.invoiceNumber} ready!`);
          onSuccess?.(data);
          onClose();
        },
        onError: (err: any) => {
          toast.error(err?.response?.data?.message || 'Failed to generate invoice');
        },
      }
    );
  };

  return (
    <Dialog
      title={
        isReSync
          ? `Update invoice ${job.invoice?.invoiceNumber ?? ''}`.trim()
          : isFleet
          ? 'Create fleet invoice'
          : 'Create customer invoice'
      }
      description={job.jobCode}
      onClose={onClose}
      busy={generateMutation.isPending}
      className="flex max-h-[calc(100dvh-1.5rem)] max-w-xl flex-col overflow-hidden"
    >
      <div className="flex-1 divide-y divide-slate-200 overflow-y-auto">
        <dl className={`${SECTION} grid grid-cols-[6rem_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-[13px] leading-5`}>
          <dt className="text-slate-500">Bill to</dt>
          <dd className="break-words font-medium text-slate-900">
            {job.fleet?.companyName || job.customer?.fullName || 'Direct customer'}
          </dd>
          <dt className="text-slate-500">Account</dt>
          <dd className="text-slate-900">{isFleet ? 'Fleet' : 'Customer'}</dd>
          {!isFleet && (
            <>
              <dt className="text-slate-500">Payment</dt>
              <dd className="text-slate-900">Due on receipt</dd>
            </>
          )}
        </dl>

        <section className={SECTION}>
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[15px] font-semibold leading-6 text-slate-900">Items</h3>
            <Button size="sm" onClick={handleAddItem} className="max-sm:min-h-11">
              <Plus size={14} />
              Add item
            </Button>
          </div>
          <div className="divide-y divide-slate-100">
            {items.map((item, index) => (
              <LineItemRow
                key={item.id}
                position={index + 1}
                symbol={currencySymbol}
                details={item.itemDetails}
                price={item.unitPriceDollars}
                quantity={item.quantity}
                onDetailsChange={(value) => handleUpdateItem(item.id, 'itemDetails', value)}
                onPriceChange={(value) => handleUpdateItem(item.id, 'unitPriceDollars', parseFloat(value) || 0)}
                onQuantityChange={(value) => handleUpdateItem(item.id, 'quantity', parseInt(value) || 1)}
                onRemove={() => handleRemoveItem(item.id)}
              />
            ))}
          </div>
        </section>

        <div className={`${SECTION} grid gap-4 sm:grid-cols-2`}>
          <TaxField
            rate={taxRatePercent}
            onRateChange={setTaxRatePercent}
            isExempt={isTaxExempt}
            onExemptChange={setIsTaxExempt}
          />
          <Field label={`Discount (${currencySymbol})`}>
            <Input
              type="number"
              min="0"
              step="1"
              value={discountDollars}
              onChange={(e) => setDiscountDollars(Math.max(0, parseFloat(e.target.value) || 0))}
              placeholder="0.00"
              className="tabular-nums"
            />
          </Field>
          {isFleet && (
            <Field label="Payment terms">
              <Select value={paymentTerms} onChange={(e) => setPaymentTerms(e.target.value as PaymentTerms)}>
                <option value="DUE_ON_RECEIPT">Due on receipt</option>
                <option value="NET_7">Net 7 days</option>
                <option value="NET_14">Net 14 days</option>
                <option value="NET_30">Net 30 days</option>
              </Select>
            </Field>
          )}
          <Field label="Notes (optional)" className={isFleet ? undefined : 'sm:col-span-2'}>
            <Input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
          {upfrontCents > 0 && (
            <label className="flex min-h-11 cursor-pointer items-start gap-3 py-1 text-[13px] leading-5 text-slate-900 sm:col-span-2 sm:min-h-0">
              <input
                type="checkbox"
                checked={creditDeposit}
                onChange={(e) => setCreditDeposit(e.target.checked)}
                className="mt-0.5 size-4 shrink-0"
              />
              <span>
                Take off the {formatCents(upfrontCents, currencySymbol)} deposit
                <span className="block text-xs text-slate-500">Paid in advance when the job was booked.</span>
              </span>
            </label>
          )}
        </div>

        <div className={SECTION}>
          <Totals
            symbol={currencySymbol}
            rows={[
              { label: 'Subtotal', cents: subtotalCents },
              ...(discountCents > 0 ? [{ label: 'Discount', cents: -discountCents }] : []),
              { label: `Tax (${isTaxExempt ? 'exempt' : `${taxRatePercent}%`})`, cents: calculatedTaxCents },
              ...(creditedCents > 0 ? [{ label: 'Deposit', cents: -creditedCents }] : []),
            ]}
            totalLabel="Amount due"
            totalCents={netDueCents}
          />
        </div>
      </div>

      <div className="flex shrink-0 justify-end gap-2 border-t border-slate-200 px-4 py-3 sm:px-5">
        <Button onClick={onClose} disabled={generateMutation.isPending} className="min-h-11 sm:min-h-9">
          Cancel
        </Button>
        <Button
          onClick={handleGenerate}
          disabled={generateMutation.isPending || items.length === 0}
          variant="primary"
          className="min-h-11 sm:min-h-9"
        >
          {generateMutation.isPending ? 'Saving' : isReSync ? 'Update invoice' : 'Create invoice'}
        </Button>
      </div>
    </Dialog>
  );
}
