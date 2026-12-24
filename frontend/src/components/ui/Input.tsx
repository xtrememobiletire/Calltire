import type { ComponentProps } from 'react';
import { cn } from '../../utils/cn';

export default function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input className={cn('input-base', className)} {...props} />;
}
