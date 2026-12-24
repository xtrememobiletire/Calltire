import { cn } from '../../utils/cn';

/** One colour per meaning: amber waits for us, blue is under way, green is done, red went wrong, grey is closed. */
const STATUSES: Record<string, { label: string; dot: string }> = {
  PENDING: { label: 'Pending', dot: 'bg-amber-500' },
  ASSIGNED: { label: 'Assigned', dot: 'bg-blue-600' },
  EN_ROUTE: { label: 'En route', dot: 'bg-blue-600' },
  ON_SCENE: { label: 'On scene', dot: 'bg-blue-600' },
  IN_PROGRESS: { label: 'In progress', dot: 'bg-blue-600' },
  COMPLETED: { label: 'Completed', dot: 'bg-emerald-600' },
  CANCELLED: { label: 'Cancelled', dot: 'bg-slate-400' },
  DECLINED: { label: 'Declined', dot: 'bg-red-600' },
  UNVERIFIED_PUBLIC: { label: 'To verify', dot: 'bg-amber-500' },

  // Invoices and payments
  DRAFT: { label: 'Draft', dot: 'bg-slate-400' },
  UNPAID: { label: 'Unpaid', dot: 'bg-amber-500' },
  PARTIAL: { label: 'Part paid', dot: 'bg-amber-500' },
  OVERDUE: { label: 'Overdue', dot: 'bg-red-600' },
  PAID: { label: 'Paid', dot: 'bg-emerald-600' },
  PAID_PENDING_VERIFICATION: { label: 'Payment to verify', dot: 'bg-amber-500' },
  VERIFIED_PAID: { label: 'Payment verified', dot: 'bg-emerald-600' },
  REFUNDED: { label: 'Refunded', dot: 'bg-slate-400' },

  // Accounts, people and batches
  ACTIVE: { label: 'Active', dot: 'bg-emerald-600' },
  INACTIVE: { label: 'Inactive', dot: 'bg-slate-400' },
  APPROVED: { label: 'Approved', dot: 'bg-emerald-600' },
  SUSPENDED: { label: 'Suspended', dot: 'bg-red-600' },
  SCHEDULED: { label: 'Scheduled', dot: 'bg-amber-500' },
};

interface StatusDotProps {
  status: string;
  /** Replaces the standard wording, e.g. when a screen needs a more exact phrase. */
  label?: string;
  className?: string;
}

/** Status as a coloured dot and plain text, for rows where a filled badge would be too loud. */
export default function StatusDot({ status, label: customLabel, className }: StatusDotProps) {
  const { label, dot } = STATUSES[status] ?? { label: status, dot: 'bg-slate-400' };
  return (
    <span className={cn('inline-flex items-center gap-2 whitespace-nowrap text-[13px] font-medium leading-5 text-slate-800', className)}>
      <span aria-hidden="true" className={cn('size-2 shrink-0 rounded-full', dot)} />
      {customLabel ?? label}
    </span>
  );
}
