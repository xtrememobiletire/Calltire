import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import AddressAutocompleteInput, { type GeocodeLocation } from '../../common/AddressAutocompleteInput';
import { ArrivalWindowSelector, type ArrivalWindowData } from '../../common/ArrivalWindowSelector';
import ChoiceButton from '../../common/ChoiceButton';
import type { SelectedServiceItem } from '../../common/MultiServiceSelector';
import { JOB_URGENCIES, URGENCIES } from '../../../constants/statuses';
import { centsToDollars, formatCurrency } from '../../../utils/currency';
import { cn } from '../../../utils/cn';
import Button from '../../ui/Button';
import Input from '../../ui/Input';

/** Building blocks shared by every form that turns a call or booking into a job. */

type Urgency = (typeof JOB_URGENCIES)[number];

interface FormSectionProps {
  title: string;
  children: ReactNode;
}

/** Put these in a parent with `divide-y divide-slate-200`. */
export function FormSection({ title, children }: FormSectionProps) {
  return (
    <section className="space-y-4 py-5 first:pt-0">
      <h3 className="text-[15px] font-semibold leading-6 text-slate-900">{title}</h3>
      {children}
    </section>
  );
}

export function FieldGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">{children}</div>;
}

interface FieldProps {
  label: string;
  required?: boolean;
  hint?: ReactNode;
  /** One input, select or textarea. */
  children: ReactNode;
  className?: string;
}

