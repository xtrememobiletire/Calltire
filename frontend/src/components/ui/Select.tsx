import type { ComponentProps } from 'react';
import { cn } from '../../utils/cn';

export default function Select({ className, ...props }: ComponentProps<'select'>) {
  return <select className={cn('select-base', className)} {...props} />;
}
