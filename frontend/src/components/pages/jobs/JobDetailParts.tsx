import { useId, useState, type ReactNode } from 'react';
import { Check, Copy } from 'lucide-react';
import { toast } from 'sonner';
import { JOB_STATUSES, JOB_STATUS_CONFIG } from '../../../constants/statuses';
import { REGIONS, type RegionCode } from '../../../constants/regions';
import { cn } from '../../../utils/cn';
import { formatDate, resolveJobTimezone } from '../../../utils/date';
import { getNavigationUrl } from '../../../utils/navigation';
import { isClosed, jobArrival, jobDecline, jobDriver, jobStatus, jobWork, type JobRow } from '../../jobs/jobDisplay';
import Button from '../../ui/Button';
import Dialog from '../../ui/Dialog';
import Input from '../../ui/Input';
import StatusDot from '../../ui/StatusDot';
import Textarea from '../../ui/Textarea';

const LINK =
  'rounded-sm font-medium text-slate-900 underline decoration-slate-300 underline-offset-2 hover:decoration-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900';

const statusLabel = (status: (typeof JOB_STATUSES)[number]) => {
  const { label } = JOB_STATUS_CONFIG[status];
  return label.charAt(0) + label.slice(1).toLowerCase();
};

interface JobDetailDialogProps {
  kind: 'Job' | 'Fleet job';
  job: JobRow;
  isUpdating: boolean;
  onStatusChange: (status: string) => void;
  onClose: () => void;
  children: ReactNode;
}

/** Shell of the roadside and fleet job dialogs: title, status, scrolling sections, close button. */
export function JobDetailDialog({ kind, job, isUpdating, onStatusChange, onClose, children }: JobDetailDialogProps) {
  const region = REGIONS[job.countryCode as RegionCode] ?? REGIONS.CA;
  const timeZone = resolveJobTimezone(job);
  const isUrgent = ['URGENT', 'EMERGENCY', 'HIGH'].includes(job.urgency);

  return (
    <Dialog
      title={`${kind} ${job.jobCode || job.jobNumber}`}
      description={
        <span title={`${formatDate(job.createdAt, timeZone)} at the job (${timeZone})`}>
          {region.name} · Created {formatDate(job.createdAt)}
        </span>
      }
      onClose={onClose}
      closeOnBackdrop
      className="flex max-h-[calc(100dvh-1.5rem)] max-w-xl flex-col overflow-hidden sm:max-h-[92dvh]"
    >
      <div className="min-h-0 flex-1 divide-y divide-slate-200 overflow-y-auto">
        <section className="px-4 py-4 sm:px-5">
          <div className="flex items-center justify-between gap-3">
            <StatusDot status={jobStatus(job)} className="text-[15px] font-semibold leading-6 text-slate-900" />
            {isUrgent && <span className="text-[13px] font-semibold text-red-700">Urgent</span>}
          </div>
          <div role="group" aria-label="Change status" className="mt-3 grid grid-cols-3 gap-1.5 sm:flex sm:flex-wrap">
            {JOB_STATUSES.map((status) => {
              const isCurrent = status === job.status;
              return (
                <Button
                  key={status}
                  size="sm"
                  aria-pressed={isCurrent}
                  disabled={isUpdating || isCurrent}
                  onClick={() => onStatusChange(status)}
                  className={cn(
                    'min-h-11 px-2 font-medium sm:min-h-8 sm:px-2.5',
                    isCurrent && 'border-slate-900 font-semibold text-slate-900 disabled:cursor-default disabled:opacity-100'
                  )}
                >
                  {statusLabel(status)}
                </Button>
              );
            })}
          </div>
        </section>
        {children}
      </div>
      <div className="flex shrink-0 justify-end border-t border-slate-200 px-4 py-3 sm:px-5">
        <Button onClick={onClose} className="min-h-11 sm:min-h-9">
          Close
        </Button>
      </div>
    </Dialog>
  );
}

interface SectionProps {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}

export function Section({ title, action, children }: SectionProps) {
  return (
    <section className="px-4 py-4 text-[13px] leading-5 text-slate-600 sm:px-5">
      <div className="mb-2 flex min-h-8 items-center justify-between gap-3">
        <h3 className="text-[15px] font-semibold leading-6 text-slate-900">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Facts({ children }: { children: ReactNode }) {
  return (
    <dl className="grid grid-cols-[5rem_minmax(0,1fr)] gap-x-3 gap-y-3 px-4 py-4 text-[13px] leading-5 text-slate-600 sm:grid-cols-[7rem_minmax(0,1fr)] sm:px-5">
      {children}
    </dl>
  );
}

export function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-slate-500">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </>
  );
}

