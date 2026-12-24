import { toast } from 'sonner';
import Button from '../ui/Button';
import StatusDot from '../ui/StatusDot';
import { ListMessage, ListSkeleton } from '../invoices/ListState';
import { formatCents, recordSymbol } from '../invoices/invoiceDisplay';
import { openRow } from '../jobs/jobDisplay';
import { useAuth } from '../../context/AuthContext';
import { useVerifyJobPayment } from '../../hooks/useAccounting';
import type { JobReconciliationRecord } from '../../services/accountingService';
import { cn } from '../../utils/cn';
import { formatDate } from '../../utils/date';
import { formatPlateBadge, formatVehicleName } from '../../utils/displayFormatters';

interface ReconciliationTableProps {
  records: JobReconciliationRecord[];
  onSelectJob?: (job: JobReconciliationRecord) => void;
  isLoading?: boolean;
}

const HEAD = 'px-3 py-2.5 text-xs font-medium text-slate-500 first:pl-5 last:pr-5';
const CELL = 'px-3 py-3.5 first:pl-5 last:pr-5';
const NOTE = 'text-xs leading-4.5 text-slate-500';
const OPEN =
  'cursor-pointer rounded-sm text-left font-semibold tabular-nums text-slate-900 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900';

const isPaid = (job: JobReconciliationRecord) => job.paymentStatus === 'VERIFIED_PAID' || job.paymentStatus === 'PAID';

function vehicleText({ vehicle }: JobReconciliationRecord): string {
  if (!vehicle) return 'No vehicle recorded';
  const name = formatVehicleName(`${vehicle.make || ''} ${vehicle.model || ''}`);
  const plate = formatPlateBadge(vehicle.licensePlate, `${vehicle.make} ${vehicle.model}`).text;
  return [[vehicle.year, name].filter(Boolean).join(' '), plate].join(' · ');
}

function costParts(job: JobReconciliationRecord): string {
  if (job.costCents <= 0) return '';
  const symbol = recordSymbol(job);
  return [
    `Tires ${formatCents(job.materialCostCents, symbol)}`,
    `driver ${formatCents(job.repairerFeeCents, symbol)}`,
    job.otherExpenseCents > 0 && `other ${formatCents(job.otherExpenseCents, symbol)}`,
  ]
    .filter(Boolean)
    .join(', ');
}