export function Field({ label, required = false, hint, children, className }: FieldProps) {
  return (
    <div className={className}>
      <label className="block">
        <span className="mb-1.5 block text-xs font-medium text-slate-700">
          {label}
          {required && <span className="text-red-600"> *</span>}
        </span>
        {children}
      </label>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

interface CustomerMatchProps {
  name: string;
  isFleet: boolean;
  vehicle: string;
  address: string;
  onUse: () => void;
  onDismiss: () => void;
}

/** Shown under the phone number when the caller is already known. */
export function CustomerMatch({ name, isFleet, vehicle, address, onUse, onDismiss }: CustomerMatchProps) {
  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-3 border-y border-slate-200 py-3 text-[13px] leading-5"
    >
      <div className="min-w-0 flex-1 basis-60">
        <p className="font-medium text-slate-900">
          {name}
          <span className="font-normal text-slate-500"> · {isFleet ? 'Fleet account' : 'Called before'}</span>
        </p>
        {vehicle && <p className="text-xs leading-4.5 text-slate-500">{vehicle}</p>}
        {address && <p className="text-xs leading-4.5 text-slate-500">Last address: {address}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <Button onClick={onUse} className="min-h-11 sm:min-h-9">
          Use these details
        </Button>
        <Button variant="ghost" size="icon" onClick={onDismiss} aria-label="Ignore this match" title="Ignore this match">
          <X className="size-4" />
        </Button>
      </div>
    </div>
  );
}

interface AddressFieldsProps {
  label: string;
  countryCode: string;
  placeholder: string;
  address: string;
  onAddressChange: (address: string) => void;
  onSelectLocation?: (location: GeocodeLocation) => void;
  /** Leave out where the form does not know the coordinates. */
  coords?: { latitude: number | null; longitude: number | null };
  notes: string;
  /** Leave out to hide the notes field. */
  onNotesChange?: (notes: string) => void;
  notesPlaceholder: string;
}

export function AddressFields({
  label,
  countryCode,
  placeholder,
  address,
  onAddressChange,
  onSelectLocation,
  coords,
  notes,
  onNotesChange,
  notesPlaceholder,
}: AddressFieldsProps) {
  return (
    <>
      <Field
        label={label}
        required
        hint={
          coords?.latitude &&
          coords.longitude &&
          `Found on the map: ${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)}`
        }
      >
        <AddressAutocompleteInput
          value={address}
          onChange={onAddressChange}
          onSelectLocation={onSelectLocation}
          countryCode={countryCode}
          placeholder={placeholder}
          required
        />
      </Field>
      {onNotesChange && (
        <Field label="How to find it">
          <Input
            type="text"
            value={notes}
            onChange={(e) => onNotesChange(e.target.value)}
            placeholder={notesPlaceholder}
          />
        </Field>
      )}
    </>
  );
}

interface TireSizeFieldProps {
  value: string;
  onChange: (size: string) => void;
  commonSizes: string[];
}

export function TireSizeField({ value, onChange, commonSizes }: TireSizeFieldProps) {
  return (
    <div className="space-y-2">
      <Field label="Tire size">
        <Input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={`e.g. ${commonSizes[0]}`}
        />
      </Field>
      <div role="group" aria-label="Common tire sizes" className="flex flex-wrap gap-2">
        {commonSizes.map((size) => (
          <ChoiceButton
            key={size}
            selected={value === size}
            onClick={() => onChange(size)}
            className="px-2.5 text-xs tabular-nums sm:min-h-8"
          >
            {size}
          </ChoiceButton>
        ))}
      </div>
    </div>
  );
}

const URGENCY_HINTS: Record<Urgency, string> = {
  URGENT: 'Breakdown, needs help now',
  STANDARD: 'Normal call or yard visit',
  FUTURE: 'Booked for later',
};

interface UrgencyPickerProps {
  value: Urgency;
  onChange: (urgency: Urgency) => void;
  /** Only Urgent can be picked. */
  urgentOnly?: boolean;
}

export function UrgencyPicker({ value, onChange, urgentOnly = false }: UrgencyPickerProps) {
  return (
    <div role="group" aria-label="Urgency">
      <p className="mb-1.5 text-xs font-medium text-slate-700">Urgency</p>
      <div className="grid grid-cols-3 gap-2">
        {JOB_URGENCIES.map((urgency) => (
          <ChoiceButton
            key={urgency}
            selected={value === urgency}
            disabled={urgentOnly && urgency !== 'URGENT'}
            onClick={() => onChange(urgency)}
            className="flex-col items-start justify-start gap-0 whitespace-normal py-2 text-left"
          >
            <span className={cn(urgency === 'URGENT' && value === urgency && 'text-red-700')}>
              {URGENCIES[urgency].label}
            </span>
            <span className="hidden text-xs font-normal leading-4.5 text-slate-500 sm:block">
              {URGENCY_HINTS[urgency]}
            </span>
          </ChoiceButton>
        ))}
      </div>
      {urgentOnly && (
        <p className="mt-1.5 text-xs text-slate-500">
          Time from now is always urgent. Pick Time window to choose another urgency.
        </p>
      )}
    </div>
  );
}

interface ArrivalFieldsProps {
  arrivalWindow?: ArrivalWindowData;
  onArrivalWindowChange: (data: ArrivalWindowData) => void;
  urgency: Urgency;
  onUrgencyChange: (urgency: Urgency) => void;
  timezone?: string;
  countryCode: string;
}

/** Promised arrival and urgency. A time counted from now is always urgent. */
export function ArrivalFields({
  arrivalWindow,
  onArrivalWindowChange,
  urgency,
  onUrgencyChange,
  timezone,
  countryCode,
}: ArrivalFieldsProps) {
  return (
    <>
      <ArrivalWindowSelector
        value={arrivalWindow}
        timezone={timezone}
        countryCode={countryCode}
        onChange={(data) => {
          onArrivalWindowChange(data);
          if (data.mode === 'ETA') {
            onUrgencyChange('URGENT');
          } else if (data.mode === 'WINDOW' && urgency === 'URGENT') {
            const isFutureDate =
              data.appointmentDate && new Date(data.appointmentDate).toDateString() !== new Date().toDateString();
            onUrgencyChange(isFutureDate ? 'FUTURE' : 'STANDARD');
          }
        }}
      />
      <UrgencyPicker value={urgency} onChange={onUrgencyChange} urgentOnly={arrivalWindow?.mode !== 'WINDOW'} />
    </>
  );
}

interface DepositFieldsProps {
  currencySymbol: string;
  amount: string;
  onAmountChange: (amount: string) => void;
  hint: string;
  receiptUrl: string;
  /** Leave out to hide the receipt field. */
  onReceiptUrlChange?: (url: string) => void;
}

export function DepositFields({
  currencySymbol,
  amount,
  onAmountChange,
  hint,
  receiptUrl,
  onReceiptUrlChange,
}: DepositFieldsProps) {
  return (
    <FieldGrid>
      <Field label={`Amount already paid (${currencySymbol})`} hint={hint}>
        <Input
          type="number"
          step="0.01"
          min="0"
          value={amount}
          onChange={(e) => onAmountChange(e.target.value)}
          placeholder="0.00"
          className="tabular-nums"
        />
      </Field>
      {onReceiptUrlChange && (
        <Field label="Link to receipt or proof of payment">
          <Input
            type="url"
            value={receiptUrl}
            onChange={(e) => onReceiptUrlChange(e.target.value)}
            placeholder="https://"
          />
        </Field>
      )}
    </FieldGrid>
  );
}

interface FormFooterProps {
  serviceItems: SelectedServiceItem[];
  taxRate: number;
  isTaxIncluded: boolean;
  currencySymbol: string;
  /** Buttons, main action last. */
  children: ReactNode;
  /** Keeps the bar in view while a dialog body scrolls. */
  sticky?: boolean;
}

/** Order total next to the form buttons. */
export function FormFooter({
  serviceItems,
  taxRate,
  isTaxIncluded,
  currencySymbol,
  children,
  sticky = false,
}: FormFooterProps) {
  const subtotalCents = serviceItems.reduce((sum, item) => sum + item.unitPriceCents * item.quantity, 0);
  const taxCents = isTaxIncluded ? 0 : Math.round(subtotalCents * taxRate);
  const money = (cents: number) => formatCurrency(centsToDollars(cents), currencySymbol);

  return (
    <div
      className={cn(
        'flex flex-col justify-between gap-3 border-t border-slate-200 bg-white pt-4 sm:flex-row sm:flex-wrap sm:items-center',
        // Cancels the padding of the dialog body, so the bar reaches its edges.
        sticky && 'sm:sticky sm:-bottom-5 sm:z-10 sm:-mx-5 sm:-mb-5 sm:px-5 sm:py-4'
      )}
    >
      <p className="text-xs tabular-nums text-slate-500">
        <span className="mr-2 text-lg font-semibold text-slate-900">{money(subtotalCents + taxCents)}</span>
        {isTaxIncluded ? 'No tax added' : `${money(subtotalCents)} + tax`}
      </p>
      <div className="flex flex-wrap gap-2 *:flex-1 sm:flex-nowrap sm:*:flex-none">{children}</div>
    </div>
  );
}

/** Tells keyboard users that Alt+Enter submits. Hidden on phones. */
export function SubmitShortcut() {
  return <span className="hidden text-xs font-normal opacity-80 sm:inline">Alt+Enter</span>;
}
