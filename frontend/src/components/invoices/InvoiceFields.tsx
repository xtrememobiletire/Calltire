import type { ReactNode } from 'react';
import { Trash2 } from 'lucide-react';
import Button from '../ui/Button';
import Input from '../ui/Input';
import { cn } from '../../utils/cn';
import { formatCents } from './invoiceDisplay';

interface FieldProps {
  label: string;
  hint?: string;
  className?: string;
  /** Exactly one form control. */
  children: ReactNode;
}

export function Field({ label, hint, className, children }: FieldProps) {
  return (
    <div className={className}>
      <label className="block">
        <span className="mb-1.5 block text-[13px] font-medium leading-5 text-slate-700">{label}</span>
        {children}
      </label>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

interface TaxFieldProps {
  rate: number;
  onRateChange: (rate: number) => void;
  isExempt: boolean;
  onExemptChange: (isExempt: boolean) => void;
}

export function TaxField({ rate, onRateChange, isExempt, onExemptChange }: TaxFieldProps) {
  return (
    <div>
      <Field label="Tax rate (%)">
        <Input
          type="number"
          step="0.1"
          min="0"
          max="50"
          disabled={isExempt}
          value={isExempt ? 0 : rate}
          onChange={(e) => onRateChange(parseFloat(e.target.value) || 0)}
        />
      </Field>
      <label className="mt-1 flex min-h-11 w-fit cursor-pointer items-center gap-2 text-[13px] text-slate-700 sm:min-h-8">
        <input
          type="checkbox"
          checked={isExempt}
          onChange={(e) => onExemptChange(e.target.checked)}
          className="size-4"
        />
        Tax exempt
      </label>
    </div>
  );
}

interface LineItemRowProps {
  position: number;
  symbol: string;
  details: string;
  price: string | number;
  quantity: number;
  onDetailsChange: (value: string) => void;
  onPriceChange: (value: string) => void;
  onQuantityChange: (value: string) => void;
  onRemove: () => void;
  removeDisabled?: boolean;
  required?: boolean;
}

/** One editable invoice line. On phones the description takes its own row. */
export function LineItemRow({
  position,
  symbol,
  details,
  price,
  quantity,
  onDetailsChange,
  onPriceChange,
  onQuantityChange,
  onRemove,
  removeDisabled,
  required,
}: LineItemRowProps) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_5rem_2.75rem] items-end gap-2 py-3 sm:grid-cols-[minmax(0,1fr)_7.5rem_4.5rem_2.25rem]">
      <Field label={`Item ${position}`} className="col-span-3 sm:col-span-1">
        <Input
          type="text"
          required={required}
          placeholder="e.g. 295/75R22.5 steer tire"
          value={details}
          onChange={(e) => onDetailsChange(e.target.value)}
        />
      </Field>
      <Field label={`Price each (${symbol})`}>
        <Input
          type="number"
          required={required}
          step="0.01"
          min="0"
          placeholder="0.00"
          value={price}
          onChange={(e) => onPriceChange(e.target.value)}
          className="text-right tabular-nums"
        />
      </Field>
      <Field label="Quantity">
        <Input
          type="number"
          min="1"
          step="1"
          value={quantity}
          onChange={(e) => onQuantityChange(e.target.value)}
          className="text-right tabular-nums"
        />
      </Field>
      <Button
        variant="ghost"
        size="icon"
        onClick={onRemove}
        disabled={removeDisabled}
        aria-label={`Remove item ${position}`}
        title="Remove item"
        className="h-11 w-11 sm:h-9 sm:w-9"
      >
        <Trash2 size={16} />
      </Button>
    </div>
  );
}

interface TotalsProps {
  symbol: string;
  /** A negative amount is one that is taken off. */
  rows: { label: string; cents: number }[];
  totalLabel: string;
  totalCents: number;
  /** Shown under the total label. */
  note?: string;
}

const signed = (cents: number, symbol: string) => `${cents < 0 ? '-' : ''}${formatCents(Math.abs(cents), symbol)}`;

export function Totals({ symbol, rows, totalLabel, totalCents, note }: TotalsProps) {
  return (
    <dl className="space-y-1.5 text-[13px] leading-5 tabular-nums">
      {rows.map(({ label, cents }) => (
        <div key={label} className="flex justify-between gap-4">
          <dt className="text-slate-600">{label}</dt>
          <dd className="text-slate-900">{signed(cents, symbol)}</dd>
        </div>
      ))}
      <div className="flex justify-between gap-4 border-t border-slate-200 pt-2">
        <dt className="font-semibold text-slate-900">
          {totalLabel}
          {note && <span className="block text-xs font-normal text-slate-500">{note}</span>}
        </dt>
        <dd className={cn('text-[15px] font-semibold', totalCents < 0 ? 'text-red-700' : 'text-slate-900')}>
          {signed(totalCents, symbol)}
        </dd>
      </div>
    </dl>
  );
}
