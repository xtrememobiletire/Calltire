import { REGIONS, type RegionCode } from '../../constants/regions';

/** Driver-facing wording for each stage. Spread into <StatusDot>. */
export const STAGES = {
  PENDING: { status: 'PENDING', label: 'New' },
  ASSIGNED: { status: 'PENDING', label: 'New' },
  ACCEPTED: { status: 'ASSIGNED', label: 'Accepted' },
  EN_ROUTE: { status: 'EN_ROUTE', label: 'On the way' },
  ON_SCENE: { status: 'ON_SCENE', label: 'Arrived' },
} as const;

export const PAYMENT_METHODS: Record<string, string> = {
  CASH: 'Cash',
  POS: 'Card machine',
  E_TRANSFER: 'E-transfer',
  MOTO: 'Card by phone',
  STRIPE: 'Card online',
  INVOICE_NET30: 'On account',
};

/** The job's own currency; the driver's region only when the job has none. */
export const jobSymbol = (job: any, fallback: string): string =>
  REGIONS[job?.countryCode as RegionCode]?.symbol ?? fallback;

/** False when the money is already paid, partly paid or billed to a fleet account. */
export const isDueOnSite = (job: any): boolean =>
  !job.fleetId && !job.upfrontAmountCents && (!job.paymentStatus || job.paymentStatus === 'UNPAID');

export interface JobService {
  name: string;
  quantity: number;
  price?: number;
}

export function jobServices(job: any): JobService[] {
  const items = job.serviceItems || job.services || job.lineItems;
  if (Array.isArray(items) && items.length > 0) {
    return items.map((item: any) =>
      typeof item === 'string'
        ? { name: item, quantity: 1 }
        : {
            name: item.serviceName || item.name || 'Service',
            quantity: item.quantity || 1,
            price: item.price !== undefined ? Number(item.price) : undefined,
          }
    );
  }
  return String(job.serviceType || '')
    .split(',')
    .map((name) => name.trim())
    .filter(Boolean)
    .map((name) => ({ name, quantity: 1 }));
}

/** Map popup built from text nodes: names and addresses can come from the public booking form. */
export function jobPopupContent(customer: string, address: string): HTMLElement {
  const content = document.createElement('div');
  content.style.cssText = 'font-size: 12px; padding: 2px;';
  const name = document.createElement('strong');
  name.textContent = customer;
  content.append(name, document.createElement('br'), address);
  return content;
}
