import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import Panel from '../ui/Panel';
import { formatCurrency, centsToDollars } from '../../utils/currency';
import { useTenant } from '../../context/TenantContext';
import { accountingService } from '../../services/accountingService';

/** Unverified driver cash for the selected region. Verification happens per job in Accounting. */
export default function DriverCashTracker() {
  const { country, currencySymbol } = useTenant();
  const { data: holdings = [], isLoading, isError } = useQuery({
    queryKey: ['cash-ledger', 'on-hand', country],
    queryFn: () => accountingService.getCashOnHand(country),
  });

  return (
    <Panel
      title="Cash held by drivers"
      action={
        <Link
          to="/accounting"
          title="Verify in Accounting"
          className="rounded-sm text-[13px] font-medium text-slate-600 underline-offset-2 hover:text-slate-900 hover:underline focus-visible:outline-2 focus-visible:outline-slate-900"
        >
          Verify
        </Link>
      }
    >
      <div className="divide-y divide-slate-100 px-4 sm:px-5">
        {isLoading ? (
          <p className="py-5 text-[13px] text-slate-500">Loading cash balances</p>
        ) : isError ? (
          <p role="alert" className="py-5 text-[13px] text-red-700">Could not load cash balances.</p>
        ) : holdings.length === 0 ? (
          <p className="py-5 text-[13px] text-slate-500">No unverified driver cash.</p>
        ) : (
          holdings.map((item) => (
            <div key={item.driverId ?? 'external'} className="py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[13px] font-medium leading-5 text-slate-900 truncate">{item.driverName}</p>
                <p className="text-xs text-slate-500">
                  {item.jobCount} unverified job{item.jobCount === 1 ? '' : 's'}
                </p>
              </div>
              <p className="text-[13px] font-semibold leading-5 tabular-nums text-slate-900 shrink-0">
                {formatCurrency(centsToDollars(item.cashCents), currencySymbol)}
              </p>
            </div>
          ))
        )}
      </div>
    </Panel>
  );
}
