import type { ReactNode } from 'react';
import { Copy } from 'lucide-react';
import { toast } from 'sonner';
import { formatDate, resolveJobTimezone } from '../../utils/date';
import { cn } from '../../utils/cn';
import { jobArrival, openRow } from '../jobs/jobDisplay';
import Button from '../ui/Button';
import { bookingCode, bookingDetails, bookingSourceLabel, type BookingRow } from './bookingDisplay';

interface BookingListProps {
  bookings: BookingRow[];
  onVerify: (booking: BookingRow) => void;
  onReject: (booking: BookingRow) => void;
  isRejecting: boolean;
}

const HEAD = 'px-3 py-2.5 text-xs font-medium text-slate-500 first:pl-5 last:pr-5';
const CELL = 'px-3 py-3.5 first:pl-5 last:pr-5';
const LINK =
  'underline-offset-2 hover:text-slate-900 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900';

/** Requests waiting for a check: cards when the list is narrow, a table when it is wide. A row opens the check. */
export default function BookingList({ bookings, onVerify, onReject, isRejecting }: BookingListProps) {
  const actions = (booking: BookingRow) => (
    <>
      <Button onClick={() => onVerify(booking)}>Check</Button>
      <Button variant="ghost" onClick={() => onReject(booking)} disabled={isRejecting}>
        Reject
      </Button>
    </>
  );

  return (
    <div className="@container">
      <ul className="divide-y divide-slate-100 @min-[52rem]:hidden">
        {bookings.map((booking) => {
          const details = bookingDetails(booking);
          return (
            <li
              key={booking.id}
              onClick={openRow(() => onVerify(booking))}
              className="cursor-pointer space-y-3 px-4 py-4 text-[13px] leading-5 text-slate-600 transition-colors hover:bg-slate-50"
            >
              <div>
                <p className="break-words text-[15px] font-semibold leading-5 text-slate-900">{details.customer}</p>
                <Contact phone={details.phone} email={details.email} />
              </div>
              <dl className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-3 gap-y-2">
                <dt className="text-slate-500">Booking</dt>
                <dd>
                  <Code booking={booking} />
                </dd>
                <dt className="text-slate-500">Arrival</dt>
                <dd>
                  <Arrival booking={booking} />
                </dd>
                <dt className="text-slate-500">Vehicle</dt>
                <dd>
                  <p className="text-slate-900">{details.vehicle}</p>
                  <Line>{details.vehicleDetails}</Line>
                </dd>
                <dt className="text-slate-500">Address</dt>
                <dd className="break-words">
                  <p className="text-slate-900">{details.address}</p>
                  <Line>{details.notes}</Line>
                </dd>
              </dl>
              <div onClick={(e) => e.stopPropagation()} className="grid grid-cols-2 gap-2 *:min-h-11">
                {actions(booking)}
              </div>
            </li>
          );
        })}
      </ul>

      <table className="hidden w-full table-fixed border-collapse text-left text-[13px] leading-5 text-slate-600 @min-[52rem]:table">
        <thead>
          <tr className="border-b border-slate-200">
            <th className={cn(HEAD, 'w-52')}>Booking</th>
            <th className={cn(HEAD, 'w-43')}>Arrival</th>
            <th className={HEAD}>Customer</th>
            <th className={HEAD}>Vehicle</th>
            <th className={HEAD}>Address and notes</th>
            <th className={cn(HEAD, 'w-28')}>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {bookings.map((booking) => {
            const details = bookingDetails(booking);
            return (
              <tr
                key={booking.id}
                onClick={openRow(() => onVerify(booking))}
                className="cursor-pointer align-top transition-colors hover:bg-slate-50"
              >
                <td className={CELL}>
                  <Code booking={booking} />
                </td>
                <td className={CELL}>
                  <Arrival booking={booking} />
                </td>
                <td className={CELL}>
                  <p className="break-words font-medium text-slate-900">{details.customer}</p>
                  <Contact phone={details.phone} email={details.email} />
                </td>
                <td className={CELL}>
                  <p className="font-medium text-slate-900">{details.vehicle}</p>
                  <Line>{details.vehicleDetails}</Line>
                </td>
                <td className={cn(CELL, 'break-words')}>
                  <p className="text-slate-900">{details.address}</p>
                  <Line>{details.notes}</Line>
                </td>
                <td className={CELL} onClick={(e) => e.stopPropagation()}>
                  <div className="grid gap-1">{actions(booking)}</div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Line({ children }: { children: ReactNode }) {
  return children ? <p className="break-words text-xs leading-4.5 text-slate-500">{children}</p> : null;
}

function CopyButton({ text, label }: { text: string; label: string }) {
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={`Copy ${label}`}
      title={`Copy ${label}`}
      onClick={(e) => {
        e.stopPropagation();
        navigator.clipboard
          .writeText(text)
          .then(() => toast.success(`Copied ${text}`))
          .catch(() => toast.error(`Could not copy the ${label}`));
      }}
      className="-my-1.5"
    >
      <Copy className="size-3.5" />
    </Button>
  );
}

function Code({ booking }: { booking: BookingRow }) {
  const code = bookingCode(booking);
  return (
    <>
      <p className="flex items-center gap-1">
        {/* The click reaches the row. The button is here so the keyboard can open the booking too. */}
        <button type="button" className={cn('cursor-pointer whitespace-nowrap text-left font-semibold tabular-nums text-slate-900', LINK)}>
          {code}
        </button>
        <CopyButton text={code} label="booking code" />
      </p>
      <Line>{bookingSourceLabel(booking)}</Line>
      <Line>Received {formatDate(booking.createdAt, resolveJobTimezone(booking))}</Line>
    </>
  );
}

function Arrival({ booking }: { booking: BookingRow }) {
  const arrival = jobArrival({
    ...booking,
    arrivalWindowStart: booking.arrivalWindowStart || booking.appointmentDate,
  });
  if (!arrival) return <p className="font-medium text-slate-900">As soon as possible</p>;
  return (
    <>
      <p className={cn('font-medium', arrival.isOverdue ? 'text-red-700' : 'text-slate-900')}>{arrival.headline}</p>
      <Line>{arrival.local}</Line>
      <Line>{arrival.shift}</Line>
    </>
  );
}

function Contact({ phone, email }: { phone: string; email: string }) {
  return (
    <div onClick={(e) => e.stopPropagation()} className="w-fit max-w-full text-xs leading-4.5 text-slate-500">
      {phone ? (
        <p className="flex items-center gap-1">
          <a href={`tel:${phone}`} className={cn('py-1 tabular-nums', LINK)}>
            {phone}
          </a>
          <CopyButton text={phone} label="phone number" />
        </p>
      ) : (
        <p>No phone number</p>
      )}
      {email && (
        <a href={`mailto:${email}`} title={email} className={cn('block truncate', LINK)}>
          {email}
        </a>
      )}
    </div>
  );
}
