import { useEffect, useId, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Check, Copy, Phone } from 'lucide-react';
import { toast } from 'sonner';
import { leadService } from '../../services/leadService';
import { formatDate, resolveLeadTimezone } from '../../utils/date';
import { cleanText, parseLeadNotes } from '../../utils/displayFormatters';
import Button from '../ui/Button';
import Textarea from '../ui/Textarea';
import CallbackFields from './CallbackFields';
import LeadDetailsForm from './LeadDetailsForm';
import ListMessage from './ListMessage';
import OutcomeButtons from './OutcomeButtons';
import { CALL_OUTCOMES, NO_CALLBACK, NO_DETAILS, outcomeLabel, plural, websiteUrl } from './leadDisplay';

interface VaFocusCardProps {
  lead: any;
  onDisposition: (params: {
    id: string;
    disposition: string;
    notes?: string;
    callbackDate?: string;
    callbackDay?: string;
    callbackTime?: string;
    callbackTimezone?: string;
    callbackData?: any;
    disqualificationReason?: string;
  }) => void;
  isSubmitting: boolean;
  onRefreshQueue: () => void;
  onOpenDispositionModal: (lead: any) => void;
}

/** The one lead a caller is working on: who to call, what is known, and how the call went. */
export default function VaFocusCard({
  lead,
  onDisposition,
  isSubmitting,
  onRefreshQueue,
  onOpenDispositionModal,
}: VaFocusCardProps) {
  const id = useId();
  const queryClient = useQueryClient();
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [selectedDisposition, setSelectedDisposition] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [callback, setCallback] = useState(NO_CALLBACK);
  const { date: callbackDate, day: callbackDay, time: callbackTime } = callback;
  const [callbackTimezone, setCallbackTimezone] = useState('America/Toronto');

  const [callingStartTime, setCallingStartTime] = useState<number | null>(null);
  const [callElapsedSeconds, setCallElapsedSeconds] = useState<number>(0);

  const [isEditingData, setIsEditingData] = useState(false);
  const [isSavingData, setIsSavingData] = useState(false);
  const [editFormData, setEditFormData] = useState(NO_DETAILS);

  useEffect(() => {
    if (!callingStartTime) {
      setCallElapsedSeconds(0);
      return;
    }
    const interval = setInterval(() => {
      setCallElapsedSeconds(Math.floor((Date.now() - callingStartTime) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [callingStartTime]);

  useEffect(() => {
    if (lead) {
      setCallbackTimezone(resolveLeadTimezone(lead));
      setSelectedDisposition(null);
      setNotes('');
      setCallback(NO_CALLBACK);
      setCallingStartTime(null);
      setIsEditingData(false);

      setEditFormData({
        companyName: lead.companyName || '',
        phone: lead.phone || '',
        altPhone: lead.altPhone || '',
        email: lead.email || '',
        poaEmail: lead.poaEmail || '',
        fleetManager: lead.fleetManager || lead.contactPerson || '',
        ceoOwnerName: lead.ceoOwnerName || '',
        address: lead.address || '',
        website: lead.website || '',
        numberOfUnits: lead.numberOfUnits ? String(lead.numberOfUnits) : '',
        vehicleTypes: Array.isArray(lead.vehicleTypes) ? lead.vehicleTypes.join(', ') : (lead.vehicleTypes || ''),
        tireSizes: Array.isArray(lead.tireSizes) ? lead.tireSizes.join(', ') : (lead.commonTireSizes || lead.tireSizes || ''),
      });
    }
  }, [lead?.id]);

  const hitHistory: any[] = Array.isArray(lead?.hitHistory) ? lead.hitHistory : [];

  if (!lead) {
    return (
      <ListMessage
        title="No lead for you right now"
        text="You get a new lead when a batch starts or a manager hands out leads."
      >
        <Button variant="primary" size="lg" onClick={onRefreshQueue}>
          Check for leads
        </Button>
      </ListMessage>
    );
  }

  const copyToClipboard = (text: string, fieldName: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    toast.success(`${fieldName} copied`);
    setTimeout(() => {
      setCopiedField(null);
    }, 1500);
  };

  const handleDial = () => {
    if (!lead.phone) return;
    navigator.clipboard.writeText(lead.phone);
    setCallingStartTime(Date.now());
    toast.success(`${lead.phone} copied. Call timer started.`);
  };

  const handleEndCall = () => {
    setCallingStartTime(null);
    toast.info('Call timer stopped');
  };

  const handleSelectDisposition = (disp: string) => {
    if (selectedDisposition === disp) {
      setSelectedDisposition(null);
    } else {
      setSelectedDisposition(disp);
    }
  };

  const handleSaveFleetData = async () => {
    try {
      setIsSavingData(true);
      await leadService.updateLead(lead.id, {
        companyName: editFormData.companyName.trim() || undefined,
        phone: editFormData.phone.trim() || undefined,
        altPhone: editFormData.altPhone.trim() || null,
        email: editFormData.email.trim() || null,
        poaEmail: editFormData.poaEmail.trim() || null,
        fleetManager: editFormData.fleetManager.trim() || null,
        ceoOwnerName: editFormData.ceoOwnerName.trim() || null,
        address: editFormData.address.trim() || null,
        website: editFormData.website.trim() || null,
        numberOfUnits: editFormData.numberOfUnits ? parseInt(editFormData.numberOfUnits, 10) : null,
        vehicleTypes: editFormData.vehicleTypes.trim() || null,
        commonTireSizes: editFormData.tireSizes.trim() || null,
      });

      await queryClient.invalidateQueries({ queryKey: ['leads'] });
      await queryClient.invalidateQueries({ queryKey: ['agent-queue'] });
      toast.success('Lead details saved');
      setIsEditingData(false);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'Could not save the lead details. Try again.');
    } finally {
      setIsSavingData(false);
    }
  };

  const handleCommitDisposition = () => {
    if (!selectedDisposition) return;

    let timerPrefix = '';
    if (callingStartTime) {
      const elapsed = Math.max(1, Math.floor((Date.now() - callingStartTime) / 1000));
      const m = Math.floor(elapsed / 60);
      const s = elapsed % 60;
      timerPrefix = `[Call Duration: ${m}m ${s}s | Dialed: ${lead.phone}] `;
      setCallingStartTime(null);
    }

    const finalNotes = timerPrefix + (notes.trim() ? notes.trim() : '');

    if (selectedDisposition === 'CALLBACK') {
      if (!callbackDate) {
        toast.error('Choose a date and time for the callback');
        return;
      }
      const tz = callbackTimezone || resolveLeadTimezone(lead);
      onDisposition({
        id: lead.id,
        disposition: 'CALLBACK',
        notes: finalNotes || undefined,
        callbackDate,
        callbackDay: callbackDay || undefined,
        callbackTime: callbackTime || undefined,
        callbackTimezone: tz,
        callbackData: {
          callbackDate,
          callbackDay: callbackDay || undefined,
          callbackTime: callbackTime || undefined,
          callbackTimezone: tz,
        },
      });
      setSelectedDisposition(null);
      setNotes('');
      return;
    }

    onDisposition({
      id: lead.id,
      disposition: selectedDisposition,
      notes: finalNotes || undefined,
    });
    setSelectedDisposition(null);
    setNotes('');
  };

  const attempts = Number(lead.callAttemptsCount || 0);
  const isCalling = callingStartTime !== null;
  const importedNotes = parseLeadNotes(lead.notes);
  const contact = lead.contactPerson || lead.fleetManager;
  const tireSizes = Array.isArray(lead.tireSizes) ? lead.tireSizes.join(', ') : lead.commonTireSizes || lead.tireSizes;
  const vehicleTypes = Array.isArray(lead.vehicleTypes) ? lead.vehicleTypes.join(', ') : lead.vehicleTypes;
  const timer = [Math.floor(callElapsedSeconds / 60), callElapsedSeconds % 60].map((n) => String(n).padStart(2, '0')).join(':');

  const copyButton = (text: string | null | undefined, name: string) =>
    text && (
      <Button
        variant="ghost"
        size="icon"
        title={`Copy ${name.toLowerCase()}`}
        aria-label={`Copy ${name.toLowerCase()}`}
        onClick={() => copyToClipboard(String(text), name)}
      >
        {copiedField === name ? <Check className="size-4" /> : <Copy className="size-4" />}
      </Button>
    );

  const details: { name: string; value?: string | null; shown?: ReactNode; copy?: string }[] = [
    { name: 'Other phone', value: lead.altPhone },
    { name: 'Email', value: lead.email },
    { name: 'Billing (POA) email', value: lead.poaEmail },
    { name: 'Fleet manager', value: lead.fleetManager || lead.contactPerson },
    { name: 'Owner', value: lead.ceoOwnerName },
    { name: 'Fleet size', value: lead.numberOfUnits ? plural(lead.numberOfUnits, 'unit') : null, copy: String(lead.numberOfUnits) },
    { name: 'Vehicle types', value: vehicleTypes },
    { name: 'Tire sizes', value: tireSizes },
    { name: 'Address', value: lead.address },
    {
      name: 'Website',
      value: lead.website,
      shown: lead.website && (
        <a
          href={websiteUrl(lead.website)}
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-2 hover:text-slate-600"
        >
          {lead.website}
        </a>
      ),
    },
  ];

  return (
    <div className="@container">
      <header className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4 border-b border-slate-200 px-4 py-4 sm:px-5">
        <div className="min-w-0">
          <div className="flex items-start gap-1">
            <h2 className="min-w-0 break-words text-xl font-semibold leading-8 text-slate-900">{cleanText(lead.companyName)}</h2>
            {copyButton(lead.companyName, 'Company name')}
          </div>
          <p className="text-[13px] leading-5 text-slate-600">
            {contact ? <span className="font-medium text-slate-900">{contact}</span> : 'No contact name'}
            {lead.numberOfUnits ? ` · ${plural(lead.numberOfUnits, 'unit')}` : ''} · Attempt {attempts + 1} of 3
          </p>
        </div>

        <div className="flex w-full flex-wrap items-center gap-x-4 gap-y-3 sm:w-auto">
          <div className="flex items-center gap-1">
            <p className="text-2xl font-semibold leading-8 tracking-tight tabular-nums text-slate-900">
              {lead.phone || 'No phone number'}
            </p>
            {copyButton(lead.phone, 'Phone number')}
          </div>
          {isCalling ? (
            <div className="flex flex-1 items-center gap-3 sm:flex-none">
              <span role="timer" className="text-sm font-medium tabular-nums text-slate-900">
                On call {timer}
              </span>
              <Button size="lg" className="flex-1 sm:flex-none" title="Stops the call timer" onClick={handleEndCall}>
                End call
              </Button>
            </div>
          ) : (
            <Button
              variant={selectedDisposition || isEditingData ? 'secondary' : 'primary'}
              size="lg"
              className="flex-1 sm:flex-none"
              title="Copies the number and starts the call timer"
              onClick={handleDial}
            >
              <Phone size={16} />
              <span>Call</span>
            </Button>
          )}
        </div>
      </header>

      <div className="@min-[52rem]:grid @min-[52rem]:grid-cols-[minmax(0,1fr)_24rem] @min-[52rem]:grid-rows-[auto_1fr]">
        <div>
          {importedNotes.length > 0 && (
            <section className="border-b border-slate-200 px-4 py-4 sm:px-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[15px] font-semibold leading-6 text-slate-900">Notes on this lead</h3>
                {copyButton(lead.notes, 'Notes')}
              </div>
              <dl className="mt-1 max-h-60 space-y-1.5 overflow-y-auto text-[13px] leading-5">
                {importedNotes.map((item, idx) => (
                  <div key={idx} className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-x-3">
                    <dt className="break-words text-slate-500">{item.key}</dt>
                    <dd className="whitespace-pre-wrap break-words text-slate-900">{item.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </div>

        <section className="space-y-4 border-b border-slate-200 px-4 py-4 sm:px-5 @min-[52rem]:row-span-2 @min-[52rem]:border-b-0 @min-[52rem]:border-l">
          <div>
            <label htmlFor={`${id}-notes`} className="mb-1 block text-[15px] font-semibold leading-6 text-slate-900">
              Call notes
            </label>
            <Textarea
              id={`${id}-notes`}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="What was said, what the fleet needs"
              rows={3}
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <h3 className="text-[15px] font-semibold leading-6 text-slate-900">Outcome</h3>
              <Button
                variant="ghost"
                size="sm"
                title="Opens the form with a reason for disqualifying"
                onClick={() => onOpenDispositionModal(lead)}
              >
                Full form
              </Button>
            </div>
            <OutcomeButtons
              options={CALL_OUTCOMES}
              value={selectedDisposition}
              onSelect={handleSelectDisposition}
              disabled={isSubmitting}
            />
          </div>

          {selectedDisposition === 'CALLBACK' && (
            <div className="border-t border-slate-200 pt-4">
              <h3 className="mb-3 text-[15px] font-semibold leading-6 text-slate-900">When to call back</h3>
              <CallbackFields
                lead={lead}
                slot={callback}
                onSlotChange={setCallback}
                timezone={callbackTimezone}
                onTimezoneChange={setCallbackTimezone}
                canEditDay
              />
            </div>
          )}

          <Button
            variant={selectedDisposition && !isEditingData ? 'primary' : 'secondary'}
            size="lg"
            className="w-full"
            disabled={isSubmitting || !selectedDisposition}
            onClick={handleCommitDisposition}
          >
            {isSubmitting
              ? 'Saving...'
              : selectedDisposition
                ? `Save outcome: ${outcomeLabel(selectedDisposition)}`
                : 'Choose an outcome to save'}
          </Button>
        </section>

        <div className="divide-y divide-slate-200">
          <section className="px-4 py-4 sm:px-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[15px] font-semibold leading-6 text-slate-900">Lead details</h3>
              {!isEditingData && (
                <Button size="sm" className="max-sm:min-h-11" onClick={() => setIsEditingData(true)}>
                  Edit
                </Button>
              )}
            </div>
            {isEditingData ? (
              <LeadDetailsForm
                values={editFormData}
                onChange={setEditFormData}
                onSave={handleSaveFleetData}
                onCancel={() => setIsEditingData(false)}
                isSaving={isSavingData}
              />
            ) : (
              <dl className="mt-1 text-[13px] leading-5">
                {details.map(({ name, value, shown, copy }) => (
                  <div key={name} className="grid min-h-8 grid-cols-[7.5rem_minmax(0,1fr)_auto] items-center gap-x-3">
                    <dt className="text-slate-500">{name}</dt>
                    <dd className="break-words py-1.5 text-slate-900">
                      {shown || value || <span className="text-slate-500">Not recorded</span>}
                    </dd>
                    <dd>{copyButton(value && (copy ?? value), name)}</dd>
                  </div>
                ))}
              </dl>
            )}
          </section>

          {hitHistory.length > 0 && (
            <section className="px-4 py-4 sm:px-5">
              <h3 className="text-[15px] font-semibold leading-6 text-slate-900">
                Earlier calls <span className="ml-1 font-medium tabular-nums text-slate-500">{hitHistory.length}</span>
              </h3>
              <ul className="mt-1 max-h-60 divide-y divide-slate-100 overflow-y-auto text-[13px] leading-5">
                {hitHistory.map((hit: any, idx: number) => (
                  <li key={idx} className="py-2.5">
                    <p className="font-medium text-slate-900">{hit.disposition ? outcomeLabel(hit.disposition) : 'Called'}</p>
                    <p className="text-xs leading-4.5 text-slate-500">
                      {[`Pass ${hit.pass || idx + 1}`, hit.vaName, hit.timestamp && formatDate(hit.timestamp)]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                    {hit.notes && <p className="mt-0.5 whitespace-pre-wrap break-words text-slate-700">{hit.notes}</p>}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
