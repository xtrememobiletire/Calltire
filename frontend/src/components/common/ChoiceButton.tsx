import type { ComponentProps } from 'react';
import { cn } from '../../utils/cn';
import Button from '../ui/Button';

interface ChoiceButtonProps extends Omit<ComponentProps<typeof Button>, 'variant' | 'size'> {
  selected: boolean;
}

/** One option of a short pick list. The picked one gets a dark outline. */
export default function ChoiceButton({ selected, className, ...props }: ChoiceButtonProps) {
  return (
    <Button
      aria-pressed={selected}
      className={cn(
        'min-h-11 px-3 font-medium sm:min-h-9',
        selected && 'border-slate-900 bg-slate-50 text-slate-900 ring-1 ring-slate-900',
        className
      )}
      {...props}
    />
  );
}
