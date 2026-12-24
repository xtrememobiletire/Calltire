import { REGIONS, type RegionCode } from '../../constants/regions';
import { centsToDollars, formatCurrency } from '../../utils/currency';
import { formatJobWindowDual, formatTimeInTz, resolveJobTimezone } from '../../utils/date';
import { isClosed, type JobRow } from '../jobs/jobDisplay';

/** A service request as both customer portals receive it. */
export interface PortalJob extends JobRow {
  completedAt?: string | null;
}

/** Phone screens need 44px targets; larger screens use the standard button height. */
export const TOUCH = 'min-h-11 sm:min-h-9';

export const SECTION_TITLE = 'text-[15px] font-semibold leading-6 text-slate-900';

/** Our own person is "technician" here, because "driver" is the customer's driver. */
const STATUS_LABELS: Record<string, string> = {
  UNVERIFIED_PUBLIC: 'Awaiting confirmation',
  PENDING: 'Awaiting technician',
  ASSIGNED: 'Technician assigned',
};

export const requestStatusLabel = (status: string) => STATUS_LABELS[status];

export const isOpenRequest = (job: PortalJob) => !isClosed(job);

/** "Dec 24, 2026" */
export function formatDay(value: string, timeZone?: string): string {
  return new Date(value).toLocaleDateString('en-US', { timeZone, month: 'short', day: 'numeric', year: 'numeric' });
}

/** The time that matters for a request, always in the local time of the service address. */
export function requestTime(job: PortalJob): { label: string; text: string } {
  const timeZone = resolveJobTimezone(job);
  if (job.status === 'COMPLETED' && job.completedAt) {
    return { label: 'Completed', text: formatDay(job.completedAt, timeZone) };
  }
  const label = isClosed(job) ? 'Scheduled' : job.status === 'UNVERIFIED_PUBLIC' ? 'Requested time' : 'Arrival';
  const start = job.arrivalWindowStart || job.estimatedArrivalAt || job.appointmentDate;
  if (!start) return { label, text: 'No time set' };

  const date = formatDay(start, timeZone);
  const day = date === formatDay(new Date().toISOString(), timeZone) ? 'Today' : date;
  const time = job.arrivalWindowEnd
    ? formatJobWindowDual(start, job.arrivalWindowEnd, timeZone).customerWindow
    : `about ${formatTimeInTz(start, timeZone)}`;
  return { label, text: `${day}, ${time}` };
}

/** Amount in the record's own currency. Receipts carry a currency but no country. */
export function recordMoney(
  cents: number | null | undefined,
  record: { countryCode?: string | null; currency?: string | null }
): string {
  const region =
    REGIONS[record.countryCode as RegionCode] ??
    Object.values(REGIONS).find(({ currency }) => currency === record.currency) ??
    REGIONS.CA;
  return formatCurrency(centsToDollars(cents ?? 0), region.symbol);
}
