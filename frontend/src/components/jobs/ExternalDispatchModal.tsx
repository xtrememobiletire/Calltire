import { useState, useEffect, useId, useRef } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import { jobService } from '../../services/jobService';
import PhoneInputField from '../common/PhoneInputField';
import AddressAutocompleteInput, { type GeocodeLocation } from '../common/AddressAutocompleteInput';
import { MAPBOX_TOKEN } from '../../constants/mapboxConfig';
import { REGIONS, type RegionCode } from '../../constants/regions';
import { jobDecline } from './jobDisplay';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Dialog from '../ui/Dialog';
import StatusDot from '../ui/StatusDot';

const PAYMENT_MODES = [
  { id: 'COMPANY', label: 'Customer pays us', note: 'The contractor collects nothing.' },
  { id: 'DRIVER', label: 'Contractor collects', note: 'The customer pays the balance on scene.' },
] as const;

const LINK_STATUS: Record<string, { status: string; label: string }> = {
  PENDING: { status: 'PENDING', label: 'Has not accepted yet' },
  ACCEPTED: { status: 'COMPLETED', label: 'Accepted' },
  DENIED: { status: 'DECLINED', label: 'Declined' },
};

interface ExternalDispatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  job: any;
  initialContractor?: {
    name?: string;
    phone?: string;
    address?: string;
  };
  onUpdated?: (updatedJob?: any) => void;
}

/**
 * Render contractor details, payout, road ETA, and public link controls when open;
 * completed/cancelled jobs disable generation and revocation actions.
 */
