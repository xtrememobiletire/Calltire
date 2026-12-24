import { useState } from 'react';
import { useTenant } from '../../context/TenantContext';
import { formatCurrency, centsToDollars } from '../../utils/currency';
import { formatDate } from '../../utils/date';
import { jobServices, jobSymbol } from '../technician/technicianJob';
import { jobWork } from './jobDisplay';
import Button from '../ui/Button';
import Input from '../ui/Input';
import StatusDot from '../ui/StatusDot';

interface DriverActiveOrderCardProps {
  job: any;
  onCompleteOrder: (jobId: string, cashAmountCents: number) => Promise<void>;
}

export default function DriverActiveOrderCard({ job, onCompleteOrder }: DriverActiveOrderCardProps) {
  const { currencySymbol } = useTenant();
  const symbol = jobSymbol(job, currencySymbol);

  // Initialize with job total if available or empty string
  const initialCash = job.totalAmount 
    ? (centsToDollars(job.totalAmount)).toFixed(2) 
    : (job.subtotalAmount ? Number(job.subtotalAmount).toFixed(2) : '');

  const [cashCollectedInput, setCashCollectedInput] = useState<string>(initialCash);
  const [validationError, setValidationError] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Validate and restrict to max 2 decimal places while typing
  const handleCashChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    // Allow empty string, integers, or floating point numbers with at most 2 decimal digits
    if (value === '' || /^\d+(\.\d{0,2})?$/.test(value)) {
      setCashCollectedInput(value);
      if (validationError) {
        setValidationError('');
      }
    }
  };

  // Format to standard 2 decimals on blur if valid
  const handleBlur = () => {
    const trimmed = cashCollectedInput.trim();
    if (trimmed !== '') {
      const parsed = parseFloat(trimmed);
      if (!isNaN(parsed) && parsed >= 0) {
        setCashCollectedInput(parsed.toFixed(2));
      }
    }
  };

  const handleCompleteClick = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = cashCollectedInput.trim();

    if (!trimmed) {
      setValidationError('Enter the cash you collected.');
      return;
    }

    const parsedCash = parseFloat(trimmed);
    if (isNaN(parsedCash) || parsedCash < 0) {
      setValidationError('Enter an amount of 0 or more.');
      return;
    }

    const cashAmountCents = Math.round(parsedCash * 100);

    try {
      setIsSubmitting(true);
      await onCompleteOrder(job.id, cashAmountCents);
    } catch {
      // Error handled by parent toast
    } finally {
      setIsSubmitting(false);
    }
  };

  const isUrgent = job.urgency === 'EMERGENCY' || job.urgency === 'URGENT';
  const customerName = job.customer?.fullName || job.customer?.name || job.recipientName || 'Walk-in';
  const customerPhone = job.customer?.phone || job.recipientPhone || job.contactPhone || '';
  const serviceAddress = job.serviceAddress || job.locationAddress || '';
  const services = jobServices(job);
  const work = jobWork(job);

  return (
    <article className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 text-sm leading-5 text-slate-700 sm:p-5">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <p>
            <span className="font-semibold tabular-nums text-slate-900">{job.jobCode || job.jobNumber}</span>
            {isUrgent && <span className="ml-2 font-semibold text-red-700">Urgent</span>}
            <span className="block text-xs text-slate-600">Created {formatDate(job.createdAt)}</span>
          </p>
          <StatusDot status={job.status} />
        </div>

        <p className="break-words text-base font-semibold leading-6 text-slate-900">
          {serviceAddress || 'No address recorded'}
        </p>
        {serviceAddress && (
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(serviceAddress)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary btn-lg w-full"
          >
            Open in Google Maps
          </a>
        )}

        <p className="break-words font-semibold text-slate-900">{customerName}</p>
        {customerPhone && (
          <a href={`tel:${customerPhone}`} className="btn-secondary btn-lg w-full tabular-nums">
            Call {customerPhone}
          </a>
        )}

        <dl className="grid grid-cols-[5rem_minmax(0,1fr)] gap-x-3 gap-y-2 border-t border-slate-200 pt-3">
          <dt>Vehicle</dt>
          <dd className="break-words font-medium text-slate-900">
            {work.vehicle}
            {work.tire && <span className="block">{work.tire}</span>}
          </dd>
          {services.length > 0 && (
            <>
              <dt>To do</dt>
              <dd className="break-words font-medium text-slate-900">
                {services.map((service, index) => (
                  <span key={index} className="block">
                    {service.name}
                    {service.quantity > 1 && ` × ${service.quantity}`}
                  </span>
                ))}
              </dd>
            </>
          )}
          <dt>Job total</dt>
          <dd className="text-base font-semibold tabular-nums text-slate-900">
            {formatCurrency(centsToDollars(job.totalAmount || job.totalCents || 0), symbol)}
          </dd>
        </dl>
      </div>

      <form onSubmit={handleCompleteClick} className="space-y-3 border-t border-slate-200 pt-4">
        <div>
          <label htmlFor={`cash-${job.id}`} className="mb-1.5 block font-semibold text-slate-900">
            Cash collected ({symbol})
          </label>
          <Input
            id={`cash-${job.id}`}
            type="text"
            inputMode="decimal"
            value={cashCollectedInput}
            onChange={handleCashChange}
            onBlur={handleBlur}
            placeholder="0.00"
            disabled={isSubmitting}
            aria-invalid={Boolean(validationError)}
            aria-describedby={validationError ? `cash-error-${job.id}` : undefined}
            className="min-h-12 font-semibold tabular-nums sm:min-h-12"
          />
          {validationError && (
            <p id={`cash-error-${job.id}`} role="alert" className="mt-1.5 font-medium text-red-700">
              {validationError}
            </p>
          )}
        </div>
        <Button type="submit" variant="primary" size="lg" className="min-h-12 w-full text-base" disabled={isSubmitting}>
          {isSubmitting ? 'Saving…' : 'Complete job'}
        </Button>
      </form>
    </article>
  );
}
