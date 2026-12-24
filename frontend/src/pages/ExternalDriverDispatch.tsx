import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Copy } from 'lucide-react';
import { toast } from 'sonner';
import { jobService } from '../services/jobService';
import { getNavigationUrl } from '../utils/navigation';
import { formatCurrency, centsToDollars } from '../utils/currency';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Dialog from '../components/ui/Dialog';
import StatusDot from '../components/ui/StatusDot';
import { STAGES } from '../components/technician/technicianJob';

/**
 * Render the public route-token work order with navigation, customer payment
 * information, and accept/decline/progress actions; reload after status updates.
 */
export default function ExternalDriverDispatch() {
  const { token } = useParams<{ token: string }>();

  const [job, setJob] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Anti-dispute collection verification checkbox
  const [hasCollectedCash, setHasCollectedCash] = useState(false);
  const [showDeclineModal, setShowDeclineModal] = useState(false);
  const [declineReason, setDeclineReason] = useState('');

  /**
   * Load the token-selected job, or do nothing without a token; caught request
   * errors become the page's error state.
   */
  const fetchJob = async () => {
    if (!token) return;
    try {
      setLoading(true);
      setError(null);
      const data = await jobService.getPublicExternalJob(token);
      setJob(data);
    } catch (err: any) {
      setError(
        err?.response?.status === 404
          ? 'The link may have expired, or the job was declined or cancelled. Please contact Call Tire.'
          : 'Check your internet connection and reload this page. If it still does not open, please contact Call Tire.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJob();
  }, [token]);

  const handleCopyAddress = () => {
    navigator.clipboard
      .writeText(job.serviceAddress)
      .then(() => toast.success('Address copied'))
      .catch(() => toast.error('Could not copy the address'));
  };

  /**
   * Submit a token action, then reload the job. Completion requires collection
   * confirmation when customer payment is due and sends the job total as cash cents.
   * Decline sends the entered reason; request failures are shown as error toasts.
   */
  const handleAction = async (action: 'ACCEPT' | 'DECLINE' | 'EN_ROUTE' | 'ON_SCENE' | 'COMPLETE') => {
    if (!token) return;

    if (action === 'COMPLETE' && isCustomerDue && !hasCollectedCash) {
      toast.error('Tick the box to confirm that you collected the payment.');
      return;
    }

    try {
      setSubmitting(true);
      const payload: any = { action };

      if (action === 'DECLINE') {
        payload.reason = declineReason.trim() || 'Unavailable';
      } else if (action === 'COMPLETE') {
        payload.cashCollectedCents = isCustomerDue ? balanceDueCents : 0;
      }

      await jobService.updatePublicExternalJobStatus(token, payload);
      toast.success(
        action === 'ACCEPT'
          ? 'Job accepted'
          : action === 'DECLINE'
          ? 'Job declined'
          : action === 'EN_ROUTE'
          ? 'Status changed: On the way'
          : action === 'ON_SCENE'
          ? 'Status changed: Arrived'
          : 'Job completed. Thank you.'
      );

      setShowDeclineModal(false);
      await fetchJob();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Could not save. Check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || error || !job) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-slate-50 p-4 text-center text-sm text-slate-700">
        {loading ? (
          <p role="status">Loading the job…</p>
        ) : (
          <div role="alert" className="max-w-sm space-y-2">
            <h1 className="text-lg font-semibold text-slate-900">This job could not be opened</h1>
            <p>{error || 'Please contact Call Tire.'}</p>
          </div>
        )}
      </main>
    );
  }

  const currencySymbol = job.currency === 'GBP' ? '£' : job.countryCode === 'CA' ? 'CA$' : '$';
  const payoutDollars = centsToDollars(job.contractorPayoutFeeCents || 0);
  const payoutFormatted = payoutDollars > 0 ? formatCurrency(payoutDollars, currencySymbol) : 'Not set yet';

  const isFleet = Boolean(job.isFleetJob || job.fleet);
  const isPaidByCompany = Boolean(
    job.isPaidByCompany ||
    job.paymentStatus === 'PAID' || 
    job.paymentStatus === 'SETTLED' ||
    job.paymentStatus === 'PAID_PENDING_VERIFICATION' ||
    job.paymentStatus === 'VERIFIED_PAID' ||
    isFleet
  );

  const upfrontDollars = centsToDollars(job.upfrontAmountCents || 0);
  const upfrontFormatted = formatCurrency(upfrontDollars, currencySymbol);

  const balanceDueCents = Math.max(0, (job.totalCents || 0) - (job.upfrontAmountCents || 0));
  const balanceDueDollars = centsToDollars(balanceDueCents);
  const balanceDueFormatted = formatCurrency(balanceDueDollars, currencySymbol);

  const isCustomerDue = !isPaidByCompany && balanceDueCents > 0;

  /**
   * Return the portal status, prioritizing completion, scene, and route markers
   * before acceptance/denial; missing or unrecognized state defaults to PENDING.
   */
  const getEffectiveStatus = (j: any): 'PENDING' | 'ACCEPTED' | 'EN_ROUTE' | 'ON_SCENE' | 'COMPLETED' | 'DECLINED' => {
    if (!j) return 'PENDING';
    if (j.status === 'COMPLETED' || j.dispositionNotes === 'COMPLETED') return 'COMPLETED';
    if (j.dispositionNotes === 'ON_SCENE' || j.dispositionNotes === 'ARRIVED') return 'ON_SCENE';
    if (j.dispositionNotes === 'EN_ROUTE') return 'EN_ROUTE';
    if (j.externalDispatchStatus === 'ACCEPTED') return 'ACCEPTED';
    if (j.externalDispatchStatus === 'DENIED') return 'DECLINED';
    return 'PENDING';
  };

  const status = getEffectiveStatus(job);
  const isUrgent = job.urgency === 'URGENT' || job.urgency === 'EMERGENCY' || job.urgency === 'HIGH';
  const customerName = job.customer?.fullName || job.recipientName || 'Customer';
  const customerPhone = job.customer?.phone || job.recipientPhone;

  // Smart Navigation URL based on device OS
  const navUrl = getNavigationUrl({
    latitude: job.latitude,
    longitude: job.longitude,
    address: job.serviceAddress,
  });

  const encodedAddress = encodeURIComponent(job.serviceAddress || '');
  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodedAddress}`;
  const appleMapsUrl = `https://maps.apple.com/?q=${encodedAddress}`;

  const vehicle = job.vehicle
    ? [job.vehicle.year, job.vehicle.make, job.vehicle.model].filter(Boolean).join(' ')
    : 'No vehicle recorded';

  const steps = {
    PENDING: { label: 'Accept job', action: 'ACCEPT' },
    ACCEPTED: { label: 'I am on my way', action: 'EN_ROUTE' },
    EN_ROUTE: { label: 'I have arrived', action: 'ON_SCENE' },
    ON_SCENE: { label: 'Complete job', action: 'COMPLETE' },
    COMPLETED: null,
    DECLINED: null,
  } as const;
  const step = steps[status];

  return (
    <main className="min-h-dvh bg-slate-50 px-3 py-4 text-sm leading-5 text-slate-700 sm:py-8">
      <div className="mx-auto max-w-md">
        <header className="mb-4 flex items-center gap-3 px-1">
          <img src="/logo-on-light.png" alt="" className="h-9 w-auto object-contain" />
          <div className="min-w-0">
            <p className="font-semibold text-slate-900">Call Tire Inc.</p>
            {job.externalCompanyName && <p className="break-words">Job for {job.externalCompanyName}</p>}
          </div>
        </header>

        <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white px-4 sm:px-5">
          <div className="flex items-center justify-between gap-3 py-4">
            <h1 className="text-base font-semibold tabular-nums text-slate-900">
              Job {job.jobCode}
              {isUrgent && <span className="ml-2 text-sm text-red-700">Urgent</span>}
            </h1>
            <StatusDot {...(status === 'COMPLETED' || status === 'DECLINED' ? { status } : STAGES[status])} />
          </div>

          <section className="space-y-3 py-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <a
                  href={navUrl}
                  target="_blank"
                  rel="noreferrer"
                  title="Open directions"
                  className="break-words text-base font-semibold leading-6 text-slate-900 underline decoration-slate-400 underline-offset-4"
                >
                  {job.serviceAddress || 'No address recorded'}
                </a>
                <p className="mt-1 font-medium text-slate-900">
                  {job.driverEtaMinutes
                    ? `Expected arrival: about ${job.driverEtaMinutes} min`
                    : isUrgent
                    ? 'As soon as possible'
                    : 'No time given'}
                </p>
              </div>
              {job.serviceAddress && (
                <Button
                  size="icon"
                  className="size-11"
                  onClick={handleCopyAddress}
                  aria-label="Copy address"
                  title="Copy address"
                >
                  <Copy className="size-4" />
                </Button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <a href={googleMapsUrl} target="_blank" rel="noopener noreferrer" className="btn-secondary btn-lg px-2 sm:px-2">
                Google Maps
              </a>
              <a href={appleMapsUrl} target="_blank" rel="noopener noreferrer" className="btn-secondary btn-lg px-2 sm:px-2">
                Apple Maps
              </a>
            </div>
          </section>

          <section className="space-y-3 py-4">
            <p className="break-words text-base font-semibold leading-6 text-slate-900">{customerName}</p>
            {customerPhone ? (
              <a href={`tel:${customerPhone}`} className="btn-secondary btn-lg w-full tabular-nums">
                Call {customerPhone}
              </a>
            ) : (
              <p>No phone number recorded</p>
            )}
          </section>

          <dl className="grid grid-cols-[5rem_minmax(0,1fr)] gap-x-3 gap-y-2 py-4 [&>dd]:break-words [&>dd]:font-medium [&>dd]:text-slate-900">
            {isFleet && job.fleet && (
              <>
                <dt>Company</dt>
                <dd>
                  {job.fleet.name}
                  {job.fleet.fleetCode && <span className="block font-normal text-slate-700">{job.fleet.fleetCode}</span>}
                </dd>
              </>
            )}
            <dt>Vehicle</dt>
            <dd>
              {vehicle}
              {job.vehicle?.unitNumber && <span className="block">Unit {job.vehicle.unitNumber}</span>}
            </dd>
            {job.vehicle?.tireSize && (
              <>
                <dt>Tire size</dt>
                <dd>{job.vehicle.tireSize === 'TBD' ? 'Not recorded' : job.vehicle.tireSize}</dd>
              </>
            )}
            {job.serviceItems && job.serviceItems.length > 0 && (
              <>
                <dt>To do</dt>
                <dd>
                  {job.serviceItems.map((si: any, idx: number) => (
                    <span key={idx} className="block">
                      {si.serviceName}
                      {si.quantity > 1 && ` × ${si.quantity}`}
                    </span>
                  ))}
                </dd>
              </>
            )}
            {job.problemNotes && (
              <>
                <dt>Notes</dt>
                <dd className="whitespace-pre-line">{job.problemNotes}</dd>
              </>
            )}
          </dl>

          <div className="space-y-3 py-4">
            <div>
              <p className="flex items-baseline justify-between gap-3 font-semibold text-slate-900">
                Collect from customer
                <span className="text-lg tabular-nums">{isCustomerDue ? balanceDueFormatted : 'Nothing'}</span>
              </p>
              {isCustomerDue && job.upfrontAmountCents > 0 && <p>A deposit of {upfrontFormatted} is already paid.</p>}
              {!isCustomerDue && (
                <p>
                  {isFleet
                    ? 'This job is billed to the company. Do not take payment.'
                    : isPaidByCompany
                    ? 'Payment is handled by Call Tire. Do not take payment.'
                    : 'Do not take payment.'}
                </p>
              )}
            </div>
            <p className="flex items-baseline justify-between gap-3">
              Your agreed pay
              <span className="font-semibold tabular-nums text-slate-900">{payoutFormatted}</span>
            </p>
          </div>

          {step ? (
            <div className="space-y-2 py-4">
              {status === 'ON_SCENE' && isCustomerDue && (
                <label className="mb-3 flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border border-slate-300 px-3 py-2.5 font-medium text-slate-900">
                  <input
                    type="checkbox"
                    checked={hasCollectedCash}
                    onChange={(e) => setHasCollectedCash(e.target.checked)}
                    className="size-5 shrink-0"
                  />
                  I collected exactly {balanceDueFormatted} from the customer
                </label>
              )}
              <Button
                variant="primary"
                size="lg"
                className="min-h-12 w-full text-base"
                disabled={submitting || (status === 'ON_SCENE' && isCustomerDue && !hasCollectedCash)}
                onClick={() => handleAction(step.action)}
              >
                {submitting ? 'Saving…' : step.label}
              </Button>
              {status === 'PENDING' && (
                <Button size="lg" className="min-h-12 w-full" disabled={submitting} onClick={() => setShowDeclineModal(true)}>
                  Decline
                </Button>
              )}
            </div>
          ) : (
            <p className="py-4 font-medium text-slate-900">
              {status === 'COMPLETED' ? 'This job is completed. Thank you.' : 'You declined this job.'}
            </p>
          )}
        </div>
      </div>

      {showDeclineModal && (
        <Dialog
          title="Decline this job?"
          onClose={() => setShowDeclineModal(false)}
          busy={submitting}
          className="max-w-sm"
        >
          <div className="space-y-4 p-4 sm:p-5">
            <div>
              <label htmlFor="decline-reason" className="mb-1.5 block font-semibold text-slate-900">
                Reason (optional)
              </label>
              <Input
                id="decline-reason"
                type="text"
                value={declineReason}
                onChange={(e) => setDeclineReason(e.target.value)}
                placeholder="For example: too far away"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button size="lg" className="min-h-12" onClick={() => setShowDeclineModal(false)}>
                Keep job
              </Button>
              <Button
                variant="primary"
                size="lg"
                className="min-h-12"
                disabled={submitting}
                onClick={() => handleAction('DECLINE')}
              >
                {submitting ? 'Declining…' : 'Decline job'}
              </Button>
            </div>
          </div>
        </Dialog>
      )}
    </main>
  );
}
