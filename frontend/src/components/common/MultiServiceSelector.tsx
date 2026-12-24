import { useId, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { SERVICES_CATALOG } from '../../constants/services';
import { formatCurrency, centsToDollars, dollarsToCents } from '../../utils/currency';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Select from '../ui/Select';
import ChoiceButton from './ChoiceButton';

export interface SelectedServiceItem {
  serviceId: string;
  serviceName: string;
  category: 'TIRE_SERVICE' | 'ROADSIDE_ASSISTANCE' | 'MAINTENANCE';
  unitPriceCents: number;
  quantity: number;
  notes?: string;
}

const TIRE_PRESETS = [1, 2, 4, 6, 8, 10, 18];

const CATEGORY_LABELS: Record<SelectedServiceItem['category'], string> = {
  TIRE_SERVICE: 'Tire',
  ROADSIDE_ASSISTANCE: 'Roadside',
  MAINTENANCE: 'Maintenance',
};

export interface MultiServiceSelectorProps {
  items?: SelectedServiceItem[];
  selectedItems?: SelectedServiceItem[];
  onChange: (items: SelectedServiceItem[]) => void;
  countryCode?: string;
  currencySymbol?: string;
  taxRate?: number;
  isTaxIncluded?: boolean;
  setIsTaxIncluded?: (val: boolean) => void;
  onToggleTaxIncluded?: (val: boolean) => void;
  discountPercent?: number;
  discountLabel?: string;
  allowPriceEdit?: boolean;
  showTaxToggle?: boolean;
  title?: string;
  hidePricing?: boolean;
  showTireSelector?: boolean;
  tireCount?: number;
  onTireCountChange?: (count: number) => void;
}

export default function MultiServiceSelector({
  items,
  selectedItems,
  onChange,
  countryCode: _countryCode,
  currencySymbol = '$',
  taxRate = 0.13,
  isTaxIncluded = false,
  setIsTaxIncluded,
  onToggleTaxIncluded,
  discountPercent = 0,
  discountLabel,
  allowPriceEdit = true,
  showTaxToggle = true,
  title = 'Services',
  hidePricing = false,
  showTireSelector = false,
  tireCount = 1,
  onTireCountChange,
}: MultiServiceSelectorProps) {
  const activeItems = selectedItems || items || [];
  const handleToggleTax = setIsTaxIncluded || onToggleTaxIncluded || (() => {});
  const [selectedCatalogId, setSelectedCatalogId] = useState<string>('');
  const [isCustomTires, setIsCustomTires] = useState<boolean>(!TIRE_PRESETS.includes(tireCount));
  const id = useId();
  const hasTireService = activeItems.some((i) => i.category === 'TIRE_SERVICE');
  const shouldRenderTireBar = showTireSelector || !!onTireCountChange || hasTireService;

  const handleAddService = (catalogId: string) => {
    if (!catalogId) return;
    const catItem = SERVICES_CATALOG.find((s) => s.id === catalogId);
    if (!catItem) return;

    // Map catalog category
    const mappedCat: 'TIRE_SERVICE' | 'ROADSIDE_ASSISTANCE' | 'MAINTENANCE' =
      catItem.category === 'TIRE'
        ? 'TIRE_SERVICE'
        : catItem.category === 'MAINTENANCE'
        ? 'MAINTENANCE'
        : 'ROADSIDE_ASSISTANCE';

    const existingIndex = activeItems.findIndex((i) => i.serviceId === catalogId);
    if (existingIndex >= 0) {
      // Increment quantity if already added
      const updated = [...activeItems];
      updated[existingIndex].quantity += 1;
      onChange(updated);
    } else {
      // Add new item
      onChange([
        ...activeItems,
        {
          serviceId: catItem.id,
          serviceName: catItem.name,
          category: mappedCat,
          unitPriceCents: catItem.defaultPriceCents || 12000,
          quantity: 1,
        },
      ]);
    }
    setSelectedCatalogId('');
  };

  const handleUpdatePrice = (index: number, dollars: number) => {
    const updated = [...activeItems];
    updated[index].unitPriceCents = Math.max(0, dollarsToCents(dollars));
    onChange(updated);
  };

  const handleUpdateQuantity = (index: number, qty: number) => {
    if (qty <= 0) {
      handleRemoveItem(index);
      return;
    }
    const updated = [...activeItems];
    updated[index].quantity = qty;
    onChange(updated);
  };

  const handleRemoveItem = (index: number) => {
    const updated = activeItems.filter((_, i) => i !== index);
    onChange(updated);
  };

  const handleUpdateNotes = (index: number, notes: string) => {
    const updated = [...activeItems];
    updated[index].notes = notes;
    onChange(updated);
  };

  // Financial calculations
  const subtotalCents = activeItems.reduce(
    (sum, item) => sum + item.unitPriceCents * item.quantity,
    0
  );

  const discountCents =
    discountPercent && discountPercent > 0
      ? Math.round(subtotalCents * (discountPercent / 100))
      : 0;

  const netSubtotalCents = Math.max(0, subtotalCents - discountCents);

  const taxCents = isTaxIncluded
    ? 0
    : Math.round(netSubtotalCents * taxRate);

  const totalCents = isTaxIncluded ? netSubtotalCents : netSubtotalCents + taxCents;

  const money = (cents: number) => formatCurrency(centsToDollars(cents), currencySymbol);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {title && (
          <label htmlFor={id} className="text-xs font-medium text-slate-700">
            {title}
            <span className="text-red-600"> *</span>
          </label>
        )}
        <Select
          id={id}
          aria-label={title ? undefined : 'Add a service'}
          value={selectedCatalogId}
          onChange={(e) => {
            setSelectedCatalogId(e.target.value);
            handleAddService(e.target.value);
          }}
          className={title ? 'sm:w-72' : undefined}
        >
          <option value="">Add a service…</option>
          {SERVICES_CATALOG.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {hidePricing ? cat.name : `${cat.name} (${money(cat.defaultPriceCents)})`}
            </option>
          ))}
        </Select>
      </div>

      {activeItems.length === 0 ? (
        <p className="border-y border-slate-200 py-6 text-center text-[13px] text-slate-600">
          No services yet. Pick one from the list above.
        </p>
      ) : (
        <ul className="divide-y divide-slate-100 border-y border-slate-200">
          {activeItems.map((item, idx) => (
            <li key={`${item.serviceId}-${idx}`} className="space-y-2 py-3">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <div className="min-w-0 flex-1 basis-48">
                  <p className="text-[13px] font-medium leading-5 text-slate-900">{item.serviceName}</p>
                  <p className="text-xs text-slate-500">{CATEGORY_LABELS[item.category] ?? item.category}</p>
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <div className="flex items-center gap-1">
                    <Button
                      size="icon"
                      onClick={() => handleUpdateQuantity(idx, item.quantity - 1)}
                      aria-label={`One less ${item.serviceName}`}
                      title="One less"
                    >
                      <Minus className="size-3.5" />
                    </Button>
                    <span className="w-7 text-center text-[13px] font-medium tabular-nums text-slate-900">
                      {item.quantity}
                    </span>
                    <Button
                      size="icon"
                      onClick={() => handleUpdateQuantity(idx, item.quantity + 1)}
                      aria-label={`One more ${item.serviceName}`}
                      title="One more"
                    >
                      <Plus className="size-3.5" />
                    </Button>
                  </div>

                  {!hidePricing && (
                    <>
                      {allowPriceEdit ? (
                        <div className="flex items-center gap-1.5 text-[13px] text-slate-500">
                          {currencySymbol}
                          <Input
                            type="number"
                            step="0.01"
                            min="0"
                            value={centsToDollars(item.unitPriceCents)}
                            onChange={(e) => handleUpdatePrice(idx, parseFloat(e.target.value) || 0)}
                            className="w-24 tabular-nums"
                            aria-label={`Price of one ${item.serviceName}`}
                            title="Price of one"
                          />
                        </div>
                      ) : (
                        <span className="text-xs tabular-nums text-slate-500">{money(item.unitPriceCents)} each</span>
                      )}
                      <span className="min-w-20 text-right text-[13px] font-semibold tabular-nums text-slate-900">
                        {money(item.unitPriceCents * item.quantity)}
                      </span>
                    </>
                  )}

                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleRemoveItem(idx)}
                    aria-label={`Remove ${item.serviceName}`}
                    title="Remove"
                  >
                    <X className="size-4" />
                  </Button>
                </div>
              </div>

              <Input
                type="text"
                aria-label={`Notes or wheel position for ${item.serviceName}`}
                value={item.notes || ''}
                onChange={(e) => handleUpdateNotes(idx, e.target.value)}
                placeholder="Notes or wheel position, e.g. front left"
              />
            </li>
          ))}
        </ul>
      )}

      {shouldRenderTireBar && (
        <div role="group" aria-labelledby={`${id}-tires`} className="space-y-1.5">
          <p id={`${id}-tires`} className="text-xs font-medium text-slate-700">
            Number of tires
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {TIRE_PRESETS.map((preset) => (
              <ChoiceButton
                key={preset}
                selected={!isCustomTires && tireCount === preset}
                onClick={() => {
                  setIsCustomTires(false);
                  onTireCountChange?.(preset);
                }}
                aria-label={`${preset} ${preset === 1 ? 'tire' : 'tires'}`}
                className="min-w-11 tabular-nums"
              >
                {preset}
              </ChoiceButton>
            ))}
            <ChoiceButton selected={isCustomTires} onClick={() => setIsCustomTires(true)}>
              Other
            </ChoiceButton>
            {isCustomTires && (
              <div className="flex items-center gap-1">
                <Button
                  size="icon"
                  onClick={() => onTireCountChange?.(Math.max(1, (tireCount || 1) - 1))}
                  aria-label="One tire less"
                  title="One less"
                >
                  <Minus className="size-3.5" />
                </Button>
                <Input
                  type="number"
                  min="1"
                  max="100"
                  aria-label="Exact number of tires"
                  value={tireCount || 1}
                  onChange={(e) => onTireCountChange?.(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-16 text-center tabular-nums"
                />
                <Button
                  size="icon"
                  onClick={() => onTireCountChange?.((tireCount || 1) + 1)}
                  aria-label="One tire more"
                  title="One more"
                >
                  <Plus className="size-3.5" />
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {!hidePricing && (
        <div className="flex flex-col justify-between gap-4 border-t border-slate-200 pt-4 sm:flex-row">
          {showTaxToggle && (
            <label className="flex min-h-6 cursor-pointer items-start gap-2 text-[13px] leading-5 text-slate-700">
              <input
                type="checkbox"
                checked={isTaxIncluded}
                onChange={(e) => handleToggleTax(e.target.checked)}
                className="mt-0.5 size-4 shrink-0 cursor-pointer"
              />
              Price includes tax, or no tax applies
            </label>
          )}

          <dl className="grid grid-cols-[1fr_auto] gap-x-6 gap-y-1 text-[13px] tabular-nums text-slate-600 sm:ml-auto">
            <dt>Subtotal</dt>
            <dd className="text-right text-slate-900">{money(subtotalCents)}</dd>
            {discountCents > 0 && (
              <>
                <dt>{discountLabel || `Discount (${discountPercent}%)`}</dt>
                <dd className="text-right text-slate-900">-{money(discountCents)}</dd>
              </>
            )}
            <dt>Tax ({Math.round(taxRate * 100)}%)</dt>
            <dd className="text-right text-slate-900">{money(taxCents)}</dd>
            <dt className="font-semibold text-slate-900">Total</dt>
            <dd className="text-right font-semibold text-slate-900">{money(totalCents)}</dd>
          </dl>
        </div>
      )}
    </div>
  );
}