/** One amount, with its label on the left. */
export function Amount({ label, value, strong, isLoss }: { label: string; value: string; strong?: boolean; isLoss?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className={cn(strong && 'font-medium text-slate-900')}>{label}</dt>
      <dd
        className={cn(
          'whitespace-nowrap tabular-nums',
          strong ? 'text-[15px] font-semibold leading-6' : 'font-medium',
          isLoss ? 'text-red-700' : 'text-slate-900'
        )}
      >
        {value}
      </dd>
    </div>
  );
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopied(true);
        toast.success('Copied');
        setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => toast.error('Could not copy. Select the text and copy it by hand.'));
  };

  return (
    <Button variant="ghost" size="icon" onClick={copy} title={label} aria-label={label} className="-my-1.5">
      {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
    </Button>
  );
}

export function PhoneLink({ phone }: { phone: string }) {
  return (
    <span className="flex items-center gap-1">
      <a href={`tel:${phone}`} className={cn(LINK, 'whitespace-nowrap tabular-nums')}>
        {phone}
      </a>
      <CopyButton text={phone} label="Copy phone number" />
    </span>
  );
}

export function ArrivalFact({ job }: { job: JobRow }) {
  const arrival = jobArrival(job);
  return (
    <Fact label="Arrival">
      {arrival ? (
        <>
          <p className={cn('text-sm font-semibold', arrival.isOverdue ? 'text-red-700' : 'text-slate-900')}>
            {arrival.headline}
          </p>
          <p title={`Customer's time (${arrival.timeZone})`}>{arrival.local}</p>
          <p title="Pakistan shift time" className="text-xs text-slate-500">
            {arrival.shift}
          </p>
        </>
      ) : (
        'No time set'
      )}
    </Fact>
  );
}

export function AddressFact({ job }: { job: JobRow }) {
  const address = job.serviceAddress || job.locationAddress;
  const mapUrl = getNavigationUrl({ latitude: job.serviceLatitude, longitude: job.serviceLongitude, address });
  return (
    <Fact label="Address">
      {address ? (
        <span className="flex items-start justify-between gap-2">
          <a href={mapUrl} target="_blank" rel="noreferrer" title="Open in maps" className={cn(LINK, 'min-w-0')}>
            {address}
          </a>
          <CopyButton text={address} label="Copy address" />
        </span>
      ) : (
        'No address recorded'
      )}
    </Fact>
  );
}

export function VehicleFacts({ job }: { job: JobRow }) {
  const { vehicle } = job;
  const plateAndUnit = [vehicle?.unitNumber && `Unit ${vehicle.unitNumber}`, vehicle?.licensePlate && `Plate ${vehicle.licensePlate}`]
    .filter(Boolean)
    .join(' · ');
  return (
    <>
      <Fact label="Vehicle">
        <p className="font-medium text-slate-900">{jobWork(job).vehicle}</p>
        {plateAndUnit && <p>{plateAndUnit}</p>}
      </Fact>
      <Fact label="Tire size">
        {vehicle?.tireSize ? <span className="font-medium text-slate-900">{vehicle.tireSize}</span> : 'Not recorded'}
      </Fact>
    </>
  );
}

interface ServicesSectionProps {
  job: JobRow;
  /** Formats cents. Leave out to list the services without prices. */
  money?: (cents: number) => string;
  /** Present when the user may change the services. */
  onEdit?: () => void;
}

