import React, { useState, useRef, useEffect, useId } from 'react';
import { ArrowLeft, Check, ChevronDown, Plus, X } from 'lucide-react';
import { cn } from '../../utils/cn';
import { formatUnitLabel } from '../../utils/displayFormatters';
import Button from '../ui/Button';
import Input from '../ui/Input';

export interface VehicleOption {
  id?: string;
  unitNumber?: string | null;
  licensePlate?: string | null;
  make?: string | null;
  model?: string | null;
  year?: number | null;
  vin?: string | null;
}

interface VehicleComboboxProps {
  vehicles: VehicleOption[];
  selectedVehicleId?: string;
  selectedUnitNumber?: string;
  selectedLicensePlate?: string;
  selectedVehicleDetails?: string;
  onSelect: (vehicle: {
    id?: string;
    unitNumber: string;
    licensePlate: string;
    make?: string;
    model?: string;
    year?: number;
    description?: string;
  }) => void;
  onClear?: () => void;
  label?: string;
  placeholder?: string;
  disabled?: boolean;
}

export const VehicleCombobox: React.FC<VehicleComboboxProps> = ({
  vehicles,
  selectedUnitNumber = '',
  selectedLicensePlate = '',
  selectedVehicleDetails = '',
  onSelect,
  onClear,
  label = 'Vehicle',
  placeholder = 'Choose a vehicle',
  disabled = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [isCustomMode, setIsCustomMode] = useState(false);
  const [customUnit, setCustomUnit] = useState('');
  const [customPlate, setCustomPlate] = useState('');
  const [customMakeModel, setCustomMakeModel] = useState('');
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

  const filtered = vehicles.filter((v) => {
    const q = query.toLowerCase().trim();
    if (!q) return true;
    return (
      (v.unitNumber && v.unitNumber.toLowerCase().includes(q)) ||
      (v.licensePlate && v.licensePlate.toLowerCase().includes(q)) ||
      (v.make && v.make.toLowerCase().includes(q)) ||
      (v.model && v.model.toLowerCase().includes(q)) ||
      (v.vin && v.vin.toLowerCase().includes(q))
    );
  });

  const handleSelectVehicle = (v: VehicleOption) => {
    const unit = v.unitNumber || '';
    const plate = v.licensePlate || '';
    const makeModelYear = [v.year, v.make, v.model].filter(Boolean).join(' ');

    onSelect({
      id: v.id,
      unitNumber: unit,
      licensePlate: plate,
      make: v.make || undefined,
      model: v.model || undefined,
      year: v.year || undefined,
      description: makeModelYear || undefined,
    });
    setIsOpen(false);
    setIsCustomMode(false);
    setQuery('');
  };

  const handleApplyCustom = () => {
    if (!customUnit.trim() && !customPlate.trim()) return;
    onSelect({
      unitNumber: customUnit.trim(),
      licensePlate: customPlate.trim(),
      description: customMakeModel.trim() || undefined,
    });
    setIsOpen(false);
    setIsCustomMode(false);
    setQuery('');
  };

  const hasSelection = Boolean(selectedUnitNumber.trim() || selectedLicensePlate.trim());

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
            {hasSelection
              ? [
                  selectedUnitNumber && formatUnitLabel(selectedUnitNumber),
                  selectedLicensePlate,
                  selectedVehicleDetails,
                ]
                  .filter(Boolean)
                  .join(' · ')
              : placeholder}
          </span>
        </button>
        <div className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center gap-1">
          {hasSelection && onClear && !disabled && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onClear}
              aria-label="Clear vehicle"
              title="Clear vehicle"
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
                  <p className="text-[13px] font-medium text-slate-900">Vehicle not listed</p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    type="text"
                    aria-label="Unit"
                    value={customUnit}
                    onChange={(e) => setCustomUnit(e.target.value)}
                    placeholder="Unit"
                  />
                  <Input
                    type="text"
                    aria-label="Plate"
                    value={customPlate}
                    onChange={(e) => setCustomPlate(e.target.value)}
                    placeholder="Plate"
                    className="uppercase"
                  />
                </div>
                <Input
                  type="text"
                  aria-label="Year, make and model"
                  value={customMakeModel}
                  onChange={(e) => setCustomMakeModel(e.target.value)}
                  placeholder="Year, make and model"
                />
                <Button
                  onClick={handleApplyCustom}
                  disabled={!customUnit.trim() && !customPlate.trim()}
                  className="w-full max-sm:min-h-11"
                >
                  Use this vehicle
                </Button>
              </div>
            ) : (
              <>
                <div className="border-b border-slate-200 p-2">
                  <Input
                    type="text"
                    autoFocus
                    aria-label="Search vehicles"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Unit, plate, make or model"
                  />
                </div>
                <div className="max-h-56 divide-y divide-slate-100 overflow-y-auto overscroll-contain">
                  {filtered.length === 0 ? (
                    <p className="px-3 py-4 text-[13px] text-slate-600">
                      {query.trim() ? `No vehicles match “${query}”.` : 'No vehicles on your account yet.'}
                    </p>
                  ) : (
                    filtered.map((v) => {
                      const isSelected = selectedUnitNumber === v.unitNumber;
                      const makeModelYear = [v.year, v.make, v.model].filter(Boolean).join(' ');
                      const name = v.unitNumber ? formatUnitLabel(v.unitNumber) : makeModelYear || 'Vehicle';

                      return (
                        <OptionRow
                          key={v.id || v.unitNumber}
                          isSelected={isSelected}
                          onSelect={() => handleSelectVehicle(v)}
                          title={name}
                          note={[v.licensePlate, v.unitNumber && makeModelYear].filter(Boolean).join(' · ')}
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
                      setCustomUnit(query.trim());
                    }}
                    className="w-full justify-start max-sm:min-h-11"
                  >
                    <Plus className="size-4" />
                    Use a vehicle that is not listed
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
