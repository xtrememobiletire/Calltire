import { useId } from 'react';
import { Loader2 } from 'lucide-react';
import { formatAsYouType, validateAndNormalizePhone } from '../../utils/phone';
import { cn } from '../../utils/cn';
import Input from '../ui/Input';

interface PhoneInputFieldProps {
  value: string;
  onChange: (formattedValue: string) => void;
  countryCode?: string; // 'CA' | 'US' | 'UK'
  label?: string;
  stepNumber?: number | string;
  required?: boolean;
  placeholder?: string;
  isSearching?: boolean;
  autoFocus?: boolean;
  disabled?: boolean;
  showVerifiedBadge?: boolean;
  className?: string;
}

export default function PhoneInputField({
  value,
  onChange,
  countryCode = 'CA',
  label = 'Phone number',
  stepNumber,
  required = true,
  placeholder,
  isSearching = false,
  autoFocus = false,
  disabled = false,
  showVerifiedBadge = true,
  className = '',
}: PhoneInputFieldProps) {
  const id = useId();
  const messageId = `${id}-message`;
  const normCountry = (countryCode || 'CA').toUpperCase();
  const prefix = normCountry === 'UK' ? '+44' : '+1';
  const defaultPlaceholder = normCountry === 'UK' ? '7123 456789' : '(416) 555-0199';

  const validation = value ? validateAndNormalizePhone(value, normCountry) : null;
  const isError = Boolean(validation && !validation.isValid);
  const isValid = Boolean(validation?.isValid);

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-xs font-medium text-slate-700">
        {stepNumber !== undefined && `${stepNumber}. `}
        {label}
        {required && <span className="text-red-600"> *</span>}
      </label>

      <div className="relative flex">
        <span className="inline-flex shrink-0 select-none items-center rounded-l-lg border border-r-0 border-slate-300 bg-slate-50 px-3 text-sm tabular-nums text-slate-600">
          {prefix}
        </span>
        <Input
          id={id}
          type="tel"
          value={value}
          onChange={(e) => onChange(formatAsYouType(e.target.value, normCountry))}
          placeholder={placeholder || defaultPlaceholder}
          required={required}
          autoFocus={autoFocus}
          disabled={disabled}
          aria-invalid={isError || undefined}
          aria-describedby={isError || (isValid && showVerifiedBadge) ? messageId : undefined}
          className={cn('min-w-0 rounded-l-none tabular-nums', isSearching && 'pr-9')}
        />
        {isSearching && (
          <span role="status" aria-label="Looking up this number" className="absolute right-3 top-1/2 -translate-y-1/2">
            <Loader2 className="size-4 animate-spin text-slate-500" />
          </span>
        )}
      </div>

      {isError && validation?.error && (
        <p id={messageId} className="mt-1 text-xs text-red-700">
          {validation.error}
        </p>
      )}
      {isValid && showVerifiedBadge && (
        <p id={messageId} className="mt-1 text-xs tabular-nums text-slate-500">
          Valid number: {validation?.normalized}
        </p>
      )}
    </div>
  );
}