/** Completed jobs with revenue, costs and payment check. A row opens the cost form. */
export default function ReconciliationTable({
  records,
  onSelectJob,
  isLoading = false,
}: ReconciliationTableProps) {
  const { user } = useAuth();
  const verifyJobPaymentMutation = useVerifyJobPayment();
  const isSeniorAccountant = user?.role === 'ADMIN' || user?.role === 'GENERAL_MANAGER' || Boolean(user?.canApprovePayouts);

  const handleVerify = async (jobId: string) => {
    if (!isSeniorAccountant) {
      toast.error('Only a senior accountant or manager can verify payments.');
      return;
    }
    try {
      await verifyJobPaymentMutation.mutateAsync(jobId);
      toast.success('Payment verified');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Could not verify the payment. Try again.');
    }
  };

  if (isLoading) return <ListSkeleton label="Loading jobs" />;

  if (!records || records.length === 0) {
    return <ListMessage title="No completed jobs found" text="Try another period, region or search." />;
  }

  const payment = (job: JobReconciliationRecord) => (
    <>
      <StatusDot status={job.paymentStatus} />
      {!isPaid(job) &&
        (isSeniorAccountant ? (
          <Button
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              handleVerify(job.id);
            }}
            disabled={verifyJobPaymentMutation.isPending}
            className="mt-1.5 flex w-fit max-sm:min-h-11"
          >
            {verifyJobPaymentMutation.isPending && verifyJobPaymentMutation.variables === job.id ? 'Verifying' : 'Verify payment'}
          </Button>
        ) : (
          <p className={NOTE}>A senior accountant verifies this</p>
        ))}
    </>
  );

  // No handler of its own: the click reaches the row, which opens the same form.
  const addCosts = (
    <Button size="sm" className="mt-1.5 max-sm:min-h-11">
      Add costs
    </Button>
  );

  return (
    <div className="@container">
      <ul className="divide-y divide-slate-100 @min-[60rem]:hidden">
        {records.map((r) => {
          const symbol = recordSymbol(r);
          return (
            <li
              key={r.id}
              onClick={openRow(() => onSelectJob?.(r))}
              className="cursor-pointer space-y-2.5 px-4 py-4 text-[13px] leading-5 text-slate-600 transition-colors hover:bg-slate-50"
            >
              <div>
                <div className="flex items-baseline justify-between gap-3">
                  <button type="button" className={OPEN}>
                    {r.jobNumber}
                  </button>
                  <span className={cn(NOTE, 'shrink-0')}>{formatDate(r.date)}</span>
                </div>
                <p className="mt-1 break-words text-[15px] font-semibold leading-5 text-slate-900">{r.customerName}</p>
                <p className={NOTE}>{vehicleText(r)}</p>
              </div>
              <dl className="space-y-1.5">
                <div className="flex justify-between gap-4">
                  <dt>Revenue</dt>
                  <dd className="font-medium tabular-nums text-slate-900">{formatCents(r.revenueCents, symbol)}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt>
                    Direct costs
                    <span className={cn(NOTE, 'block')}>{costParts(r)}</span>
                  </dt>
                  <dd className="shrink-0 font-medium tabular-nums text-slate-900">{formatCents(r.costCents, symbol)}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt>
                    Profit
                    <span className={cn(NOTE, 'block')}>{r.marginPercent.toFixed(1)}% margin</span>
                  </dt>
                  <dd className={cn('font-semibold tabular-nums', r.profitCents < 0 ? 'text-red-700' : 'text-slate-900')}>
                    {formatCents(r.profitCents, symbol)}
                  </dd>
                </div>
              </dl>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>{payment(r)}</div>
                {r.costCents <= 0 && addCosts}
              </div>
            </li>
          );
        })}
      </ul>

      <table className="hidden w-full table-fixed border-collapse text-left text-[13px] leading-5 text-slate-600 @min-[60rem]:table">
        <thead>
          <tr className="border-b border-slate-200">
            <th className={cn(HEAD, 'w-48')}>Job</th>
            <th className={HEAD}>Customer and vehicle</th>
            <th className={cn(HEAD, 'w-46')}>Payment</th>
            <th className={cn(HEAD, 'w-32 text-right')}>Revenue</th>
            <th className={cn(HEAD, 'w-42 text-right')}>Direct costs</th>
            <th className={cn(HEAD, 'w-34 text-right')}>Profit</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {records.map((r) => {
            const symbol = recordSymbol(r);
            return (
              <tr
                key={r.id}
                onClick={openRow(() => onSelectJob?.(r))}
                className="cursor-pointer align-top transition-colors hover:bg-slate-50"
              >
                <td className={CELL}>
                  {/* The click reaches the row. The button is here so the keyboard can open the job too. */}
                  <button type="button" className={OPEN}>
                    {r.jobNumber}
                  </button>
                  <p className={NOTE}>{formatDate(r.date)}</p>
                </td>
                <td className={CELL}>
                  <p className="line-clamp-2 break-words font-medium text-slate-900" title={r.customerName}>
                    {r.customerName}
                  </p>
                  <p className={cn(NOTE, 'break-words')}>{vehicleText(r)}</p>
                </td>
                <td className={CELL}>{payment(r)}</td>
                <td className={cn(CELL, 'text-right font-medium tabular-nums text-slate-900')}>
                  {formatCents(r.revenueCents, symbol)}
                </td>
                <td className={cn(CELL, 'text-right tabular-nums')}>
                  <p className="font-medium text-slate-900">{formatCents(r.costCents, symbol)}</p>
                  {r.costCents > 0 ? <p className={NOTE}>{costParts(r)}</p> : addCosts}
                </td>
                <td className={cn(CELL, 'text-right tabular-nums')}>
                  <p className={cn('font-semibold', r.profitCents < 0 ? 'text-red-700' : 'text-slate-900')}>
                    {formatCents(r.profitCents, symbol)}
                  </p>
                  <p className={NOTE}>{r.marginPercent.toFixed(1)}% margin</p>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
