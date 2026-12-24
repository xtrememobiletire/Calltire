import { REGIONS, type RegionCode } from '../../constants/regions';
import type { JobItem } from '../../services/jobService';
import { centsToDollars, formatCurrency } from '../../utils/currency';
import { PKT_TIMEZONE, formatJobWindowDual, formatRelativeTime, formatTimeInTz, resolveJobTimezone } from '../../utils/date';

interface PersonRef {
  id: string;
  fullName?: string;
  phone?: string;
}

/** A job as the list endpoint returns it. */
export interface JobRow extends JobItem {
  serviceTimezone?: string | null;
  serviceLatitude?: number | null;
  serviceLongitude?: number | null;
  vehicleMakeModel?: string;
  driverId?: string | null;
  externalCompanyName?: string | null;
  driverDeclineReason?: string | null;
  lastDeclinedDriver?: PersonRef | null;
  lead?: { companyName?: string; contactPerson?: string; phone?: string } | null;
}

const SOURCES: Record<string, string> = {
  DIRECT_CALL: 'Phone',
  WHATSAPP: 'WhatsApp',
  WEBSITE: 'Website',
  LANDING_PAGE_SELF_BOOK: 'Website',
  FLEET_PORTAL: 'Fleet',
  MEMBER_PORTAL: 'Member',
};

const DECLINE_REASONS: Record<string, string> = {
  BUSY: 'busy',
  OUT_OF_AREA: 'out of area',
};