export function ServicesSection({ job, money, onEdit }: ServicesSectionProps) {
  const { serviceItems = [], lineItems = [] } = job;
  const rows = serviceItems.length
    ? serviceItems.map((item) => {
        const quantity = item.quantity || 1;
        const price = item.unitPriceCents || 0;
        return {
          name: item.serviceName,
          category: item.category?.replace('_', ' ').toLowerCase(),
          count: money && quantity > 1 ? `${quantity} × ${money(price)}` : `Quantity ${quantity}`,
          notes: item.notes,
          total: money?.(price * quantity),
        };
      })
    : lineItems.map((item) => ({
        name: item.serviceName || (item as { description?: string }).description,
        category: undefined,
        count: undefined,
        notes: undefined,
        total: money?.(item.price || 0),
      }));

  return (
    <Section
      title="Services"
      action={
        onEdit && (
          <Button size="sm" onClick={onEdit}>
            Edit services
          </Button>
        )
      }
    >
      {rows.length ? (
        <ul className="divide-y divide-slate-100">
          {rows.map((row, index) => (
            <li key={index} className="flex items-start justify-between gap-4 py-2 first:pt-0 last:pb-0">
              <div className="min-w-0 break-words">
                <p className="font-medium text-slate-900">{row.name}</p>
                <p className="text-xs leading-4.5 text-slate-500 first-letter:uppercase">
                  {[row.category, row.count].filter(Boolean).join(' · ')}
                </p>
                {row.notes && <p className="text-xs leading-4.5">{row.notes}</p>}
              </div>
              {row.total && <p className="whitespace-nowrap font-medium tabular-nums text-slate-900">{row.total}</p>}
            </li>
          ))}
        </ul>
      ) : (
        <p>No services recorded.</p>
      )}
    </Section>
  );
}

interface DriverSectionProps {
  job: JobRow;
  phone?: string;
  /** Assigning is the main action of the dialog. */
  isMainAction: boolean;
  /** Present when the user may assign drivers. */
  onAssign?: () => void;
}

export function DriverSection({ job, phone, isMainAction, onAssign }: DriverSectionProps) {
  const driver = jobDriver(job);
  const decline = jobDecline(job);
  const isWaiting = driver?.isExternal && job.externalDispatchStatus === 'PENDING';
  const actionLabel = isClosed(job) ? 'View dispatch' : driver ? 'Change driver' : 'Assign driver';

  return (
    <Section
      title="Driver"
      action={
        onAssign && (
          <Button
            variant={isMainAction ? 'primary' : 'secondary'}
            size={isMainAction ? 'md' : 'sm'}
            onClick={onAssign}
            className={cn(isMainAction && 'min-h-11 sm:min-h-9')}
          >
            {actionLabel}
          </Button>
        )
      }
    >
      {driver ? (
        <>
          <p className="font-medium text-slate-900">
            {driver.name}
            {driver.isExternal && <span className="font-normal text-slate-500"> · Contractor</span>}
          </p>
          {phone && <PhoneLink phone={phone} />}
          {isWaiting && <p>Has not accepted yet</p>}
          {driver.eta && <p>{driver.eta}</p>}
        </>
      ) : (
        <p>No driver assigned.</p>
      )}
      {decline && <p className="text-red-700">{decline}</p>}
      {job.externalDispatchStatus === 'DENIED' && job.driverDeclineReason && (
        <p className="break-words">Reason given: {job.driverDeclineReason}</p>
      )}
    </Section>
  );
}

interface PaymentSectionProps {
  currencySymbol: string;
  /** Amounts that lead to the total. */
  breakdown?: { label: string; value: string }[];
  total: string;
  deposit: string;
  balanceLabel: string;
  balance: string;
  receiptUrl?: string;
  canEdit: boolean;
  isEditing: boolean;
  onToggleEdit: () => void;
  amount: string;
  onAmountChange: (amount: string) => void;
  receipt: File | null;
  onReceiptChange: (file: File | null) => void;
  isSaving: boolean;
  onSave: () => void;
}

