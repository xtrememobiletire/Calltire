import React, { useState, useRef, useEffect, useId } from 'react';
import { ArrowLeft, Check, ChevronDown, Plus, X } from 'lucide-react';
import { cn } from '../../utils/cn';
import { formatUnitLabel } from '../../utils/displayFormatters';
import Button from '../ui/Button';
import Input from '../ui/Input';

export interface DriverOption {
  id?: string;
  name: string;
  phone?: string;
  vehicleId?: string | null;
  unitNumber?: string | null;
  licensePlate?: string | null;
  vehicle?: {
    id: string;
    unitNumber: string;
    licensePlate: string;
    make?: string | null;
    model?: string | null;
    year?: number | null;
  } | null;
}

interface DriverComboboxProps {
  drivers: DriverOption[];
  selectedDriverName?: string;
  selectedDriverPhone?: string;
  onSelect: (driver: { id?: string; name: string; phone: string; vehicleId?: string; unitNumber?: string; licensePlate?: string }) => void;
  onClear?: () => void;
  label?: string;
  placeholder?: string;
  disabled?: boolean;
}

export const DriverCombobox: React.FC<DriverComboboxProps> = ({
  drivers,
  selectedDriverName = '',
  selectedDriverPhone = '',
  onSelect,
  onClear,
  label = 'Driver',
  placeholder = 'Choose a driver',
  disabled = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [isCustomMode, setIsCustomMode] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customPhone, setCustomPhone] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const labelId = useId();
  const valueId = useId();

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const filtered = drivers.filter((d) => {
    const q = query.toLowerCase().trim();
    if (!q) return true;
    return (
      d.name.toLowerCase().includes(q) ||
      (d.phone && d.phone.toLowerCase().includes(q)) ||
      (d.unitNumber && d.unitNumber.toLowerCase().includes(q)) ||
      (d.licensePlate && d.licensePlate.toLowerCase().includes(q))
    );
  });

  const handleSelectDriver = (driver: DriverOption) => {
    const assignedVehicle = driver.vehicle || null;
    onSelect({
      id: driver.id,
      name: driver.name,
      phone: driver.phone || '',
      vehicleId: driver.vehicleId || assignedVehicle?.id || undefined,
      unitNumber: driver.unitNumber || assignedVehicle?.unitNumber || undefined,
      licensePlate: driver.licensePlate || assignedVehicle?.licensePlate || undefined,
    });
    setIsOpen(false);
    setIsCustomMode(false);
    setQuery('');
  };

  const handleApplyCustom = () => {
    if (!customName.trim()) return;
    onSelect({
      name: customName.trim(),
      phone: customPhone.trim(),
    });
    setIsOpen(false);
    setIsCustomMode(false);
    setQuery('');
  };

  const hasSelection = Boolean(selectedDriverName.trim());

  return (
    <div ref={containerRef}>
      {label && (
        <p id={labelId} className="mb-1.5 text-xs font-medium text-slate-700">
          {label}
        </p>
      )}

      <div className="relative">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          disabled={disabled}
          aria-expanded={isOpen}
          aria-labelledby={label ? `${labelId} ${valueId}` : valueId}
          className="flex min-h-11 w-full cursor-pointer items-center rounded-lg border border-slate-300 bg-white py-1.5 pl-3 pr-20 text-left text-base outline-none transition-colors focus-visible:border-slate-900 focus-visible:ring-1 focus-visible:ring-slate-900 aria-expanded:border-slate-900 disabled:cursor-not-allowed disabled:bg-slate-100 sm:min-h-9 sm:text-sm"
        >
          <span id={valueId} className={cn('truncate', !hasSelection && 'text-slate-500')}>
            {hasSelection ? [selectedDriverName, selectedDriverPhone].filter(Boolean).join(' · ') : placeholder}
          </span>
        </button>
        <div className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center gap-1">
          {hasSelection && onClear && !disabled && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onClear}
              aria-label="Clear driver"
              title="Clear driver"
              className="pointer-events-auto max-sm:size-10 sm:h-7 sm:min-h-7 sm:w-7"
            >
              <X className="size-4" />
            </Button>
          )}
          <ChevronDown className="size-4 text-slate-500" />
        </div>

        {isOpen && !disabled && (
          <div className="absolute inset-x-0 z-30 mt-1 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg">
            {isCustomMode ? (
              <div className="space-y-2 p-3">
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setIsCustomMode(false)}
                    aria-label="Back to the list"
                    title="Back to the list"
                    className="-ml-2 max-sm:size-10"
                  >
                    <ArrowLeft className="size-4" />
                  </Button>
                  <p className="text-[13px] font-medium text-slate-900">Person not listed</p>
                </div>
                <Input
                  type="text"
                  aria-label="Full name"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="Full name"
                />
                <Input
                  type="tel"
                  aria-label="Phone (optional)"
                  value={customPhone}
                  onChange={(e) => setCustomPhone(e.target.value)}
                  placeholder="Phone (optional)"
                />
                <Button onClick={handleApplyCustom} disabled={!customName.trim()} className="w-full max-sm:min-h-11">
                  Use this person
                </Button>
              </div>
            ) : (
              <>
                <div className="border-b border-slate-200 p-2">
                  <Input
                    type="text"
                    autoFocus
                    aria-label="Search drivers"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Name, phone, unit or plate"
                  />
                </div>
                <div className="max-h-56 divide-y divide-slate-100 overflow-y-auto overscroll-contain">
                  {filtered.length === 0 ? (
                    <p className="px-3 py-4 text-[13px] text-slate-600">
                      {query.trim() ? `No drivers match “${query}”.` : 'No drivers on your account yet.'}
                    </p>
                  ) : (
                    filtered.map((driver) => {
                      const unit = driver.unitNumber || driver.vehicle?.unitNumber;
                      const plate = driver.licensePlate || driver.vehicle?.licensePlate;

                      return (
                        <OptionRow
                          key={driver.id || driver.name}
                          isSelected={selectedDriverName === driver.name}
                          onSelect={() => handleSelectDriver(driver)}
                          title={driver.name}
                          note={[driver.phone, unit && formatUnitLabel(unit), plate].filter(Boolean).join(' · ')}
                        />
                      );
                    })
                  )}
                </div>
                <div className="border-t border-slate-200 p-1.5">
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setIsCustomMode(true);
                      setCustomName(query.trim());
                    }}
                    className="w-full justify-start max-sm:min-h-11"
                  >
                    <Plus className="size-4" />
                    Use someone who is not listed
                  </Button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

interface OptionRowProps {
  title: string;
  note: string;
  isSelected: boolean;
  onSelect: () => void;
}

function OptionRow({ title, note, isSelected, onSelect }: OptionRowProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={isSelected}
      className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 px-3 py-2 text-left text-[13px] leading-5 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-slate-900"
    >
      <span className="min-w-0">
        <span className="block truncate font-medium text-slate-900">{title}</span>
        {note && <span className="block truncate text-xs leading-4.5 text-slate-500">{note}</span>}
      </span>
      {isSelected && <Check className="size-4 shrink-0 text-slate-900" />}
    </button>
  );
}
