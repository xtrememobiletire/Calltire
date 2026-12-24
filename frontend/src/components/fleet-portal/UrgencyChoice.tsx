import { useId } from 'react';

export type Urgency = 'URGENT' | 'STANDARD' | 'FUTURE';

const OPTIONS: { id: Urgency; label: string }[] = [
  { id: 'URGENT', label: 'Urgent' },
  { id: 'STANDARD', label: 'Standard' },
  { id: 'FUTURE', label: 'Scheduled' },
];

interface UrgencyChoiceProps {
  value: Urgency;
  onChange: (urgency: Urgency) => void;
  hints: Record<Urgency, string>;
}

export default function UrgencyChoice({ value, onChange, hints }: UrgencyChoiceProps) {
  const name = useId();
  return (
    <fieldset>
      <legend className="sr-only">How soon do you need us?</legend>
      <div className="grid gap-2 sm:grid-cols-3">
        {OPTIONS.map(({ id, label }) => (
          <label
            key={id}
            className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-300 px-3 py-2.5 transition-colors hover:bg-slate-50 has-checked:border-slate-900 has-checked:ring-1 has-checked:ring-slate-900 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-slate-900"
          >
            <input
              type="radio"
              name={name}
              checked={value === id}
              onChange={() => onChange(id)}
              className="mt-0.5 size-4 shrink-0 outline-none"
            />
            <span>
              <span className="block text-sm font-medium leading-5 text-slate-900">{label}</span>
              <span className="block text-xs leading-4.5 text-slate-500">{hints[id]}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
