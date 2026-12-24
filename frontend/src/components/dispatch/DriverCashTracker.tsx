import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import Panel from '../ui/Panel';
import RankedBars from '../ui/RankedBars';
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
          className="-my-1 inline-block rounded-sm py-1 text-[13px] font-medium text-slate-600 underline-offset-2 hover:text-slate-900 hover:underline focus-visible:outline-2 focus-visible:outline-slate-900"
        >
          Verify
        </Link>
      }
    >
      <div className="p-4 text-[13px] sm:p-5">
        {isLoading ? (
          <p className="text-slate-500">Loading cash balances</p>
        ) : isError ? (
          <p role="alert" className="text-red-700">Could not load cash balances.</p>
        ) : holdings.length === 0 ? (
          <p className="text-slate-500">No unverified driver cash.</p>
        ) : (
          <RankedBars
            items={holdings.map((item) => ({
              id: item.driverId ?? 'external',
              label: item.driverName,
              value: item.cashCents,
              note: `${item.jobCount} job${item.jobCount === 1 ? '' : 's'}`,
            }))}
            format={(cents) => formatCurrency(centsToDollars(cents), currencySymbol)}
          />
        )}
      </div>
    </Panel>
  );
}
