import { Check } from 'lucide-react';
import { cn } from '../../utils/cn';
import type { OutcomeOption } from './leadDisplay';

interface OutcomeButtonsProps {
  options: OutcomeOption[];
  value: string | null;
  onSelect: (value: string) => void;
  disabled?: boolean;
}

/** Call outcomes, all with the same weight. */
export default function OutcomeButtons({ options, value, onSelect, disabled }: OutcomeButtonsProps) {
  return (
    <div role="group" aria-label="Call outcome" className="grid grid-cols-2 gap-2">
      {options.map((option) => {
        const isSelected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isSelected}
            title={option.title}
            disabled={disabled}
            onClick={() => onSelect(option.value)}
            className={cn(
              'flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-[13px] font-medium leading-5 text-slate-900 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 disabled:cursor-not-allowed disabled:opacity-50',
              isSelected
                ? 'border-slate-900 bg-slate-50 ring-1 ring-slate-900'
                : 'border-slate-300 bg-white hover:border-slate-400 hover:bg-slate-50'
            )}
          >
            {option.label}
            {isSelected && <Check className="size-4 shrink-0" />}
          </button>
        );
      })}
    </div>
  );
}
