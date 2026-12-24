import type { MapCustomer, MapFleet, MapJob } from '../../services/mapService';

type Value = string | number | null | undefined | false;

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Names and addresses come from public forms and Mapbox renders popups as HTML, so every value must be escaped. */
const escape = (value: Value) => String(value || '').replace(/[&<>"']/g, (char) => ESCAPES[char]);

const words = (value: string) => {
  const text = value.replaceAll('_', ' ').toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
};

const line = (value: Value) =>
  value ? `<div style="font-size:12px;line-height:18px;color:#475569">${escape(value)}</div>` : '';

const phoneLine = (phone: Value) =>
  phone
    ? `<div style="font-size:12px;line-height:18px"><a href="tel:${escape(phone)}" style="color:#0f172a;font-weight:500">${escape(phone)}</a></div>`
    : '';

const popup = (title: Value, note: Value, body: string) => `
  <div style="font-family:'Plus Jakarta Sans',sans-serif;color:#0f172a;min-width:200px;padding:2px 14px 2px 2px">
    <div style="font-size:13px;line-height:20px;font-weight:600">${escape(title)}</div>
    ${line(note)}
    ${body}
  </div>`;

export function createCustomerPopupHtml(customer: MapCustomer): string {
  return popup(
    customer.fullName,
    words(customer.customerType || 'RETAIL'),
    phoneLine(customer.phone) + line(customer.address || 'No address recorded') + line(customer.email)
  );
}

export function createFleetPopupHtml(fleet: MapFleet): string {
  return popup(
    fleet.name,
    `${fleet.fleetCode} · ${words(fleet.status)}`,
    line(fleet.contactPerson) + phoneLine(fleet.phone) + line(fleet.address)
  );
}

export function createJobPopupHtml(job: MapJob): string {
  const { vehicle } = job;
  const vehicleName = vehicle && [vehicle.year, vehicle.make, vehicle.model].filter(Boolean).join(' ');
  const vehicleDetails = vehicle && [vehicle.licensePlate, vehicle.tireSize].filter(Boolean).join(' · ');
  return popup(
    job.jobCode,
    [words(job.status), job.urgency === 'URGENT' && 'Urgent'].filter(Boolean).join(' · '),
    line(job.customer?.fullName || job.recipientName || 'Customer') +
      phoneLine(job.recipientPhone || job.customer?.phone) +
      line(job.serviceAddress) +
      line(vehicleName) +
      line(vehicleDetails) +
      line(job.driver ? `Driver: ${job.driver.fullName}` : 'No driver yet')
  );
}