export function PaymentSection({
  currencySymbol,
  breakdown = [],
  total,
  deposit,
  balanceLabel,
  balance,
  receiptUrl,
  canEdit,
  isEditing,
  onToggleEdit,
  amount,
  onAmountChange,
  receipt,
  onReceiptChange,
  isSaving,
  onSave,
}: PaymentSectionProps) {
  const amountId = useId();

  return (
    <Section
      title="Payment"
      action={
        canEdit &&
        !isEditing && (
          <Button size="sm" onClick={onToggleEdit}>
            Edit deposit
          </Button>
        )
      }
    >
      <dl className="space-y-1.5">
        {breakdown.map((row) => (
          <Amount key={row.label} {...row} />
        ))}
        <Amount label="Total" value={total} strong />
        <Amount label="Deposit paid" value={deposit} />
        <Amount label={balanceLabel} value={balance} strong />
      </dl>
      {receiptUrl && !isEditing && (
        <a href={receiptUrl} target="_blank" rel="noopener noreferrer" className={cn(LINK, 'mt-2 inline-block')}>
          View deposit receipt
        </a>
      )}

      {isEditing && (
        <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
          <div>
            <label htmlFor={amountId} className="mb-1 block font-medium text-slate-900">
              Deposit paid ({currencySymbol})
            </label>
            <Input
              id={amountId}
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              value={amount}
              onChange={(e) => onAmountChange(e.target.value)}
              className="tabular-nums sm:max-w-48"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="btn-secondary btn-sm relative focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-slate-900">
              {receipt ? 'Change receipt' : 'Attach receipt'}
              <input
                type="file"
                accept="image/*,.pdf"
                onChange={(e) => onReceiptChange(e.target.files?.[0] || null)}
                className="sr-only"
              />
            </label>
            {receipt && (
              <>
                <span className="min-w-0 max-w-48 truncate" title={receipt.name}>
                  {receipt.name}
                </span>
                <Button variant="ghost" size="sm" onClick={() => onReceiptChange(null)}>
                  Remove
                </Button>
              </>
            )}
          </div>
          <div className="flex justify-end gap-2">
            <Button onClick={onToggleEdit}>Cancel</Button>
            <Button disabled={isSaving} onClick={onSave}>
              {isSaving ? 'Saving…' : 'Save deposit'}
            </Button>
          </div>
        </div>
      )}
    </Section>
  );
}

interface InvoiceSectionProps {
  job: JobRow;
  hasInvoice: boolean;
  canManage: boolean;
  /** Creating the invoice is the main action of the dialog. */
  isMainAction: boolean;
  onView: () => void;
  onGenerate: () => void;
}

export function InvoiceSection({ job, hasInvoice, canManage, isMainAction, onView, onGenerate }: InvoiceSectionProps) {
  const isPaid = job.invoice?.status === 'PAID';
  const isCancelled = job.status === 'CANCELLED';

  return (
    <Section title="Invoice">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {hasInvoice ? (
          <>
            <p className="font-medium text-slate-900">
              {job.invoice?.invoiceNumber ? `Invoice ${job.invoice.invoiceNumber}` : 'Invoice created'}
            </p>
            <div className="flex flex-wrap gap-2">
              {canManage && (
                <Button
                  size="sm"
                  disabled={isPaid}
                  title={isPaid ? 'A paid invoice cannot be changed' : 'Bring the invoice in line with this job'}
                  onClick={onGenerate}
                >
                  Update invoice
                </Button>
              )}
              <Button size="sm" onClick={onView}>
                View or print
              </Button>
            </div>
          </>
        ) : isCancelled ? (
          <p>Cancelled jobs cannot be invoiced.</p>
        ) : canManage ? (
          <>
            <p>Not created yet.</p>
            <Button
              variant={isMainAction ? 'primary' : 'secondary'}
              size={isMainAction ? 'md' : 'sm'}
              onClick={onGenerate}
              className={cn(isMainAction && 'min-h-11 sm:min-h-9')}
            >
              Create invoice
            </Button>
          </>
        ) : (
          <p>You do not have permission to create invoices.</p>
        )}
      </div>
    </Section>
  );
}

interface NotesSectionProps {
  notes: string;
  onChange: (notes: string) => void;
  canEdit: boolean;
  isEditing: boolean;
  onToggleEdit: () => void;
  isSaving: boolean;
  onSave: () => void;
}

export function NotesSection({ notes, onChange, canEdit, isEditing, onToggleEdit, isSaving, onSave }: NotesSectionProps) {
  return (
    <Section
      title="Notes"
      action={
        canEdit &&
        !isEditing && (
          <Button size="sm" onClick={onToggleEdit}>
            Edit notes
          </Button>
        )
      }
    >
      {isEditing ? (
        <div className="space-y-3">
          <Textarea aria-label="Notes" value={notes} onChange={(e) => onChange(e.target.value)} rows={3} />
          <div className="flex justify-end gap-2">
            <Button onClick={onToggleEdit}>Cancel</Button>
            <Button disabled={isSaving} onClick={onSave}>
              {isSaving ? 'Saving…' : 'Save notes'}
            </Button>
          </div>
        </div>
      ) : (
        <p className="whitespace-pre-wrap break-words">{notes || 'No notes.'}</p>
      )}
    </Section>
  );
}
