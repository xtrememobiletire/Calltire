import { getNavigationUrl } from '../../utils/navigation';
import { formatCurrency, centsToDollars } from '../../utils/currency';
import { cn } from '../../utils/cn';
import { jobArrival, jobWork } from '../jobs/jobDisplay';
import Button from '../ui/Button';
import StatusDot from '../ui/StatusDot';
import CopyButton from './CopyButton';
import { STAGES, isDueOnSite, jobServices, jobSymbol } from './technicianJob';

interface TechnicianJobCardProps {
  job: any;
  tabType: 'PENDING' | 'ACTIVE';
  currencySymbol: string;
  isUpdating: boolean;
  onAccept: (jobId: string) => void;
  onDecline: (job: any) => void;
  onProgressStage: (jobId: string, nextStatus: string) => void;
  onOpenPayment: (job: any) => void;
  onOpenMap: (job: any) => void;
  onViewDetails: (job: any) => void;
}

const TERM = 'text-slate-600';
const VALUE = 'min-w-0 break-words font-medium text-slate-900';

/** One job on the driver's phone: where and when, who, what to do, what to collect, then the next step. */
export default function TechnicianJobCard({
  job,
  tabType,
  currencySymbol,
  isUpdating,
  onAccept,
  onDecline,
  onProgressStage,
  onOpenPayment,
  onOpenMap,
  onViewDetails,
}: TechnicianJobCardProps) {
  const isUrgent = job.urgency === 'URGENT' || job.urgency === 'EMERGENCY' || job.urgency === 'HIGH';
  const symbol = jobSymbol(job, currencySymbol);
  const services = jobServices(job);
  const work = jobWork(job);
  const arrival = jobArrival(job);
  const etaMinutes = job.driverEtaMinutes && job.driverEtaMinutes <= 180 ? job.driverEtaMinutes : null;

  const navUrl = getNavigationUrl({
    latitude: job.serviceLatitude,
    longitude: job.serviceLongitude,
    address: job.serviceAddress,
  });

  const currentStage: 'ASSIGNED' | 'ACCEPTED' | 'EN_ROUTE' | 'ON_SCENE' = (() => {
    const disp = job.dispositionNotes;
    if (disp === 'ON_SCENE' || disp === 'ARRIVED') return 'ON_SCENE';
    if (disp === 'EN_ROUTE') return 'EN_ROUTE';
    if (disp === 'ACCEPTED') return 'ACCEPTED';
    if (job.status === 'IN_PROGRESS') return 'ON_SCENE';
    return 'ASSIGNED';
  })();

  const customerName = job.customer?.fullName || job.customer?.name || job.recipientName || 'Customer';
  const customerPhone = job.customer?.phone || job.recipientPhone;

  const nextStep = (() => {
    if (tabType === 'PENDING') return { label: 'Accept job', run: () => onAccept(job.id) };
    if (currentStage === 'EN_ROUTE') return { label: 'I have arrived', run: () => onProgressStage(job.id, 'ON_SCENE') };
    if (currentStage === 'ON_SCENE') return { label: 'Complete job', run: () => onOpenPayment(job) };
    return { label: 'I am on my way', run: () => onProgressStage(job.id, 'EN_ROUTE') };
  })();

  return (
    <article className="px-4 py-4 text-sm leading-5 text-slate-700 sm:px-5">
      <div className="flex items-center justify-between gap-3">
        <p>
          <button
            type="button"
            onClick={() => onViewDetails(job)}
            className="min-h-11 cursor-pointer rounded-sm font-semibold tabular-nums text-slate-900 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-slate-900"
          >
            {job.jobCode || job.jobNumber}
          </button>
          {isUrgent && <span className="ml-2 font-semibold text-red-700">Urgent</span>}
        </p>
        <StatusDot {...STAGES[currentStage]} />
      </div>

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="break-words text-base font-semibold leading-6 text-slate-900">
            {job.serviceAddress || 'No address recorded'}
          </p>
          <p className="mt-1 font-medium text-slate-900">
            {arrival ? arrival.local : isUrgent ? 'As soon as possible' : 'No time set'}
          </p>
          {arrival && currentStage !== 'ON_SCENE' && (
            <p className={arrival.isOverdue ? 'font-medium text-red-700' : 'text-slate-600'}>{arrival.headline}</p>
          )}
          {etaMinutes && <p className="text-slate-600">About {etaMinutes} min away</p>}
        </div>
        {job.serviceAddress && <CopyButton text={job.serviceAddress} what="Address" />}
      </div>

      <div className="mt-3 flex items-center justify-between gap-3 border-t border-slate-200 pt-3">
        <div className="min-w-0">
          <p className="break-words text-base font-semibold leading-6 text-slate-900">{customerName}</p>
          <p className="tabular-nums">{customerPhone || 'No phone number recorded'}</p>
        </div>
        {customerPhone && <CopyButton text={customerPhone} what="Phone number" />}
      </div>

      <dl className="mt-3 grid grid-cols-[5rem_minmax(0,1fr)] gap-x-3 gap-y-2 border-t border-slate-200 pt-3">
        <dt className={TERM}>Vehicle</dt>
        <dd className={VALUE}>
          {work.vehicle}
          {work.tire && <span className="block">{work.tire}</span>}
        </dd>
        <dt className={TERM}>To do</dt>
        <dd className={VALUE}>
          {services.length === 0 && 'No service recorded. See details.'}
          {services.map((service, index) => (
            <span key={index} className="block">
              {service.name}
              {service.quantity > 1 && ` × ${service.quantity}`}
            </span>
          ))}
          {job.problemNotes && <span className="mt-1 block font-normal text-slate-700">{job.problemNotes}</span>}
        </dd>
        <dt className={TERM}>{isDueOnSite(job) ? 'To collect' : 'Job total'}</dt>
        <dd className={VALUE}>
          {job.totalCents ? (
            <span className="text-base font-semibold tabular-nums">
              {formatCurrency(centsToDollars(job.totalCents), symbol)}
            </span>
          ) : (
            'No amount set'
          )}
          {!isDueOnSite(job) && job.paymentStatus && (
            <StatusDot
              status={job.paymentStatus}
              label={job.fleetId && job.paymentStatus === 'UNPAID' ? 'Fleet account, not paid yet' : undefined}
              className="flex"
            />
          )}
        </dd>
        <dt className={TERM}>Your pay</dt>
        <dd className={VALUE}>
          {job.repairerFeeCents > 0
            ? formatCurrency(centsToDollars(job.repairerFeeCents), symbol)
            : 'Not confirmed yet'}
        </dd>
      </dl>

      <div className="mt-4 space-y-2">
        <Button
          variant="primary"
          size="lg"
          className="min-h-12 w-full text-base"
          disabled={isUpdating}
          onClick={nextStep.run}
        >
          {nextStep.label}
        </Button>
        <div className={cn('grid gap-2', tabType === 'PENDING' ? 'grid-cols-2' : 'grid-cols-3')}>
          {tabType === 'PENDING' && (
            <Button size="lg" className="px-2 sm:px-2" disabled={isUpdating} onClick={() => onDecline(job)}>
              Decline
            </Button>
          )}
          <a href={navUrl} target="_blank" rel="noreferrer" className="btn-secondary btn-lg px-2 sm:px-2">
            Directions
          </a>
          <Button size="lg" className="px-2 sm:px-2" onClick={() => onOpenMap(job)}>
            Map
          </Button>
          <Button size="lg" className="px-2 sm:px-2" onClick={() => onViewDetails(job)}>
            Details
          </Button>
        </div>
      </div>
    </article>
  );
}
