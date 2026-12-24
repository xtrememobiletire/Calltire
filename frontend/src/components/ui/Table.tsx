import type { ComponentProps } from 'react';
import { cn } from '../../utils/cn';

interface TableProps extends ComponentProps<'table'> {
  /** Draws the border and background. Leave off when the table already sits inside a card. */
  framed?: boolean;
}

/** Scrolls sideways inside its own box when the columns do not fit. */
export function Table({ framed = false, className, ...props }: TableProps) {
  return (
    <div className={framed ? 'table-container' : 'w-full overflow-x-auto'}>
      <table className={cn('w-full border-collapse text-left', className)} {...props} />
    </div>
  );
}

export function Th({ className, ...props }: ComponentProps<'th'>) {
  return <th className={cn('table-th', className)} {...props} />;
}

export function Td({ className, ...props }: ComponentProps<'td'>) {
  return <td className={cn('table-td', className)} {...props} />;
}
