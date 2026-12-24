import { useId } from 'react';
import { REGIONS } from '../../constants/regions';
import ChoiceButton from './ChoiceButton';

export type SupportedCountry = 'CA' | 'US' | 'UK';

interface CountrySiloSelectorProps {
  country: SupportedCountry;
  onChange: (country: SupportedCountry) => void;
  stepNumber?: number | string;
  label?: string;
  subtitle?: string;
  className?: string;
}

/** Region of a job or account. It decides the currency, tax and phone format. */
export default function CountrySiloSelector({
  country,
  onChange,
  stepNumber,
  label = 'Region',
  subtitle,
  className = '',
}: CountrySiloSelectorProps) {
  const labelId = useId();

  return (
    <div role="group" aria-labelledby={labelId} className={className}>
      <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-3 text-xs">
        <span id={labelId} className="font-medium text-slate-700">
          {stepNumber !== undefined && `${stepNumber}. `}
          {label}
        </span>
        {subtitle && <span className="text-slate-500">{subtitle}</span>}
      </div>
      <div className="grid grid-cols-3 gap-2">
        {Object.values(REGIONS).map(({ code, name, currency }) => (
          <ChoiceButton
            key={code}
            selected={country === code}
            onClick={() => onChange(code)}
            className="flex-wrap gap-x-1.5 gap-y-0 whitespace-normal px-2"
          >
            {name}
            <span className="text-xs font-normal text-slate-500">{currency}</span>
          </ChoiceButton>
        ))}
      </div>
    </div>
  );
}
