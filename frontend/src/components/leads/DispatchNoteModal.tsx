import { useId, useState } from 'react';
import type { Lead } from '../../services/leadService';
import { cleanText } from '../../utils/displayFormatters';
import Button from '../ui/Button';
import Dialog from '../ui/Dialog';
import Textarea from '../ui/Textarea';

interface DispatchNoteModalProps {
  lead: Lead;
  initialText: string;
  onClose: () => void;
  onSubmit: (params: { id: string; dispatcherNotes: string }) => void;
  isPending: boolean;
}

export default function DispatchNoteModal({ lead, initialText, onClose, onSubmit, isPending }: DispatchNoteModalProps) {
  const id = useId();
  const [text, setText] = useState(initialText);

  return (
    <Dialog
      title="Dispatch note"
      description={cleanText(lead.companyName)}
      onClose={onClose}
      closeOnBackdrop
      className="max-w-md"
    >
      <div className="px-4 py-4 sm:px-5">
        <label htmlFor={id} className="mb-1 block text-[13px] font-medium text-slate-700">
          Can we serve this fleet? Coverage, tires, access and limits
        </label>
        <Textarea
          id={id}
          rows={5}
          placeholder="For example: needs 22.5 drive tires, dock access after 4 PM"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </div>
      <div className="flex justify-end gap-2 border-t border-slate-200 px-4 py-3 sm:px-5">
        <Button onClick={onClose} className="max-sm:min-h-11">
          Cancel
        </Button>
        <Button
          variant="primary"
          className="max-sm:min-h-11"
          disabled={isPending}
          onClick={() => onSubmit({ id: lead.id, dispatcherNotes: text })}
        >
          {isPending ? 'Saving...' : 'Save note'}
        </Button>
      </div>
    </Dialog>
  );
}
