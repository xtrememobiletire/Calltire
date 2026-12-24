import { useEffect, useId, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { resolveLeadTimezone, zonedWallTimeToUtc } from '../../utils/date';
import { cleanText } from '../../utils/displayFormatters';
import Button from '../ui/Button';
import Dialog from '../ui/Dialog';
import Select from '../ui/Select';
import Textarea from '../ui/Textarea';
import CallbackFields from './CallbackFields';
import OutcomeButtons from './OutcomeButtons';
import { CALL_OUTCOMES, DISQUALIFY_REASONS, NO_CALLBACK } from './leadDisplay';

const MANAGER_OUTCOMES = [...CALL_OUTCOMES, { value: 'CONVERTED', label: 'Deal won' }];
const REASONS = DISQUALIFY_REASONS.filter(
  ([value]) => value !== 'NO_COMMERCIAL_FLEET' && value !== 'CREDIT_TERMS_REJECTED'
);

interface DispositionModalProps {
  lead: any | null;
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (params: {
    id: string;
    disposition: string;
    notes?: string;
    callbackData?: {
      callbackDate?: string;
      callbackDay?: string;
      callbackTime?: string;
      callbackTimezone?: string;
      disqualificationReason?: string;
    };
  }) => void;
  isPending: boolean;
}

export default function DispositionModal({
  lead,
  isOpen,
  onClose,
  onSubmit,
  isPending,
}: DispositionModalProps) {
  const id = useId();
  const { user } = useAuth();
  const canConvert = user?.role === 'ADMIN' || user?.role === 'GENERAL_MANAGER';
  const [selectedDisposition, setSelectedDisposition] = useState<string>('INTERESTED');
  const [dispositionNotes, setDispositionNotes] = useState('');
  const [callback, setCallback] = useState(NO_CALLBACK);
  const { date: callbackDate, day: callbackDay, time: callbackTime } = callback;
  const [callbackTimezone, setCallbackTimezone] = useState('America/Toronto');
  const [dispositionReason, setDispositionReason] = useState('NOT_INTERESTED');

  useEffect(() => {
    if (lead) {
      setSelectedDisposition('INTERESTED');
      setDispositionNotes('');
      setCallback(NO_CALLBACK);
      setCallbackTimezone(resolveLeadTimezone(lead));
      setDispositionReason('NOT_INTERESTED');
    }
  }, [lead]);

  if (!isOpen || !lead) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedDisposition) return;

    if (selectedDisposition === 'CALLBACK') {
      if (!callbackDate || !callbackTime) {
        toast.error('Choose a date and time for the callback');
        return;
      }
      try {
        const timeParts = callbackTime.match(/(\d{1,2}):(\d{2})/);
        let hour = timeParts ? parseInt(timeParts[1], 10) : 0;
        const minute = timeParts ? parseInt(timeParts[2], 10) : 0;
        if (/pm/i.test(callbackTime) && hour < 12) hour += 12;
        if (/am/i.test(callbackTime) && hour === 12) hour = 0;
        const tz = callbackTimezone || resolveLeadTimezone(lead);
        const utcDate = zonedWallTimeToUtc(callbackDate, hour, minute, tz);
        if (utcDate.getTime() <= Date.now()) {
          toast.error('The callback time has passed. Choose a later one.');
          return;
        }
      } catch {
        toast.error('The callback date or time is not valid. Check both fields.');
        return;
      }
    }

    onSubmit({
      id: lead.id,
      disposition: selectedDisposition,
      notes: dispositionNotes,
      callbackData: {
        callbackDate: callbackDate || undefined,
        callbackDay: callbackDay || undefined,
        callbackTime: callbackTime || undefined,
        callbackTimezone: callbackTimezone || undefined,
        disqualificationReason: ['NOT_INTERESTED', 'WRONG_NUMBER'].includes(selectedDisposition)
          ? dispositionReason
          : undefined,
      },
    });
  };

  return (
    <Dialog
      title="Log call outcome"
      description={[cleanText(lead.companyName), lead.contactPerson, lead.phone].filter(Boolean).join(' · ')}
      onClose={onClose}
      closeOnBackdrop
    >
      <form onSubmit={handleSubmit}>
        <div className="space-y-4 px-4 py-4 sm:px-5">
          <OutcomeButtons
            options={canConvert ? MANAGER_OUTCOMES : CALL_OUTCOMES}
            value={selectedDisposition}
            onSelect={setSelectedDisposition}
          />

          {selectedDisposition === 'CALLBACK' && (
            <section className="border-t border-slate-200 pt-4">
              <h3 className="mb-3 text-[15px] font-semibold leading-6 text-slate-900">When to call back</h3>
              <CallbackFields
                lead={lead}
                slot={callback}
                onSlotChange={setCallback}
                timezone={callbackTimezone}
                onTimezoneChange={setCallbackTimezone}
              />
            </section>
          )}

          {['NOT_INTERESTED', 'WRONG_NUMBER'].includes(selectedDisposition) && (
            <div>
              <label htmlFor={`${id}-reason`} className="mb-1 block text-[13px] font-medium text-slate-700">
                Reason for disqualifying
              </label>
              <Select id={`${id}-reason`} value={dispositionReason} onChange={(e) => setDispositionReason(e.target.value)}>
                {REASONS.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </div>
          )}

          <div>
            <label htmlFor={`${id}-notes`} className="mb-1 block text-[13px] font-medium text-slate-700">
              Call notes
            </label>
            <Textarea
              id={`${id}-notes`}
              rows={3}
              placeholder="What was said on the call"
              value={dispositionNotes}
              onChange={(e) => setDispositionNotes(e.target.value)}
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-200 px-4 py-3 sm:px-5">
          <Button onClick={onClose} className="max-sm:min-h-11">
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            className="max-sm:min-h-11"
            disabled={!selectedDisposition || isPending || (selectedDisposition === 'CALLBACK' && (!callbackDate || !callbackTime))}
          >
            {isPending ? 'Saving...' : 'Save outcome'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
