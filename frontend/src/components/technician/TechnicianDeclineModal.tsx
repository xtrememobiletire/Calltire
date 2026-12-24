import { useState } from 'react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';

interface TechnicianDeclineModalProps {
  isOpen: boolean;
  onClose: () => void;
  jobCode: string;
  isSubmitting: boolean;
  onConfirmDecline: (reason: string) => void;
}

const DECLINE_REASONS = [
  { id: 'BUSY', label: 'Busy', desc: 'I am on another job or on a break' },
  { id: 'OUT_OF_AREA', label: 'Out of my area', desc: 'The address is too far away' },
  { id: 'OTHER', label: 'Other', desc: 'I cannot take this job right now' },
];

export default function TechnicianDeclineModal({
  isOpen,
  onClose,
  jobCode,
  isSubmitting,
  onConfirmDecline,
}: TechnicianDeclineModalProps) {
  const [selectedReason, setSelectedReason] = useState<string>('BUSY');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirmDecline(selectedReason);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={isSubmitting ? () => {} : onClose}
      title={`Decline job ${jobCode}`}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <p className="text-sm text-slate-700">The job goes back to dispatch, who will send another driver.</p>

        <fieldset disabled={isSubmitting}>
          <legend className="mb-2 text-sm font-semibold text-slate-900">Why are you declining?</legend>
          <div className="space-y-2">
            {DECLINE_REASONS.map((reason) => (
              <label
                key={reason.id}
                className="flex min-h-14 cursor-pointer items-center gap-3 rounded-lg border border-slate-300 px-3 py-2 has-checked:border-slate-900 has-checked:bg-slate-50 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-slate-900"
              >
                <input
                  type="radio"
                  name="decline-reason"
                  value={reason.id}
                  checked={selectedReason === reason.id}
                  onChange={() => setSelectedReason(reason.id)}
                  className="size-5 shrink-0"
                />
                <span>
                  <span className="block text-sm font-semibold text-slate-900">{reason.label}</span>
                  <span className="block text-xs text-slate-600">{reason.desc}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid grid-cols-2 gap-2 border-t border-slate-200 pt-4">
          <Button size="lg" className="min-h-12" onClick={onClose} disabled={isSubmitting}>
            Keep job
          </Button>
          <Button type="submit" variant="primary" size="lg" className="min-h-12" disabled={isSubmitting}>
            {isSubmitting ? 'Declining…' : 'Decline job'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
