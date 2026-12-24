import Panel from '../ui/Panel';
import { formatDay, recordMoney } from '../fleet-portal/portalDisplay';

export default function MemberReceipts({ receipts }: { receipts: any[] }) {
  return (
    <Panel title="Payment receipts" count={receipts.length}>
      <ul className="divide-y divide-slate-100">
        {receipts.map((r) => (
          <li
            key={r.id}
            className="flex flex-wrap items-center gap-x-5 gap-y-3 px-4 py-4 text-[13px] leading-5 text-slate-600 sm:px-5"
          >
            <div className="min-w-0 flex-1 basis-40">
              <p className="break-words text-sm font-semibold tabular-nums text-slate-900">{r.jobCode}</p>
              <p className="text-xs leading-4.5 text-slate-500">
                {r.completedAt ? `Service completed ${formatDay(r.completedAt)}` : 'Paid'}
              </p>
            </div>
            <p className="text-[15px] font-semibold tabular-nums text-slate-900">{recordMoney(r.totalCents, r)}</p>
            {r.receiptUrl ? (
              <a
                href={r.receiptUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open receipt for ${r.jobCode}`}
                className="btn-secondary min-h-11 max-sm:w-full sm:min-h-8"
              >
                Open receipt
              </a>
            ) : (
              <span className="text-xs text-slate-500">Paid, no receipt file</span>
            )}
          </li>
        ))}
      </ul>
    </Panel>
  );
}
