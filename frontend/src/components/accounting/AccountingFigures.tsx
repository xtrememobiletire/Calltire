import { REGIONS } from '../../constants/regions';
import { formatCents, plural } from '../invoices/invoiceDisplay';

interface Figure {
  label: string;
  value: string;
  note: string;
  isLoss?: boolean;
}

interface FiguresProps {
  figures: Figure[];
  isLoading: boolean;
  isError: boolean;
}

const GRID = 'grid gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200';

/** One strip of figures, split by hairlines. */
export function FigureStrip({ figures, isLoading, isError }: FiguresProps) {
  return (
    <dl
      aria-busy={isLoading}
      className={`${GRID} grid-cols-1 ${figures.length === 3 ? 'md:grid-cols-3' : 'sm:grid-cols-2 xl:grid-cols-4'}`}
    >
      {figures.map(({ label, value, note, isLoss }) => (
        <div
          key={label}
          className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 bg-white px-4 py-3 sm:block sm:px-5 sm:py-4"
        >
          <dt className="text-[13px] font-medium leading-5 text-slate-600">{label}</dt>
          <dd
            className={`row-span-2 text-xl font-semibold leading-8 tracking-tight tabular-nums sm:mt-1 sm:text-[26px] sm:leading-9 ${isLoss ? 'text-red-700' : 'text-slate-900'}`}
          >
            {isLoading ? <span className="block h-8 w-20 animate-pulse rounded bg-slate-100 sm:h-9" /> : isError ? '—' : value}
          </dd>
          <dd className="text-xs leading-4.5 text-slate-500">
            {isLoading ? 'Loading' : isError ? 'Could not load' : note}
          </dd>
        </div>
      ))}
    </dl>
  );
}

interface CurrencyMetrics {
  completedJobs: number;
  grossRevenueCents: number;
  totalDirectCostsCents: number;
  netProfitCents: number;
  averageMarginPercent: number;
}

interface RegionFiguresProps {
  byCurrency?: Record<'CAD' | 'USD' | 'GBP', CurrencyMetrics>;
  isLoading: boolean;
}

/** The same figures for each region side by side, so currencies are never added together. */
export function RegionFigures({ byCurrency, isLoading }: RegionFiguresProps) {
  return (
    <div aria-busy={isLoading} className={`${GRID} grid-cols-1 lg:grid-cols-3`}>
      {Object.values(REGIONS).map(({ code, name, currency, symbol }) => {
        const metrics = byCurrency?.[currency];
        const rows = metrics && [
          { label: 'Revenue, tax included', value: formatCents(metrics.grossRevenueCents, symbol) },
          { label: 'Direct costs', value: formatCents(metrics.totalDirectCostsCents, symbol) },
          { label: 'Profit', value: formatCents(metrics.netProfitCents, symbol), isLoss: metrics.netProfitCents < 0 },
          { label: 'Margin', value: `${metrics.averageMarginPercent.toFixed(1)}%`, isLoss: metrics.averageMarginPercent < 0 },
        ];

        return (
          <section key={code} className="bg-white px-4 py-4 sm:px-5">
            <h2 className="text-[15px] font-semibold leading-6 text-slate-900">
              {name} <span className="font-normal text-slate-500">{currency}</span>
            </h2>
            <p className="text-xs leading-4.5 text-slate-500">
              {isLoading ? 'Loading' : metrics ? plural(metrics.completedJobs, 'completed job') : 'Could not load'}
            </p>
            {isLoading ? (
              <div className="mt-3 h-28 animate-pulse rounded bg-slate-100" />
            ) : (
              rows && (
                <dl className="mt-3 space-y-2 text-[13px] leading-5">
                  {rows.map(({ label, value, isLoss }) => (
                    <div key={label} className="flex justify-between gap-4">
                      <dt className="text-slate-600">{label}</dt>
                      <dd className={`font-semibold tabular-nums ${isLoss ? 'text-red-700' : 'text-slate-900'}`}>{value}</dd>
                    </div>
                  ))}
                </dl>
              )
            )}
          </section>
        );
      })}
    </div>
  );
}
