import { cn } from '../../utils/cn';

export interface TabItem<T extends string> {
  id: T;
  label: string;
  /** Shown after the label. Leave out while unknown. */
  count?: number;
}

interface TabsProps<T extends string> {
  items: readonly TabItem<T>[];
  value: T;
  onChange: (id: T) => void;
  className?: string;
}

/** Underlined view switch. Sits on the top edge of a surface and scrolls sideways when the labels do not fit. */
export default function Tabs<T extends string>({ items, value, onChange, className }: TabsProps<T>) {
  return (
    <div
      className={cn(
        'overflow-x-auto overflow-y-hidden border-b border-slate-200 px-2 [scrollbar-width:none] sm:px-3',
        className
      )}
    >
      <div className="flex w-max gap-1">
        {items.map(({ id, label, count }) => {
          const isCurrent = id === value;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={isCurrent}
              onClick={() => onChange(id)}
              className={cn(
                'flex min-h-12 cursor-pointer items-center gap-2 whitespace-nowrap border-b-2 px-2 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-slate-900',
                isCurrent
                  ? 'border-slate-900 text-slate-900'
                  : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900'
              )}
            >
              {label}
              {count !== undefined && <span className="tabular-nums text-slate-500">{count}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
