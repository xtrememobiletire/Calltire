import { REGIONS, type RegionCode } from '../../constants/regions';
import type { LeadPoolTab } from '../../config/pipelineAccessConfig';
import type { DisqualificationReason, Lead, LeadStage } from '../../services/leadService';

export const POOL_LABELS: Record<LeadPoolTab, string> = {
  unassigned: 'Waiting',
  assigned: 'With callers',
  callbacks: 'Callbacks',
  dispatcher: 'Dispatch review',
  approval: 'Manager approval',
  converted: 'Converted',
  disqualified: 'Disqualified',
  all: 'All leads',
};

/** `dot` is the StatusDot status with the matching colour. */
const STAGES: Record<LeadStage, { label: string; dot: string }> = {
  VA_OUTREACH: { label: 'Cold calls', dot: 'PENDING' },
  AGENT_CALLBACK: { label: 'Callback', dot: 'ASSIGNED' },
  DISPATCHER_REVIEW: { label: 'Dispatch review', dot: 'ASSIGNED' },
  ADMIN_APPROVAL: { label: 'Manager approval', dot: 'PENDING' },
  CONVERTED: { label: 'Converted', dot: 'COMPLETED' },
  DISQUALIFIED: { label: 'Disqualified', dot: 'CANCELLED' },
};

const OUTCOMES: Record<string, string> = {
  INTERESTED: 'Interested',
  CALLBACK: 'Callback',
  VOICEMAIL: 'Voicemail',
  NO_ANSWER: 'No answer',
  RNC: 'Dead line (RNC)',
  NOT_INTERESTED: 'Not interested',
  WRONG_NUMBER: 'Wrong number',
  CONVERTED: 'Converted',
};

const REASONS: Record<DisqualificationReason, string> = {
  NOT_INTERESTED: 'Not interested',
  WRONG_NUMBER: 'Wrong number or not in service',
  OUT_OF_SERVICE_AREA: 'Outside our service area',
  COMPETITOR_LOCKED: 'Under contract with a competitor',
  FLEET_TOO_SMALL: 'Fleet too small (under 3 units)',
  NO_COMMERCIAL_FLEET: 'No commercial fleet, only personal vehicles',
  CREDIT_TERMS_REJECTED: 'Credit or payment terms rejected',
  OTHER: 'Other reason',
};

export const DISQUALIFY_REASONS = Object.entries(REASONS) as [DisqualificationReason, string][];

/** "WARM_TRANSFER" -> "Warm transfer", for codes without wording of their own. */
export function readable(code: string): string {
  const text = code.replace(/_/g, ' ').toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export const leadStage = (stage: LeadStage) => STAGES[stage] ?? { label: readable(stage ?? 'Unknown'), dot: '' };
export const outcomeLabel = (outcome: string) => OUTCOMES[outcome] ?? readable(outcome);
export const reasonLabel = (reason: string) => REASONS[reason as DisqualificationReason] ?? readable(reason);
export const regionName = (code: string) => REGIONS[code as RegionCode]?.name ?? code;
export const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`;
export const websiteUrl = (website: string) => (website.startsWith('http') ? website : `https://${website}`);
export const shortDate = (value: string) =>
  new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

export const isCallbackDue = (lead: Lead) => Boolean(lead.callbackDate) && new Date(lead.callbackDate!) <= new Date();

export const CALLBACK_TIMEZONES = [
  ['America/Toronto', 'Eastern (Toronto, New York)'],
  ['America/Chicago', 'Central (Chicago, Winnipeg)'],
  ['America/Denver', 'Mountain (Denver, Calgary)'],
  ['America/Phoenix', 'Mountain (Arizona)'],
  ['America/Los_Angeles', 'Pacific (Los Angeles, Vancouver)'],
  ['America/Halifax', 'Atlantic (Halifax)'],
  ['Europe/London', 'UK (London)'],
] as const;

export interface OutcomeOption {
  value: string;
  label: string;
  title?: string;
}

/** What a caller can choose after a call. */
export const CALL_OUTCOMES: OutcomeOption[] = [
  { value: 'INTERESTED', label: 'Interested' },
  { value: 'CALLBACK', label: 'Callback' },
  { value: 'VOICEMAIL', label: 'Voicemail' },
  { value: 'NO_ANSWER', label: 'No answer' },
  {
    value: 'RNC',
    label: 'Dead line (RNC)',
    title: 'Ring no contact: the line is dead or only rings. Disqualifies the lead at once.',
  },
  { value: 'NOT_INTERESTED', label: 'Not interested' },
  { value: 'WRONG_NUMBER', label: 'Wrong number' },
];

/** An empty form for a lead's details. */
export const NO_DETAILS = {
  companyName: '',
  phone: '',
  altPhone: '',
  email: '',
  poaEmail: '',
  fleetManager: '',
  ceoOwnerName: '',
  address: '',
  website: '',
  numberOfUnits: '',
  vehicleTypes: '',
  tireSizes: '',
};

export type LeadDetails = typeof NO_DETAILS;

export interface CallbackSlot {
  date: string;
  day: string;
  time: string;
}

export const NO_CALLBACK: CallbackSlot = { date: '', day: '', time: '' };

/** Weekday of a "2026-01-31" date. */
export function weekdayOf(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'long' });
}

/** The moment some hours from now, as date and time on the customer's clock. */
export function callbackIn(hours: number, timeZone: string): CallbackSlot {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date(Date.now() + hours * 3600 * 1000));
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  const date = `${get('year')}-${get('month')}-${get('day')}`;
  return { date, day: weekdayOf(date), time: `${get('hour')}:${get('minute')}` };
}
