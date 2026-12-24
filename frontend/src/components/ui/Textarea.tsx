import type { ComponentProps } from 'react';
import { cn } from '../../utils/cn';

export default function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  return <textarea className={cn('textarea-base', className)} {...props} />;
}
