// frontend/src/components/technician/TechnicianJobDetailModal.tsx
import React from 'react';
import { formatCurrency, centsToDollars } from '../../utils/currency';
import Button from '../ui/Button';
import Dialog from '../ui/Dialog';
import StatusDot from '../ui/StatusDot';
import CopyButton from './CopyButton';
import { isDueOnSite, jobServices, jobSymbol } from './technicianJob';

interface TechnicianJobDetailModalProps {
  isOpen: boolean;
  job: any | null;
  onClose: () => void;
  onOpenPaymentModal?: (job: any) => void;
  currencySymbol?: string;
}

const NO_ADDRESS = 'No address recorded';

export const TechnicianJobDetailModal: React.FC<TechnicianJobDetailModalProps> = ({
  isOpen,
  job,
  onClose,
  onOpenPaymentModal: _onOpenPaymentModal,
  currencySymbol = '$',
}) => {
  if (!isOpen || !job) return null;

  const services = jobServices(job);
  const symbol = jobSymbol(job, currencySymbol);

  // Financial calculations
  const totalAmount = job.totalCents
    ? centsToDollars(job.totalCents)
    : Number(
        job.totalAmount ??
          job.quotedPrice ??
          job.estimatedCost ??
          job.amount ??
          0
      );

  const techFee = job.repairerFeeCents
    ? centsToDollars(job.repairerFeeCents)
    : Number(job.techFee ?? job.driverPayout ?? 0);

  const paymentStatus =
    job.paymentStatus || (job.status === 'COMPLETED' ? 'PAID' : 'PENDING');

  // Customer & Location
  const customerName =
    job.customer?.fullName ||
    job.customer?.name ||
    job.recipientName ||
    'Customer';
  const customerPhone = job.customer?.phone || job.recipientPhone;
  const locationAddress =
    job.locationAddress || job.serviceAddress || NO_ADDRESS;

  // Vehicle info extraction
  const vehicleLabel =
    job.vehicleName ||
    [
      job.vehicleYear || job.vehicle?.year,
      job.vehicleMake || job.vehicle?.make,
      job.vehicleModel || job.vehicle?.model,
    ]
      .filter(Boolean)
      .join(' ') ||
    'No vehicle recorded';

  const tireSize = job.tireSize || job.vehicle?.tireSize || 'Not recorded';
  const jobNotes =
    job.notes ||
    job.description ||
    job.dispatchNotes ||
    job.problemNotes ||
    null;

  return (
    <Dialog
      title={`Job ${job.jobCode || job.jobNumber || job.id.slice(0, 8)}`}
      onClose={onClose}
      className="flex max-h-[calc(100dvh-1.5rem)] flex-col overflow-hidden"
    >
      <div className="min-h-0 flex-1 divide-y divide-slate-200 overflow-y-auto px-4 text-sm leading-5 text-slate-700 sm:px-5">
        <section className="space-y-3 py-4">
          <StatusDot status={job.status} />
          <div className="flex items-start justify-between gap-3">
            <p className="min-w-0 break-words text-base font-semibold leading-6 text-slate-900">{locationAddress}</p>
            {locationAddress !== NO_ADDRESS && <CopyButton text={locationAddress} what="Address" />}
          </div>
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="break-words font-semibold text-slate-900">{customerName}</p>
              <p className="tabular-nums">{customerPhone || 'No phone number recorded'}</p>
            </div>
            {customerPhone && <CopyButton text={customerPhone} what="Phone number" />}
          </div>
        </section>

        <dl className="grid grid-cols-[5rem_minmax(0,1fr)] gap-x-3 gap-y-2 py-4">
          <dt>Vehicle</dt>
          <dd className="break-words font-medium text-slate-900">{vehicleLabel}</dd>
          <dt>Tire size</dt>
          <dd className="font-medium text-slate-900">{tireSize}</dd>
        </dl>

        <section className="space-y-2 py-4">
          <h3 className="text-[15px] font-semibold leading-6 text-slate-900">What to do</h3>
          {services.length === 0 && <p>No service recorded.</p>}
          <ul className="space-y-2">
            {services.map((service, index) => (
              <li key={index} className="flex justify-between gap-3 font-medium text-slate-900">
                <span className="min-w-0 break-words">
                  {service.name}
                  {service.quantity > 1 && ` × ${service.quantity}`}
                </span>
                {service.price !== undefined && service.price > 0 && (
                  <span className="shrink-0 tabular-nums">{formatCurrency(service.price, symbol)}</span>
                )}
              </li>
            ))}
          </ul>
          {jobNotes && <p className="whitespace-pre-line break-words">{jobNotes}</p>}
        </section>

        <dl className="space-y-2 py-4">
          <div className="flex items-baseline justify-between gap-3">
            <dt className="font-semibold text-slate-900">{isDueOnSite(job) ? 'To collect' : 'Job total'}</dt>
            <dd className="text-lg font-semibold tabular-nums text-slate-900">
              {totalAmount > 0 ? formatCurrency(totalAmount, symbol) : 'No amount set'}
            </dd>
          </div>
          {job.upfrontAmountCents > 0 && (
            <div className="flex justify-between gap-3">
              <dt>Deposit recorded</dt>
              <dd className="font-medium tabular-nums text-slate-900">
                {formatCurrency(centsToDollars(job.upfrontAmountCents), symbol)}
              </dd>
            </div>
          )}
          <div className="flex justify-between gap-3">
            <dt>Payment</dt>
            <dd>
              <StatusDot status={paymentStatus} />
            </dd>
          </div>
          {techFee > 0 && (
            <div className="flex justify-between gap-3">
              <dt>Your pay</dt>
              <dd className="font-medium tabular-nums text-slate-900">{formatCurrency(techFee, symbol)}</dd>
            </div>
          )}
        </dl>
      </div>

      <div className="shrink-0 border-t border-slate-200 p-4 sm:px-5">
        <Button size="lg" className="min-h-12 w-full" onClick={onClose}>
          Close
        </Button>
      </div>
    </Dialog>
  );
};

export default TechnicianJobDetailModal;
