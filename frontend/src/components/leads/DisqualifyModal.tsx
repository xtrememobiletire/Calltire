import { useId, useState } from 'react';
import type { DisqualificationReason, Lead } from '../../services/leadService';
import { cleanText } from '../../utils/displayFormatters';
import Button from '../ui/Button';
import Dialog from '../ui/Dialog';
import Select from '../ui/Select';
import Textarea from '../ui/Textarea';
import { DISQUALIFY_REASONS } from './leadDisplay';

interface DisqualifyModalProps {
  lead: Lead;
  initialReason: DisqualificationReason;
  onClose: () => void;
  onSubmit: (params: { id: string; reason: DisqualificationReason; notes: string }) => void;
  isPending: boolean;
}

export default function DisqualifyModal({ lead, initialReason, onClose, onSubmit, isPending }: DisqualifyModalProps) {
  const id = useId();
  const [reason, setReason] = useState(initialReason);
  const [notes, setNotes] = useState('');

  return (
    <Dialog
      title="Disqualify lead"
      description={cleanText(lead.companyName)}
      onClose={onClose}
      closeOnBackdrop
      className="max-w-md"
    >
      <div className="space-y-4 px-4 py-4 sm:px-5">
        <div>
          <label htmlFor={`${id}-reason`} className="mb-1 block text-[13px] font-medium text-slate-700">
            Reason
          </label>
          <Select id={`${id}-reason`} value={reason} onChange={(e) => setReason(e.target.value as DisqualificationReason)}>
            {DISQUALIFY_REASONS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <label htmlFor={`${id}-notes`} className="mb-1 block text-[13px] font-medium text-slate-700">
            Notes
          </label>
          <Textarea
            id={`${id}-notes`}
            rows={3}
            placeholder="What the customer said"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
      </div>
      <div className="flex justify-end gap-2 border-t border-slate-200 px-4 py-3 sm:px-5">
        <Button onClick={onClose} className="max-sm:min-h-11">
          Cancel
        </Button>
        <Button
          variant="primary"
          className="max-sm:min-h-11"
          disabled={isPending}
          onClick={() => onSubmit({ id: lead.id, reason, notes })}
        >
          {isPending ? 'Saving...' : 'Disqualify lead'}
        </Button>
      </div>
    </Dialog>
  );
}