const join = (...parts: (string | number | null | undefined | false)[]) => parts.filter(Boolean).join(' · ');
const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** "3h ago" within a day, then "Dec 22". */
export function jobAge(job: JobRow): string {
  const relative = formatRelativeTime(job.createdAt);
  if (!relative.includes(',')) return relative;
  return new Date(job.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export const isClosed = (job: Pick<JobRow, 'status'>) => job.status === 'COMPLETED' || job.status === 'CANCELLED';

export const sourceLabel = (source?: string | null) => SOURCES[source ?? ''] ?? '';

export const jobSource = (job: JobRow) => sourceLabel(job.source);

const isDeclined = (job: JobRow) => Boolean(job.driverDeclineReason) || job.externalDispatchStatus === 'DENIED';

export const jobStatus = (job: JobRow) => (isDeclined(job) ? 'DECLINED' : job.status);

/** Uses the job's own region, because one list can hold jobs from several. */
export function jobTotal(job: JobRow): string {
  const cents = Number(job.totalAmount) || 0;
  if (job.isTestService && cents === 0) return 'Free trial';
  const region = REGIONS[job.countryCode as RegionCode] ?? REGIONS.CA;
  return formatCurrency(centsToDollars(cents), region.symbol);
}

export function jobCustomer(job: JobRow) {
  if (job.isTestService && job.lead?.companyName) {
    return {
      name: job.lead.companyName,
      note: join('Prospect', job.lead.contactPerson),
      phone: job.lead.phone || job.recipientPhone || '',
    };
  }
  const { customer, fleet } = job;
  const isMember = customer?.customerType === 'MEMBERSHIP' || job.source === 'MEMBER_PORTAL';
  const tier = customer?.membershipTier ? `${capitalise(customer.membershipTier.toLowerCase())} member` : 'Member';
  return {
    name: fleet?.name || customer?.fullName || customer?.name || job.recipientName || 'Walk-in',
    note: join((fleet || job.fleetId) && (fleet?.fleetCode || 'Fleet'), fleet && job.recipientName, isMember && tier),
    phone: customer?.phone || job.recipientPhone || '',
  };
}

export function jobWork(job: JobRow) {
  const { vehicle, serviceItems = [] } = job;
  return {
    service: serviceItems[0]?.serviceName ?? '',
    more: Math.max(0, serviceItems.length - 1),
    allServices: serviceItems.map((item) => `${item.serviceName} (x${item.quantity || 1})`).join(', '),
    vehicle: vehicle
      ? [vehicle.year, vehicle.make, vehicle.model].filter(Boolean).join(' ')
      : job.vehicleMakeModel || 'No vehicle recorded',
    tire: join(vehicle?.tireSize, vehicle?.licensePlate, vehicle?.unitNumber && `Unit ${vehicle.unitNumber}`),
  };
}

/** "4:18 – 6:18 AM EST" in the given timezone. */
function timeRange(start: string, end: string | null | undefined, timeZone: string, zoneLabel?: string): string {
  const format = new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', minute: '2-digit', timeZoneName: 'short' });
  const read = (value: string) => {
    const parts = format.formatToParts(new Date(value));
    const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
    return { time: `${get('hour')}:${get('minute')}`, half: get('dayPeriod'), zone: zoneLabel ?? get('timeZoneName') };
  };
  const from = read(start);
  if (!end) return `About ${from.time} ${from.half} ${from.zone}`;
  const to = read(end);
  return `${from.time}${from.half === to.half ? '' : ` ${from.half}`} – ${to.time} ${to.half} ${to.zone}`;
}

function dayLabel(value: string, timeZone: string): string {
  const day = (date: Date) => date.toLocaleDateString('en-US', { timeZone, month: 'short', day: 'numeric' });
  const label = day(new Date(value));
  return label === day(new Date()) ? 'Today' : label;
}

type ArrivalSource = NonNullable<Parameters<typeof resolveJobTimezone>[0]> &
  Pick<JobRow, 'status' | 'arrivalWindowStart' | 'arrivalWindowEnd' | 'estimatedArrivalAt'>;

/** Promised arrival in the customer's time and in Pakistan shift time. Null when nothing was promised. */
export function jobArrival(job: ArrivalSource) {
  const start = job.arrivalWindowStart || job.estimatedArrivalAt;
  if (!start || Number.isNaN(new Date(start).getTime())) return null;
  const end = job.arrivalWindowEnd;
  const timeZone = resolveJobTimezone(job);
  const { statusBadge, isOverdue } = formatJobWindowDual(start, end, timeZone);
  const day = dayLabel(start, timeZone);
  const isLive = !isClosed(job);
  return {
    headline: isLive ? join(capitalise(statusBadge), day !== 'Today' && day) : day,
    isOverdue: isLive && isOverdue,
    isLive,
    local: timeRange(start, end, timeZone),
    shift: timeRange(start, end, PKT_TIMEZONE, 'PKT'),
    timeZone,
  };
}

/** The driver holding the job, or null when nobody does. */
export function jobDriver(job: JobRow) {
  const isExternal = job.driverType === 'EXTERNAL' || Boolean(job.externalDispatchToken);
  const { driver, assignedDriver } = job;
  const hasDriver = Boolean(driver || assignedDriver || (job.driverId && isExternal));
  if (!hasDriver || job.externalDispatchStatus === 'DENIED') return null;
  return {
    isExternal,
    name: isExternal
      ? job.externalCompanyName || driver?.fullName || 'Contractor'
      : driver?.fullName ||
        assignedDriver?.fullName ||
        [driver?.firstName, driver?.lastName].filter(Boolean).join(' ') ||
        'Assigned technician',
    eta: isClosed(job) ? '' : driverEta(job),
  };
}

function driverEta(job: JobRow): string {
  const minutes = job.driverEtaMinutes;
  if (minutes && minutes <= 180) return `About ${minutes} min away`;
  if (minutes) return `Out of region, about ${Math.round(minutes * 0.75)} km`;
  if (job.driverEstimatedArrivalAt) return `Arrives ${formatTimeInTz(job.driverEstimatedArrivalAt, resolveJobTimezone(job))}`;
  return '';
}

/** "Luis declined: busy", or an empty string when nobody declined. */
export function jobDecline(job: JobRow): string {
  if (!isDeclined(job)) return '';
  const who = job.lastDeclinedDriver?.fullName?.split(' ')[0] || job.externalCompanyName || 'Contractor';
  const reason = DECLINE_REASONS[(job.driverDeclineReason ?? '').replace(/^DECLINED_/, '').toUpperCase()];
  return reason ? `${who} declined: ${reason}` : `${who} declined`;
}

/** Opens a clickable row, unless the click only finished a text selection. */
export const openRow = (open: () => void) => () => {
  if (!window.getSelection()?.toString()) open();
};
