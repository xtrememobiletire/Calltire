import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { leadService } from '../../services/leadService';
import Button from '../ui/Button';
import Dialog from '../ui/Dialog';
import { plural } from './leadDisplay';

interface ReviveBatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  batch: any;
  onSuccess?: () => void;
}

export default function ReviveBatchModal({
  isOpen,
  onClose,
  batch,
  onSuccess,
}: ReviveBatchModalProps) {
  const queryClient = useQueryClient();
  const [includeSoftDisqualified, setIncludeSoftDisqualified] = useState(true);
  const [includeUnworked, setIncludeUnworked] = useState(true);
  const [includeOverdueCallbacks, setIncludeOverdueCallbacks] = useState(false);
  const [includeWrongNumbers, setIncludeWrongNumbers] = useState(false);
  const [forceRevive, setForceRevive] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !batch) return null;

  const currentPass = Number(batch.currentPass || 1);
  const maxPasses = Number(batch.maxPasses || 4);
  const nextPass = currentPass + 1;
  const isMaxReached = currentPass >= maxPasses;

  const handleRevive = async () => {
    if (isMaxReached && !forceRevive) {
      toast.error('This batch has used all its passes. Tick the box to allow one more.');
      return;
    }

    if (!includeSoftDisqualified && !includeUnworked && !includeOverdueCallbacks && !includeWrongNumbers) {
      toast.error('Choose at least one group of leads');
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await leadService.reviveBatch(batch.id, {
        includeSoftDisqualified,
        includeUnworked,
        includeOverdueCallbacks,
        includeWrongNumbers,
        forceRevive,
      });

      toast.success(
        `Pass ${res?.currentPass || nextPass} started. ${plural(res?.revivedCount || 0, 'lead')} back in the queue.`
      );

      await queryClient.invalidateQueries({ queryKey: ['management-batches'] });
      await queryClient.invalidateQueries({ queryKey: ['available-batches-va'] });
      await queryClient.invalidateQueries({ queryKey: ['agent-queue'] });
      await queryClient.invalidateQueries({ queryKey: ['leads'] });
      await queryClient.invalidateQueries({ queryKey: ['lead-batches'] });
      await queryClient.invalidateQueries({ queryKey: ['batches'] });
      await queryClient.invalidateQueries({ queryKey: ['lead-stats'] });

      onSuccess?.();
      onClose();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'Could not start the new pass. Try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const groups = [
    {
      label: 'Could not be reached',
      note: 'No answer, voicemail or dead line, already disqualified',
      checked: includeSoftDisqualified,
      onChange: setIncludeSoftDisqualified,
    },
    {
      label: 'Still open',
      note: 'Not called yet, or no answer so far',
      checked: includeUnworked,
      onChange: setIncludeUnworked,
    },
    {
      label: 'Overdue callbacks',
      note: 'The callback time has passed',
      checked: includeOverdueCallbacks,
      onChange: setIncludeOverdueCallbacks,
    },
    {
      label: 'Wrong numbers',
      note: 'To try another number for the company',
      checked: includeWrongNumbers,
      onChange: setIncludeWrongNumbers,
    },
  ];

  return (
    <Dialog title="Start a new pass" description={batch.batchName} onClose={onClose} busy={isSubmitting} className="max-w-md">
      <div className="space-y-4 px-4 py-4 sm:px-5">
        <p className="text-[13px] leading-5 text-slate-600">
          This batch is on pass {currentPass} of {maxPasses}. A new pass puts the leads you choose back in the calling queue.
        </p>

        <fieldset>
          <legend className="text-[15px] font-semibold leading-6 text-slate-900">Leads to call again</legend>
          <div className="mt-1 divide-y divide-slate-100">
            {groups.map(({ label, note, checked, onChange }) => (
              <label key={label} className="flex min-h-11 cursor-pointer items-start gap-3 py-2.5">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => onChange(e.target.checked)}
                  className="mt-0.5 size-4 shrink-0"
                />
                <span>
                  <span className="block text-[13px] font-medium leading-5 text-slate-900">{label}</span>
                  <span className="block text-xs leading-4.5 text-slate-500">{note}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        {isMaxReached && (
          <div className="border-t border-slate-200 pt-4">
            <p className="text-[13px] font-medium leading-5 text-red-700">
              All {maxPasses} passes are used. An admin or general manager must allow another one.
            </p>
            <label className="mt-1 flex min-h-11 cursor-pointer items-center gap-3 text-[13px] text-slate-900">
              <input
                type="checkbox"
                checked={forceRevive}
                onChange={(e) => setForceRevive(e.target.checked)}
                className="size-4 shrink-0"
              />
              Allow pass {nextPass} as admin or general manager
            </label>
          </div>
        )}
      </div>

      <div className="flex justify-end gap-2 border-t border-slate-200 px-4 py-3 sm:px-5">
        <Button onClick={onClose} disabled={isSubmitting} className="max-sm:min-h-11">
          Cancel
        </Button>
        <Button
          variant="primary"
          className="max-sm:min-h-11"
          disabled={isSubmitting || (isMaxReached && !forceRevive)}
          onClick={handleRevive}
        >
          {isSubmitting ? 'Starting...' : `Start pass ${nextPass}`}
        </Button>
      </div>
    </Dialog>
  );
}
