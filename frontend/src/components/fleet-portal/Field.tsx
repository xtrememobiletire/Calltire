import { useId, type ReactNode } from 'react';

interface FieldProps {
  label: string;
  /** Sits on the label line, right-aligned. */
  action?: ReactNode;
  className?: string;
  /** Receives the id that ties the input to its label. */
  children: (id: string) => ReactNode;
}

export default function Field({ label, action, className, children }: FieldProps) {
  const id = useId();
  return (
    <div className={className}>
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-xs font-medium text-slate-700">
          {label}
        </label>
        {action}
      </div>
      {children(id)}
    </div>
  );
}
