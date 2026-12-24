import type { ReactNode } from 'react';
import StatusDot from '../ui/StatusDot';
import { cn } from '../../utils/cn';
import { openRow } from '../jobs/jobDisplay';
import { formatCents, invoiceDate, recordSymbol } from './invoiceDisplay';

interface InvoiceRow {
  id: string;
  invoiceNumber: string;
  status: string;
  issueDate: string;
  dueDate: string;
  currency: string;
  countryCode: string;
}

interface InvoiceTableProps<T extends InvoiceRow> {
  invoices: T[];
  clientOf: (invoice: T) => string;
  /** Second line under the client. */
  noteOf: (invoice: T) => string;
  amountLabel: string;
  amountOf: (invoice: T) => number;
  onOpen: (invoice: T) => void;
  /** Buttons for one row. Clicks on them do not open the invoice. */
  actionsOf?: (invoice: T) => ReactNode;
  /** The rows belong to the previous filters while new ones load. */
  isStale: boolean;
}

const HEAD = 'px-3 py-2.5 text-xs font-medium text-slate-500 first:pl-5 last:pr-5';
const CELL = 'px-3 py-3.5 first:pl-5 last:pr-5';
const OPEN =
  'cursor-pointer rounded-sm text-left font-semibold tabular-nums text-slate-900 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900';
const NOTE = 'text-xs leading-4.5 text-slate-500';

/** Cards when the list is narrow, a table when there is room. A row opens the invoice. */
export default function InvoiceTable<T extends InvoiceRow>({
  invoices,
  clientOf,
  noteOf,
  amountLabel,
  amountOf,
  onOpen,
  actionsOf,
  isStale,
}: InvoiceTableProps<T>) {
  const amount = (invoice: T) => formatCents(amountOf(invoice), recordSymbol(invoice));

  return (
    <div aria-busy={isStale} className={cn('@container transition-opacity', isStale && 'opacity-50')}>
      <ul className="divide-y divide-slate-100 @min-[52rem]:hidden">
        {invoices.map((invoice) => (
          <li
            key={invoice.id}
            onClick={openRow(() => onOpen(invoice))}
            className="cursor-pointer space-y-2.5 px-4 py-4 text-[13px] leading-5 text-slate-600 transition-colors hover:bg-slate-50"
          >
            <div className="flex items-start justify-between gap-3">
              <button type="button" className={cn(OPEN, 'min-w-0 break-words')}>
                {invoice.invoiceNumber}
              </button>
              <StatusDot status={invoice.status} />
            </div>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="break-words text-[15px] font-semibold leading-5 text-slate-900">{clientOf(invoice)}</p>
                <p className={NOTE}>{noteOf(invoice)}</p>
              </div>
              <p className="shrink-0 text-right font-semibold tabular-nums text-slate-900">
                {amount(invoice)}
                <span className="block text-xs font-normal text-slate-500">{amountLabel}</span>
              </p>
            </div>
            <p className={NOTE}>
              Issued {invoiceDate(invoice.issueDate)}, due {invoiceDate(invoice.dueDate)}
            </p>
            {actionsOf && (
              <div onClick={(e) => e.stopPropagation()} className="flex gap-2 pt-0.5 *:min-h-11 *:flex-1">
                {actionsOf(invoice)}
              </div>
            )}
          </li>
        ))}
      </ul>

      <table className="hidden w-full table-fixed border-collapse text-left text-[13px] leading-5 text-slate-600 @min-[52rem]:table">
        <thead>
          <tr className="border-b border-slate-200">
            <th className={cn(HEAD, 'w-48')}>Invoice</th>
            <th className={HEAD}>Client</th>
            <th className={cn(HEAD, 'w-40')}>Status</th>
            <th className={cn(HEAD, 'w-34 text-right')}>{amountLabel}</th>
            {actionsOf && (
              <th className={cn(HEAD, 'w-60')}>
                <span className="sr-only">Actions</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {invoices.map((invoice) => (
            <tr
              key={invoice.id}
              onClick={openRow(() => onOpen(invoice))}
              className="cursor-pointer align-top transition-colors hover:bg-slate-50"
            >
              <td className={CELL}>
                {/* The click reaches the row. The button is here so the keyboard can open the invoice too. */}
                <button type="button" className={cn(OPEN, 'break-words')}>
                  {invoice.invoiceNumber}
                </button>
                <p className={NOTE}>Issued {invoiceDate(invoice.issueDate)}</p>
              </td>
              <td className={CELL}>
                <p className="line-clamp-2 break-words font-medium text-slate-900" title={clientOf(invoice)}>
                  {clientOf(invoice)}
                </p>
                <p className={NOTE}>{noteOf(invoice)}</p>
              </td>
              <td className={CELL}>
                <StatusDot status={invoice.status} />
                <p className={NOTE}>Due {invoiceDate(invoice.dueDate)}</p>
              </td>
              <td className={cn(CELL, 'whitespace-nowrap text-right font-semibold tabular-nums text-slate-900')}>
                {amount(invoice)}
              </td>
              {actionsOf && (
                <td className={CELL} onClick={(e) => e.stopPropagation()}>
                  <div className="flex justify-end gap-2">{actionsOf(invoice)}</div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
