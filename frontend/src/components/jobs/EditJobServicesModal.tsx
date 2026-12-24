import { useId, useState } from 'react';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { SERVICES_CATALOG } from '../../constants/services';
import { formatCurrency, centsToDollars, dollarsToCents } from '../../utils/currency';
import { type SelectedServiceItem } from '../common/MultiServiceSelector';
import Button from '../ui/Button';
import Dialog from '../ui/Dialog';
import Input from '../ui/Input';
import Select from '../ui/Select';

interface EditJobServicesModalProps {
  isOpen: boolean;
  onClose: () => void;
  currencySymbol: string;
  initialServices: SelectedServiceItem[];
  onSave: (items: SelectedServiceItem[]) => Promise<void>;
  isSaving: boolean;
}

export default function EditJobServicesModal({
  isOpen,
  onClose,
  currencySymbol = '$',
  initialServices,
  onSave,
  isSaving,
}: EditJobServicesModalProps) {
  const [items, setItems] = useState<SelectedServiceItem[]>(initialServices || []);
  const addId = useId();

  const handleAddService = (catalogId: string) => {
    if (!catalogId) return;
    const catItem = SERVICES_CATALOG.find((s) => s.id === catalogId);
    if (!catItem) return;

    const mappedCat: 'TIRE_SERVICE' | 'ROADSIDE_ASSISTANCE' | 'MAINTENANCE' =
      catItem.category === 'TIRE'
        ? 'TIRE_SERVICE'
        : catItem.category === 'MAINTENANCE'
        ? 'MAINTENANCE'
        : 'ROADSIDE_ASSISTANCE';

    const existingIndex = items.findIndex((i) => i.serviceId === catalogId);
    if (existingIndex >= 0) {
      const updated = [...items];
      updated[existingIndex] = {
        ...updated[existingIndex],
        quantity: updated[existingIndex].quantity + 1,
      };
      setItems(updated);
    } else {
      setItems([
        ...items,
        {
          serviceId: catItem.id,
          serviceName: catItem.name,
          category: mappedCat,
          unitPriceCents: catItem.defaultPriceCents,
          quantity: 1,
        },
      ]);
    }
  };

  const handleUpdatePrice = (index: number, newPriceDollars: number) => {
    const updated = [...items];
    updated[index] = {
      ...updated[index],
      unitPriceCents: dollarsToCents(Math.max(0, newPriceDollars)),
    };
    setItems(updated);
  };

  const handleUpdateQuantity = (index: number, newQty: number) => {
    if (newQty <= 0) {
      handleRemoveItem(index);
      return;
    }
    const updated = [...items];
    updated[index] = {
      ...updated[index],
      quantity: newQty,
    };
    setItems(updated);
  };

  const handleRemoveItem = (index: number) => {
    setItems(items.filter((_, idx) => idx !== index));
  };

  const subtotalCents = items.reduce(
    (sum, item) => sum + item.unitPriceCents * item.quantity,
    0
  );

  if (!isOpen) return null;

  return (
    <Dialog
      title="Edit services"
      description="Changes the services and prices on this job."
      onClose={onClose}
      closeOnBackdrop
      className="flex max-h-[calc(100dvh-1.5rem)] max-w-xl flex-col overflow-hidden sm:max-h-[92dvh]"
    >
      <div className="min-h-0 flex-1 overflow-y-auto text-[13px] leading-5 text-slate-600">
        <div className="border-b border-slate-200 px-4 py-4 sm:px-5">
          <label htmlFor={addId} className="mb-1 block font-medium text-slate-900">
            Add a service
          </label>
          {/* Always shows the first option: choosing a service adds it at once. */}
          <Select id={addId} value="" onChange={(e) => handleAddService(e.target.value)}>
            <option value="">Choose a service</option>
            {SERVICES_CATALOG.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name} ({formatCurrency(centsToDollars(cat.defaultPriceCents), currencySymbol)})
              </option>
            ))}
          </Select>
        </div>

        {items.length === 0 ? (
          <p className="px-4 py-8 text-center sm:px-5">No services yet. Choose one above.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {items.map((item, idx) => (
              <li key={idx} className="px-4 py-3 sm:px-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 break-words">
                    <p className="font-medium text-slate-900">{item.serviceName}</p>
                    <p className="text-xs leading-4.5 text-slate-500 first-letter:uppercase">
                      {item.category.replace('_', ' ').toLowerCase()}
                    </p>
                  </div>
                  <p className="whitespace-nowrap font-semibold tabular-nums text-slate-900">
                    {formatCurrency(centsToDollars(item.unitPriceCents * item.quantity), currencySymbol)}
                  </p>
                </div>

                <div className="mt-2 flex items-center gap-2">
                  <div role="group" aria-label={`Quantity of ${item.serviceName}`} className="flex items-center">
                    <Button
                      size="icon"
                      title="One less"
                      aria-label="One less"
                      onClick={() => handleUpdateQuantity(idx, item.quantity - 1)}
                      className="size-11 sm:size-9"
                    >
                      <Minus className="size-4" />
                    </Button>
                    <span className="w-9 text-center font-medium tabular-nums text-slate-900">{item.quantity}</span>
                    <Button
                      size="icon"
                      title="One more"
                      aria-label="One more"
                      onClick={() => handleUpdateQuantity(idx, item.quantity + 1)}
                      className="size-11 sm:size-9"
                    >
                      <Plus className="size-4" />
                    </Button>
                  </div>
                  <span aria-hidden="true">× {currencySymbol}</span>
                  <Input
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min="0"
                    aria-label={`Price of ${item.serviceName} (${currencySymbol})`}
                    value={centsToDollars(item.unitPriceCents)}
                    onChange={(e) => handleUpdatePrice(idx, parseFloat(e.target.value) || 0)}
                    className="w-24 text-right tabular-nums"
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    title="Remove service"
                    aria-label={`Remove ${item.serviceName}`}
                    onClick={() => handleRemoveItem(idx)}
                    className="ml-auto size-11 sm:size-9"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 sm:px-5">
        <p className="text-[13px] text-slate-600">
          Subtotal{' '}
          <span className="ml-1 text-[15px] font-semibold tabular-nums text-slate-900">
            {formatCurrency(centsToDollars(subtotalCents), currencySymbol)}
          </span>
        </p>
        <div className="ml-auto flex gap-2">
          <Button disabled={isSaving} onClick={onClose} className="min-h-11 sm:min-h-9">
            Cancel
          </Button>
          <Button
            variant="primary"
            disabled={isSaving || items.length === 0}
            onClick={() => onSave(items)}
            className="min-h-11 sm:min-h-9"
          >
            {isSaving ? 'Saving…' : 'Save services'}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
