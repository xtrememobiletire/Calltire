import { useState } from 'react';
import { toast } from 'sonner';
import { Plus } from 'lucide-react';
import { useCreateInvoice, useFleetBillingSummary } from '../../hooks/useInvoices';
import { useFleets } from '../../hooks/useFleets';
import { useCustomers } from '../../hooks/useCustomers';
import type { InvoiceType } from '../../services/invoiceService';
import { useTenant } from '../../context/TenantContext';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Dialog from '../ui/Dialog';
import { Field, LineItemRow, TaxField, Totals } from './InvoiceFields';
import { fleetOption, formatCents, recordSymbol } from './invoiceDisplay';

const TYPES: { id: InvoiceType; label: string }[] = [
  { id: 'FLEET', label: 'Fleet' },
  { id: 'MEMBER', label: 'Member' },
  { id: 'CUSTOMER', label: 'Customer' },
  { id: 'CUSTOM', label: 'Custom, no account' },
];

const SECTION = 'px-4 py-4 sm:px-5';
const SECTION_TITLE = 'text-[15px] font-semibold leading-6 text-slate-900';

interface CreateInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultType?: InvoiceType;
}

/**
 * Render manual invoice creation with account selection, editable items, tax,
 * discount, and deposit preview when open. defaultType initializes the selected type.
 */
