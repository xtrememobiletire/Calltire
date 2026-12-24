import Button from '../ui/Button';
import StatusDot from '../ui/StatusDot';
import { openRow } from '../jobs/jobDisplay';
import { formatDay, recordMoney } from './portalDisplay';

interface InvoiceListProps {
  invoices: any[];
  onOpen: (invoiceId: string) => void;
  /** Shows when a paid invoice was settled in place of its due date. */
  showPaidDate?: boolean;
}

/** A click anywhere on the row opens the invoice. */
export default function InvoiceList({ invoices, onOpen, showPaidDate = false }: InvoiceListProps) {
  return (
    <ul className="divide-y divide-slate-100">
      {invoices.map((inv) => {
        const isOwed = ['PENDING', 'PARTIAL', 'OVERDUE'].includes(inv.status);
        const balanceCents = inv.balanceDueCents ?? inv.totalCents;

        return (
          <li
            key={inv.id}
            onClick={openRow(() => onOpen(inv.id))}
            className="flex cursor-pointer flex-wrap items-center gap-x-5 gap-y-3 px-4 py-4 text-[13px] leading-5 text-slate-600 transition-colors hover:bg-slate-50 sm:px-5"
          >
            <div className="min-w-0 flex-1 basis-40">
              <p className="break-words text-sm font-semibold tabular-nums text-slate-900">{inv.invoiceNumber}</p>
              <StatusDot status={inv.status === 'PENDING' ? 'UNPAID' : inv.status} />
              <p className="text-xs leading-4.5 text-slate-500">
                Issued {formatDay(inv.issueDate || inv.createdAt)}
                {showPaidDate && inv.status === 'PAID'
                  ? ` · Paid ${formatDay(inv.updatedAt)}`
                  : inv.dueDate && ` · Due ${formatDay(inv.dueDate)}`}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-[15px] font-semibold tabular-nums text-slate-900">{recordMoney(inv.totalCents, inv)}</p>
              {isOwed && balanceCents !== inv.totalCents && (
                <p className="text-xs leading-4.5 tabular-nums text-slate-500">{recordMoney(balanceCents, inv)} left to pay</p>
              )}
            </div>
            {/* The click reaches the row. */}
            <Button aria-label={`View invoice ${inv.invoiceNumber}`} className="min-h-11 max-sm:w-full sm:min-h-8">
              View PDF
            </Button>
          </li>
        );
      })}
    </ul>
  );
}