export default function ExternalDispatchModal({
  isOpen,
  onClose,
  job,
  initialContractor,
  onUpdated,
}: ExternalDispatchModalProps) {
  const queryClient = useQueryClient();
  const fieldId = useId();

  const [feeInput, setFeeInput] = useState<string>('120.00');
  const [companyName, setCompanyName] = useState<string>('');
  const [driverPhone, setDriverPhone] = useState<string>('');
  const [depotAddress, setDepotAddress] = useState<string>('');
  const [depotCoords, setDepotCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [etaMinutes, setEtaMinutes] = useState<number | null>(null);
  const [isCalculatingEta, setIsCalculatingEta] = useState<boolean>(false);
  const [paymentCollectionMode, setPaymentCollectionMode] = useState<'COMPANY' | 'DRIVER'>('COMPANY');

  const [isGenerating, setIsGenerating] = useState(false);
  const [isRevoking, setIsRevoking] = useState(false);
  const [hasCopied, setHasCopied] = useState(false);
  const etaDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isCompletedJob = job?.status === 'COMPLETED' || job?.status === 'CANCELLED';

  // Sync initial state when modal opens or job/initialContractor changes
  useEffect(() => {
    if (job) {
      setFeeInput(
        job.externalDriverFeeCents
          ? (job.externalDriverFeeCents / 100).toFixed(2)
          : '120.00'
      );
      setCompanyName(
        initialContractor?.name ||
        job.externalCompanyName ||
        'External Mobile Contractor'
      );
      setDriverPhone(
        initialContractor?.phone ||
        job.externalDriverPhone ||
        ''
      );
      setDepotAddress(initialContractor?.address || '');
      setEtaMinutes(job.driverEtaMinutes || null);
      
      const isFleet = Boolean(job.fleetId || job.fleet);
      const isPrepaid = job.paymentStatus === 'PAID_PENDING_VERIFICATION' || job.paymentStatus === 'VERIFIED_PAID';
      setPaymentCollectionMode(isFleet || isPrepaid ? 'COMPANY' : 'DRIVER');
    }
  }, [job, initialContractor, isOpen]);

  // Recalculate ETA directly from geocoded coordinates
  /**
   * Update ETA from starting coordinates in degrees using Mapbox driving time
   * rounded to minutes plus five minutes, with a five-minute minimum. Skip routing
   * if the token is missing or either destination coordinate is zero or missing.
   * Failed requests and empty routes leave ETA unchanged.
   */
  const handleCalculateEtaWithCoords = async (startLat: number, startLng: number) => {
    const destLat = job?.serviceLatitude ?? job?.latitude;
    const destLng = job?.serviceLongitude ?? job?.longitude;

    if (!destLat || !destLng || !MAPBOX_TOKEN) {
      return;
    }

    try {
      setIsCalculatingEta(true);
      const dirUrl = `https://api.mapbox.com/directions/v5/mapbox/driving/${startLng},${startLat};${destLng},${destLat}?access_token=${MAPBOX_TOKEN}`;
      const dirRes = await fetch(dirUrl);
      const dirData = await dirRes.json();

      if (dirData?.routes?.[0]?.duration) {
        const driveMins = Math.round(dirData.routes[0].duration / 60);
        setEtaMinutes(Math.max(5, driveMins + 5)); // 5 min buffer
      }
    } catch {
      // Leave ETA unset rather than guess
    } finally {
      setIsCalculatingEta(false);
    }
  };

  // Recalculate ETA when depot address changes
  /**
   * Geocode addressToUse (or the depot address) and update road ETA in minutes with
   * a five-minute preparation buffer. Skip routing if the address/token is missing
   * or either destination coordinate is zero or missing. Failed requests and
   * missing geocoding/route results leave ETA unchanged.
   */
  const handleCalculateEta = async (addressToUse?: string) => {
    const addr = addressToUse || depotAddress;
    const destLat = job?.serviceLatitude ?? job?.latitude;
    const destLng = job?.serviceLongitude ?? job?.longitude;

    if (!addr.trim() || !destLat || !destLng || !MAPBOX_TOKEN) {
      return;
    }

    try {
      setIsCalculatingEta(true);
      const cc = (job?.countryCode || 'CA').toLowerCase();
      const geoUrl = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(addr)}.json?access_token=${MAPBOX_TOKEN}&country=${cc}&limit=1`;
      const geoRes = await fetch(geoUrl);
      const geoData = await geoRes.json();

      if (geoData?.features?.[0]?.center) {
        const [startLng, startLat] = geoData.features[0].center;
        const dirUrl = `https://api.mapbox.com/directions/v5/mapbox/driving/${startLng},${startLat};${destLng},${destLat}?access_token=${MAPBOX_TOKEN}`;
        const dirRes = await fetch(dirUrl);
        const dirData = await dirRes.json();

        if (dirData?.routes?.[0]?.duration) {
          const driveMins = Math.round(dirData.routes[0].duration / 60);
          setEtaMinutes(Math.max(5, driveMins + 5)); // 5 min preparation buffer
          return;
        }
      }
    } catch {
      // Leave ETA unset rather than guess
    } finally {
      setIsCalculatingEta(false);
    }
  };

  if (!isOpen || !job) return null;

  const currentToken = job.externalDispatchToken;
  const currentStatus = job.externalDispatchStatus || 'PENDING';
  const publicUrl = currentToken
    ? `${window.location.origin}/dispatch/external/${currentToken}`
    : '';

  /**
   * Request a clipboard copy of the current link, if present, and show copied
   * feedback for two seconds without awaiting the clipboard result.
   */
  const handleCopyLink = () => {
    if (!publicUrl) return;
    navigator.clipboard.writeText(publicUrl);
    setHasCopied(true);
    toast.success('Link copied');
    setTimeout(() => setHasCopied(false), 2000);
  };

  /**
   * Require an active job and nonnegative payout, convert the fee to cents, and
   * save contractor dispatch details. Attempt to copy the link, refresh job caches,
   * and notify onUpdated; request failures become error toasts.
   */
  const handleGenerate = async () => {
    if (isCompletedJob) {
      toast.error(`This job is ${job.status.toLowerCase()}, so the link cannot be changed.`);
      return;
    }

    const feeNumber = parseFloat(feeInput);
    if (isNaN(feeNumber) || feeNumber < 0) {
      toast.error('Enter the agreed fee, 0 or more.');
      return;
    }

    try {
      setIsGenerating(true);
      const feeCents = Math.round(feeNumber * 100);
      const res = await jobService.generateExternalDispatch(job.id, {
        externalCompanyName: companyName.trim() || 'External Mobile Contractor',
        externalDriverPhone: driverPhone.trim() || undefined,
        externalDriverAddress: depotAddress.trim() || undefined,
        latitude: depotCoords?.lat,
        longitude: depotCoords?.lng,
        externalDriverFeeCents: feeCents,
        driverEtaMinutes: etaMinutes || undefined,
        paymentCollectionMode,
      });

      const copyTarget = res.externalDispatchToken
        ? `${window.location.origin}/dispatch/external/${res.externalDispatchToken}`
        : publicUrl;

      if (copyTarget) {
        navigator.clipboard.writeText(copyTarget).catch(() => {});
      }

      toast.success('Link ready and copied');
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      queryClient.invalidateQueries({ queryKey: ['fleet-jobs'] });
      onUpdated?.(res?.job || (res as any));
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Could not create the link. Try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  /**
   * Reject completed/cancelled jobs; otherwise revoke the link, refresh job caches,
   * reset the form, notify onUpdated, and close. Request failures become error toasts.
   */
  const handleRevoke = async () => {
    if (isCompletedJob) {
      toast.error(`This job is ${job.status.toLowerCase()}, so the link cannot be turned off.`);
      return;
    }

    try {
      setIsRevoking(true);
      const res = await jobService.revokeExternalDispatch(job.id);
      toast.success('Link turned off');
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      queryClient.invalidateQueries({ queryKey: ['fleet-jobs'] });
      setCompanyName('');
      setDriverPhone('');
      setDepotAddress('');
      setDepotCoords(null);
      setEtaMinutes(null);
      setFeeInput('120.00');
      onUpdated?.(res?.job || (res as any));
      onClose();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Could not turn off the link. Try again.');
    } finally {
      setIsRevoking(false);
    }
  };

  const { symbol } = REGIONS[job.countryCode as RegionCode] ?? REGIONS.CA;
  const decline = jobDecline(job);
  const link = LINK_STATUS[currentStatus] ?? { status: currentStatus, label: currentStatus };

  return (
    <Dialog
      title="Send to a contractor"
      description={`${job.jobCode || job.jobNumber}. They get a link with the job details.`}
      onClose={onClose}
      busy={isGenerating || isRevoking}
      className="flex max-h-[calc(100dvh-1.5rem)] max-w-md flex-col overflow-hidden sm:max-h-[92dvh]"
    >
      <div className="min-h-0 flex-1 divide-y divide-slate-200 overflow-y-auto text-[13px] leading-5 text-slate-600">
        {isCompletedJob && (
          <p className="px-4 py-3 sm:px-5">
            This job is {job.status.toLowerCase()}. The link and contractor details can no longer be changed.
          </p>
        )}

        {decline && (
          <div className="px-4 py-3 sm:px-5">
            <p className="font-medium text-red-700">{decline}</p>
            {job.externalDispatchStatus === 'DENIED' && job.driverDeclineReason && (
              <p className="break-words">Reason given: {job.driverDeclineReason}</p>
            )}
          </div>
        )}

        {currentToken && (
          <section className="px-4 py-4 sm:px-5">
            <div className="mb-2 flex items-center justify-between gap-3">
              <label htmlFor={`${fieldId}-link`} className="font-medium text-slate-900">
                Contractor link
              </label>
              <StatusDot {...link} />
            </div>
            <div className="flex items-center gap-1.5">
              <Input id={`${fieldId}-link`} type="text" readOnly value={publicUrl} className="min-w-0 flex-1 truncate select-all" />
              <Button
                size="icon"
                title="Copy link"
                aria-label="Copy link"
                onClick={handleCopyLink}
                className="size-11 sm:size-9"
              >
                {hasCopied ? <Check className="size-4" /> : <Copy className="size-4" />}
              </Button>
              <a
                href={publicUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Open contractor page"
                aria-label="Open contractor page"
                className="btn-secondary btn-icon size-11 sm:size-9"
              >
                <ExternalLink className="size-4" />
              </a>
            </div>
          </section>
        )}

        <section className="space-y-4 px-4 py-4 sm:px-5">
          <div>
            <label htmlFor={`${fieldId}-name`} className="mb-1 block font-medium text-slate-900">
              Contractor name
            </label>
            <Input
              id={`${fieldId}-name`}
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Company or driver"
            />
          </div>

          <PhoneInputField
            value={driverPhone}
            onChange={setDriverPhone}
            countryCode={job.countryCode || 'CA'}
            label="Contractor phone"
            required={false}
          />

          <div role="group" aria-labelledby={`${fieldId}-from`}>
            <p id={`${fieldId}-from`} className="mb-1 font-medium text-slate-900">
              Where they start from
            </p>
            <AddressAutocompleteInput
              value={depotAddress}
              onChange={(val) => {
                setDepotAddress(val);
                setDepotCoords(null);
                if (etaDebounceRef.current) clearTimeout(etaDebounceRef.current);
                if (!val.trim()) {
                  setEtaMinutes(null);
                } else if (val.trim().length >= 5) {
                  etaDebounceRef.current = setTimeout(() => {
                    handleCalculateEta(val);
                  }, 600);
                }
              }}
              onSelectLocation={(loc: GeocodeLocation) => {
                if (etaDebounceRef.current) clearTimeout(etaDebounceRef.current);
                setDepotAddress(loc.address);
                setDepotCoords({ lat: loc.latitude, lng: loc.longitude });
                handleCalculateEtaWithCoords(loc.latitude, loc.longitude);
              }}
              countryCode={job?.countryCode || 'CA'}
              placeholder="Street address or postal code"
            />
            <p aria-live="polite" className="mt-1 text-xs text-slate-500">
              {isCalculatingEta
                ? 'Working out the drive time…'
                : etaMinutes !== null
                ? `Arrives in about ${etaMinutes} min`
                : 'Used to work out the arrival time.'}
            </p>
          </div>
        </section>

        <section className="space-y-4 px-4 py-4 sm:px-5">
          <div>
            <label htmlFor={`${fieldId}-fee`} className="mb-1 block font-medium text-slate-900">
              Agreed fee for the contractor ({symbol})
            </label>
            <Input
              id={`${fieldId}-fee`}
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              value={feeInput}
              onChange={(e) => setFeeInput(e.target.value)}
              placeholder="120.00"
              className="tabular-nums"
            />
          </div>

          <fieldset>
            <legend className="mb-1 font-medium text-slate-900">Who collects the payment</legend>
            {PAYMENT_MODES.map(({ id, label, note }) => (
              <label key={id} className="flex min-h-11 cursor-pointer items-start gap-3 py-1.5">
                <input
                  type="radio"
                  name={`${fieldId}-payment`}
                  checked={paymentCollectionMode === id}
                  onChange={() => setPaymentCollectionMode(id)}
                  className="mt-0.5 size-4 shrink-0"
                />
                <span>
                  <span className="block font-medium text-slate-900">{label}</span>
                  <span className="block text-xs leading-4.5 text-slate-500">{note}</span>
                </span>
              </label>
            ))}
          </fieldset>
        </section>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2 border-t border-slate-200 px-4 py-3 sm:px-5">
        {currentToken && !isCompletedJob && (
          <Button variant="danger" disabled={isRevoking} onClick={handleRevoke} className="min-h-11 sm:min-h-9">
            {isRevoking ? 'Turning off…' : 'Turn off link'}
          </Button>
        )}
        <div className="ml-auto flex gap-2">
          <Button onClick={onClose} className="min-h-11 sm:min-h-9">
            Close
          </Button>
          {!isCompletedJob && (
            <Button variant="primary" disabled={isGenerating} onClick={handleGenerate} className="min-h-11 sm:min-h-9">
              {isGenerating ? 'Saving…' : currentToken ? 'Update link' : 'Create link'}
            </Button>
          )}
        </div>
      </div>
    </Dialog>
  );
}
