import { REGIONS, type RegionCode } from '../../constants/regions';
import { centsToDollars, formatCurrency } from '../../utils/currency';

interface CurrencySource {
  currency?: string | null;
  countryCode?: string | null;
}

/** Currency symbol of the record itself: one list or dialog can hold records from several regions. */
export function recordSymbol(record?: CurrencySource | null): string {
  const region =
    Object.values(REGIONS).find(({ currency }) => currency === record?.currency) ??
    REGIONS[record?.countryCode as RegionCode] ??
    REGIONS.CA;
  return region.symbol;
}

export const formatCents = (cents: number, symbol: string) => formatCurrency(centsToDollars(cents), symbol);

export const invoiceDate = (value: string) =>
  new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

export const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`;

const PAYMENT_TERMS: Record<string, string> = {
  DUE_ON_RECEIPT: 'due on receipt',
  NET_7: 'net 7',
  NET_14: 'net 14',
  NET_30: 'net 30',
};

/** Fleet option text, e.g. "Acme Haulage (net 30)". */
export function fleetOption(fleet: { companyName: string; paymentTerms?: string }): string {
  const terms = fleet.paymentTerms || 'NET_30';
  return `${fleet.companyName} (${PAYMENT_TERMS[terms] ?? terms})`;
}
