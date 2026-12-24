import type { JobRow } from '../jobs/jobDisplay';
import { cleanText, formatPlateBadge, formatVehicleName } from '../../utils/displayFormatters';

/** An unconfirmed request as the job list endpoint returns it. */
export interface BookingRow extends JobRow {
  email?: string;
  tireSize?: string;
  licensePlate?: string;
  unitNumber?: string;
}

export type BookingSource = 'PUBLIC_WEB' | 'MEMBER' | 'FLEET';

export function bookingSource(booking: BookingRow): BookingSource {
  if (booking.source === 'MEMBER_PORTAL' || booking.customer?.customerType === 'MEMBERSHIP') return 'MEMBER';
  if (booking.source === 'FLEET_PORTAL' || booking.fleetId) return 'FLEET';
  return 'PUBLIC_WEB';
}

export function bookingSourceLabel(booking: BookingRow): string {
  const source = bookingSource(booking);
  if (source === 'MEMBER') return 'Member';
  if (source === 'FLEET') return booking.fleet?.name ? `Fleet: ${booking.fleet.name}` : 'Fleet';
  return 'Website';
}

export const bookingCode = (booking: BookingRow) => booking.jobCode || booking.jobNumber || '';

export function bookingDetails(booking: BookingRow) {
  const { vehicle, customer, fleet } = booking;

  // Website bookings carry the email and the preferred time inside the notes text.
  const rawNotes = cleanText(booking.problemNotes);
  const emailInNotes = rawNotes.match(/Customer Email:\s*([^\s\r\n]+)/i) || rawNotes.match(/Email:\s*([^\s\r\n]+)/i);
  const notes = rawNotes
    .replace(/Customer Email:\s*[^\s\r\n]+/gi, '')
    .replace(/Time Preference:\s*[^\r\n]+/gi, '')
    .trim();

  const vehicleName = formatVehicleName(
    vehicle
      ? `${vehicle.year || ''} ${vehicle.make || ''} ${vehicle.model || ''}`.trim()
      : booking.vehicleMakeModel
  );
  const plate = formatPlateBadge(vehicle?.licensePlate || booking.licensePlate, vehicleName);
  const unit = vehicle?.unitNumber || booking.unitNumber;

  return {
    customer: cleanText(booking.recipientName || customer?.fullName || (fleet ? fleet.name : 'Online customer')),
    phone: booking.recipientPhone || customer?.phone || fleet?.phone || '',
    email: customer?.email || booking.email || emailInNotes?.[1] || '',
    address: cleanText(booking.serviceAddress || booking.locationAddress) || 'No address given',
    notes,
    vehicle: vehicleName,
    vehicleDetails: [
      vehicle?.tireSize || booking.tireSize,
      !plate.isPlaceholder && plate.text,
      unit && `Unit ${unit}`,
    ]
      .filter(Boolean)
      .join(' · '),
  };
}
