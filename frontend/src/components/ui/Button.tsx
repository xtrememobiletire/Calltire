import type { ComponentProps } from 'react';
import { cn } from '../../utils/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

interface ButtonProps extends ComponentProps<'button'> {
  /** primary: the one main action of a screen or dialog. danger: a destructive side action. */
  variant?: ButtonVariant;
  /** lg is for full-width and touch actions. icon is a square button and needs a title or aria-label. */
  size?: ButtonSize;
}

/** Defaults to type="button". Pass type="submit" to submit a form. */
export default function Button({
  variant = 'secondary',
  size = 'md',
  type = 'button',
  className,
  ...props
}: ButtonProps) {
  return <button type={type} className={cn(`btn-${variant}`, `btn-${size}`, className)} {...props} />;
}
