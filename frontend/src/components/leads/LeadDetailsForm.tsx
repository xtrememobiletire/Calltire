import { useId } from 'react';
import { cn } from '../../utils/cn';
import Button from '../ui/Button';
import Input from '../ui/Input';
import type { LeadDetails } from './leadDisplay';

const FIELDS: { name: keyof LeadDetails; label: string; type?: string; placeholder?: string; wide?: boolean }[] = [
  { name: 'companyName', label: 'Company', wide: true },
  { name: 'phone', label: 'Phone' },
  { name: 'altPhone', label: 'Other phone' },
  { name: 'email', label: 'Email', type: 'email' },
  { name: 'poaEmail', label: 'Billing (POA) email', type: 'email' },
  { name: 'fleetManager', label: 'Fleet manager' },
  { name: 'ceoOwnerName', label: 'Owner' },
  { name: 'numberOfUnits', label: 'Number of units', type: 'number' },
  { name: 'website', label: 'Website' },
  { name: 'address', label: 'Address', wide: true },
  { name: 'vehicleTypes', label: 'Vehicle types', placeholder: 'Box trucks, semis, vans' },
  { name: 'tireSizes', label: 'Tire sizes', placeholder: '11R22.5, 295/75R22.5' },
];

interface LeadDetailsFormProps {
  values: LeadDetails;
  onChange: (values: LeadDetails) => void;
  onSave: () => void;
  onCancel: () => void;
  isSaving: boolean;
}

export default function LeadDetailsForm({ values, onChange, onSave, onCancel, isSaving }: LeadDetailsFormProps) {
  const id = useId();

  return (
    <div className="mt-3">
      <div className="grid gap-3 sm:grid-cols-2">
        {FIELDS.map(({ name, label, type = 'text', placeholder, wide }) => (
          <div key={name} className={cn(wide && 'sm:col-span-2')}>
            <label htmlFor={`${id}-${name}`} className="mb-1 block text-[13px] font-medium text-slate-700">
              {label}
            </label>
            <Input
              id={`${id}-${name}`}
              type={type}
              min={type === 'number' ? 0 : undefined}
              placeholder={placeholder}
              value={values[name]}
              onChange={(e) => onChange({ ...values, [name]: e.target.value })}
            />
          </div>
        ))}
      </div>
      <div className="mt-4 flex justify-end gap-2">
        <Button className="max-sm:min-h-11" onClick={onCancel}>
          Cancel
        </Button>
        <Button variant="primary" className="max-sm:min-h-11" disabled={isSaving} onClick={onSave}>
          {isSaving ? 'Saving...' : 'Save details'}
        </Button>
      </div>
    </div>
  );
}