export default function CreateInvoiceModal({
  isOpen,
  onClose,
  defaultType = 'FLEET',
}: CreateInvoiceModalProps) {
  const { country, currencySymbol } = useTenant();
  const createMutation = useCreateInvoice();

  const [invoiceType, setInvoiceType] = useState<InvoiceType>(defaultType);
  const [selectedFleetId, setSelectedFleetId] = useState<string>('');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [selectedJobIds, setSelectedJobIds] = useState<string[]>([]);
  const [isTaxExempt, setIsTaxExempt] = useState(false);
  const [taxRatePercent, setTaxRatePercent] = useState<number>(
    country === 'CA' ? 13 : country === 'UK' ? 20 : 8.875
  );
  const [discountInput, setDiscountInput] = useState<string>('0');
  const [depositInput, setDepositInput] = useState<string>('0');
  const [dueDate, setDueDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().split('T')[0];
  });
  const [notes, setNotes] = useState('');

  const [items, setItems] = useState<Array<{ itemDetails: string; unitPrice: string; quantity: number }>>([
    { itemDetails: '', unitPrice: '', quantity: 1 },
  ]);

  const { data: fleetsData } = useFleets();
  const { data: customersData } = useCustomers();
  const { data: fleetBillingData } = useFleetBillingSummary(
    invoiceType === 'FLEET' && selectedFleetId ? selectedFleetId : null
  );

  if (!isOpen) return null;

  const fleets = fleetsData?.data || [];
  const customers = customersData?.data || [];
  const unbilledJobs = fleetBillingData?.unbilledJobs ?? [];

  const isMemberType = invoiceType === 'MEMBER';
  const availableCustomers = customers.filter((c: any) =>
    isMemberType ? c.customerType === 'MEMBERSHIP' : c.customerType !== 'MEMBERSHIP'
  );

  /** Append a blank invoice item with quantity one. */
  const handleAddItem = () => {
    setItems([...items, { itemDetails: '', unitPrice: '', quantity: 1 }]);
  };

  /** Remove an item by zero-based index, keeping at least one item. */
  const handleRemoveItem = (index: number) => {
    if (items.length <= 1) return;
    setItems(items.filter((_, i) => i !== index));
  };

  /** Update a field of the item at a zero-based index; unitPrice is in major currency units. */
  const handleItemChange = (index: number, field: string, val: any) => {
    const copy = [...items];
    copy[index] = { ...copy[index], [field]: val };
    setItems(copy);
  };

  const subtotalCents = items.reduce((sum, it) => {
    const p = parseFloat(it.unitPrice) || 0;
    return sum + Math.round(p * 100) * (it.quantity || 1);
  }, 0);

  const discountCents = Math.round((parseFloat(discountInput) || 0) * 100);
  const depositCents = Math.round((parseFloat(depositInput) || 0) * 100);
  const taxableBaseCents = Math.max(0, subtotalCents - discountCents);
  const taxAmountCents = isTaxExempt ? 0 : Math.round((taxableBaseCents * taxRatePercent) / 100);
  const totalCents = Math.max(0, taxableBaseCents + taxAmountCents - depositCents);

  /**
   * Require the selected account and at least one described item with a positive price.
   * Submit qualifying items with prices and adjustments converted to cents;
   * close on success and show validation or request failures as error toasts.
   * @throws RangeError if dueDate cannot be converted to an ISO date.
   */
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (invoiceType === 'FLEET' && !selectedFleetId) {
      toast.error('Please select a fleet');
      return;
    }
    if ((invoiceType === 'CUSTOMER' || invoiceType === 'MEMBER') && !selectedCustomerId) {
      toast.error('Please select a customer/member');
      return;
    }

    const validItems = items
      .filter((i) => i.itemDetails.trim() && parseFloat(i.unitPrice) > 0)
      .map((i) => ({
        itemDetails: i.itemDetails.trim(),
        unitPriceCents: Math.round(parseFloat(i.unitPrice) * 100),
        quantity: Number(i.quantity) || 1,
      }));

    if (validItems.length === 0) {
      toast.error('Please provide at least one valid invoice item with price');
      return;
    }

    createMutation.mutate(
      {
        invoiceType,
        fleetId: invoiceType === 'FLEET' ? selectedFleetId : undefined,
        customerId: invoiceType === 'CUSTOMER' || invoiceType === 'MEMBER' ? selectedCustomerId : undefined,
        countryCode: (['CA', 'US', 'UK'].includes(country) ? country : 'CA') as 'CA' | 'US' | 'UK',
        dueDate: new Date(dueDate).toISOString(),
        jobIds: selectedJobIds.length > 0 ? selectedJobIds : undefined,
        items: validItems,
        taxRatePercent: isTaxExempt ? 0 : taxRatePercent,
        isTaxExempt,
        discountCents,
        depositCents,
        notes: notes.trim() || undefined,
      },
      {
        onSuccess: (data) => {
          toast.success(`Invoice ${data.invoiceNumber} created successfully!`);
          onClose();
        },
        onError: (err: any) => {
          toast.error(err?.response?.data?.message || 'Failed to create invoice');
        },
      }
    );
  };

  /** Select every unbilled job and replace the items with them, or clear the selection. */
  const handleToggleAllJobs = () => {
    if (selectedJobIds.length === unbilledJobs.length) {
      setSelectedJobIds([]);
    } else {
      const allIds = unbilledJobs.map((j: any) => j.id);
      setSelectedJobIds(allIds);
      const newItems = unbilledJobs.map((j: any) => ({
        itemDetails: `Work Order ${j.jobCode} - ${j.serviceAddress || 'Fleet Service'}`,
        unitPrice: String((j.totalCents || 0) / 100),
        quantity: 1,
      }));
      if (newItems.length > 0) setItems(newItems);
    }
  };

  return (
    <Dialog
      title="New invoice"
      onClose={onClose}
      busy={createMutation.isPending}
      className="flex max-h-[calc(100dvh-1.5rem)] max-w-2xl flex-col overflow-hidden"
    >
      <form onSubmit={handleSubmit} className="flex-1 divide-y divide-slate-200 overflow-y-auto">
        <div className={`${SECTION} grid gap-4 sm:grid-cols-2`}>
          <Field label="Invoice for">
            <Select value={invoiceType} onChange={(e) => setInvoiceType(e.target.value as InvoiceType)}>
              {TYPES.map(({ id, label }) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>

          {invoiceType === 'FLEET' && (
            <Field label="Fleet">
              <Select required value={selectedFleetId} onChange={(e) => setSelectedFleetId(e.target.value)}>
                <option value="">Choose a fleet</option>
                {fleets.map((f: any) => (
                  <option key={f.id} value={f.id}>
                    {fleetOption(f)}
                  </option>
                ))}
              </Select>
            </Field>
          )}

          {(invoiceType === 'CUSTOMER' || invoiceType === 'MEMBER') && (
            <Field label={isMemberType ? 'Member' : 'Customer'}>
              <Select required value={selectedCustomerId} onChange={(e) => setSelectedCustomerId(e.target.value)}>
                <option value="">{isMemberType ? 'Choose a member' : 'Choose a customer'}</option>
                {availableCustomers.length === 0 ? (
                  <option value="" disabled>
                    {isMemberType ? 'No members found' : 'No customers found'}
                  </option>
                ) : (
                  availableCustomers.map((c: any) => (
                    <option key={c.id} value={c.id}>
                      {[c.fullName || c.name, c.phone, isMemberType && c.membershipTier].filter(Boolean).join(', ')}
                    </option>
                  ))
                )}
              </Select>
            </Field>
          )}
        </div>

        {invoiceType === 'FLEET' && unbilledJobs.length > 0 && (
          <section className={SECTION}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className={SECTION_TITLE}>
                Unbilled jobs{' '}
                <span className="ml-1 font-medium tabular-nums text-slate-500">{unbilledJobs.length}</span>
              </h3>
              <Button size="sm" onClick={handleToggleAllJobs} className="max-sm:min-h-11">
                {selectedJobIds.length === unbilledJobs.length ? 'Clear selection' : 'Add all as items'}
              </Button>
            </div>
            <ul className="mt-2 max-h-44 divide-y divide-slate-100 overflow-y-auto">
              {unbilledJobs.map((j: any) => (
                <li key={j.id}>
                  <label className="flex min-h-11 cursor-pointer items-center gap-3 py-2 text-[13px] leading-5">
                    <input
                      type="checkbox"
                      checked={selectedJobIds.includes(j.id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedJobIds((prev) => [...prev, j.id]);
                          setItems((prev) => {
                            const filtered = prev.filter((it) => it.itemDetails.trim() !== '');
                            return [
                              ...filtered,
                              {
                                itemDetails: `Work Order ${j.jobCode} - ${j.serviceAddress || 'Fleet Service'}`,
                                unitPrice: String((j.totalCents || 0) / 100),
                                quantity: 1,
                              },
                            ];
                          });
                        } else {
                          setSelectedJobIds((prev) => prev.filter((id) => id !== j.id));
                        }
                      }}
                      className="size-4 shrink-0"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium tabular-nums text-slate-900">{j.jobCode}</span>
                      <span className="block break-words text-xs text-slate-500">
                        {j.serviceAddress || 'No address recorded'}
                      </span>
                    </span>
                    <span className="shrink-0 font-medium tabular-nums text-slate-900">
                      {formatCents(j.totalCents || 0, recordSymbol(j))}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className={SECTION}>
          <div className="flex items-center justify-between gap-2">
            <h3 className={SECTION_TITLE}>Items</h3>
            <Button size="sm" onClick={handleAddItem} className="max-sm:min-h-11">
              <Plus size={14} />
              Add item
            </Button>
          </div>
          <div className="divide-y divide-slate-100">
            {items.map((it, idx) => (
              <LineItemRow
                key={idx}
                position={idx + 1}
                symbol={currencySymbol}
                required
                details={it.itemDetails}
                price={it.unitPrice}
                quantity={it.quantity}
                onDetailsChange={(value) => handleItemChange(idx, 'itemDetails', value)}
                onPriceChange={(value) => handleItemChange(idx, 'unitPrice', value)}
                onQuantityChange={(value) => handleItemChange(idx, 'quantity', parseInt(value) || 1)}
                onRemove={() => handleRemoveItem(idx)}
                removeDisabled={items.length <= 1}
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
          <Field label="Due date">
            <Input type="date" required value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </Field>
          <Field label={`Discount (${currencySymbol})`}>
            <Input
              type="number"
              step="0.01"
              min="0"
              value={discountInput}
              onChange={(e) => setDiscountInput(e.target.value)}
              className="tabular-nums"
            />
          </Field>
          <Field label={`Deposit already paid (${currencySymbol})`}>
            <Input
              type="number"
              step="0.01"
              min="0"
              value={depositInput}
              onChange={(e) => setDepositInput(e.target.value)}
              className="tabular-nums"
            />
          </Field>
          <Field label="Notes or PO number (optional)" className="sm:col-span-2">
            <Input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Approved by the fleet supervisor"
            />
          </Field>
        </div>

        <div className={SECTION}>
          <Totals
            symbol={currencySymbol}
            rows={[
              { label: 'Subtotal', cents: subtotalCents },
              ...(discountCents > 0 ? [{ label: 'Discount', cents: -discountCents }] : []),
              { label: `Tax (${isTaxExempt ? 'exempt' : `${taxRatePercent}%`})`, cents: taxAmountCents },
              ...(depositCents > 0 ? [{ label: 'Deposit already paid', cents: -depositCents }] : []),
            ]}
            totalLabel="Amount due"
            totalCents={totalCents}
          />
        </div>
      </form>

      <div className="flex shrink-0 justify-end gap-2 border-t border-slate-200 px-4 py-3 sm:px-5">
        <Button onClick={onClose} disabled={createMutation.isPending} className="min-h-11 sm:min-h-9">
          Cancel
        </Button>
        <Button
          onClick={handleSubmit}
          disabled={createMutation.isPending}
          variant="primary"
          className="min-h-11 sm:min-h-9"
        >
          {createMutation.isPending ? 'Creating' : 'Create invoice'}
        </Button>
      </div>
    </Dialog>
  );
}
