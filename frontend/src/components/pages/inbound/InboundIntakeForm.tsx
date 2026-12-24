import { useRef, useState, useEffect } from 'react';
import { useKeyboardShortcuts } from '../../../hooks/useKeyboardShortcuts';
import type { GeocodeLocation } from '../../common/AddressAutocompleteInput';
import MultiServiceSelector, { type SelectedServiceItem } from '../../common/MultiServiceSelector';
import type { ArrivalWindowData } from '../../common/ArrivalWindowSelector';
import CountrySiloSelector, { type SupportedCountry } from '../../common/CountrySiloSelector';
import PhoneInputField from '../../common/PhoneInputField';
import { customerService } from '../../../services/customerService';
import { toast } from 'sonner';
import Button from '../../ui/Button';
import Input from '../../ui/Input';
import Select from '../../ui/Select';
import Textarea from '../../ui/Textarea';
import {
  AddressFields,
  ArrivalFields,
  CustomerMatch,
  DepositFields,
  Field,
  FieldGrid,
  FormFooter,
  FormSection,
  SubmitShortcut,
  TireSizeField,
  UrgencyPicker,
} from './IntakeFields';

interface InboundIntakeFormProps {
  countryCode: string;
  onCountryChange?: (country: 'CA' | 'US' | 'UK') => void;
  callerPhone: string;
  setCallerPhone: (val: string) => void;
  callerName: string;
  setCallerName: (val: string) => void;
  leadSource: string;
  setLeadSource: (val: string) => void;
  serviceAddress: string;
  setServiceAddress: (val: string) => void;
  onSelectLocation?: (loc: GeocodeLocation) => void;
  vehicleMakeModel: string;
  setVehicleMakeModel: (val: string) => void;
  tireSize: string;
  setTireSize: (val: string) => void;
  serviceItems: SelectedServiceItem[];
  setServiceItems: (items: SelectedServiceItem[]) => void;
  isTaxIncluded: boolean;
  setIsTaxIncluded: (val: boolean) => void;
  currencySymbol: string;
  taxRate: number;
  urgency: 'URGENT' | 'STANDARD' | 'FUTURE';
  setUrgency: (val: 'URGENT' | 'STANDARD' | 'FUTURE') => void;
  arrivalWindow?: ArrivalWindowData;
  setArrivalWindow?: (data: ArrivalWindowData) => void;
  timezone?: string;
  etaMinutes?: string;
  setEtaMinutes?: (val: string) => void;
  notes: string;
  setNotes: (val: string) => void;
  upfrontAmountDollars?: string;
  setUpfrontAmountDollars?: (val: string) => void;
  addressNotes?: string;
  setAddressNotes?: (val: string) => void;
  upfrontReceiptUrl?: string;
  setUpfrontReceiptUrl?: (val: string) => void;
  tireCount?: number;
  setTireCount?: (val: number) => void;
  isProvisionAccount: boolean;
  setIsProvisionAccount: (val: boolean) => void;
  isBooking: boolean;
  onSubmitBooking: () => void;
}

const COMMON_TIRE_SIZES = ['275/65R18', '225/65R17', '265/70R17', '11R22.5', '295/75R22.5'];

export default function InboundIntakeForm({
  countryCode,
  onCountryChange,
  callerPhone,
  setCallerPhone,
  callerName,
  setCallerName,
  leadSource,
  setLeadSource,
  serviceAddress,
  setServiceAddress,
  onSelectLocation,
  vehicleMakeModel,
  setVehicleMakeModel,
  tireSize,
  setTireSize,
  serviceItems,
  setServiceItems,
  isTaxIncluded,
  setIsTaxIncluded,
  currencySymbol,
  taxRate,
  urgency,
  setUrgency,
  arrivalWindow,
  setArrivalWindow,
  timezone,
  etaMinutes,
  setEtaMinutes,
  notes,
  setNotes,
  upfrontAmountDollars = '',
  setUpfrontAmountDollars,
  addressNotes = '',
  setAddressNotes,
  upfrontReceiptUrl = '',
  setUpfrontReceiptUrl,
  tireCount = 1,
  setTireCount,
  isProvisionAccount,
  setIsProvisionAccount,
  isBooking,
  onSubmitBooking,
}: InboundIntakeFormProps) {
  // Input references for sequential keyboard navigation
  const formRef = useRef<HTMLFormElement>(null);

  // Keyboard navigation: Alt+Down / Alt+Up moves between inputs, Alt+Enter submits
  useKeyboardShortcuts({
    'Alt+Enter': () => onSubmitBooking(),
    'Alt+ArrowDown': () => {
      const inputs = formRef.current?.querySelectorAll<HTMLElement>('input, select, textarea, button[type="button"]');
      if (!inputs) return;
      const active = document.activeElement;
      const arr = Array.from(inputs);
      const idx = arr.indexOf(active as HTMLElement);
      if (idx >= 0 && idx < arr.length - 1) {
        arr[idx + 1].focus();
      }
    },
    'Alt+ArrowUp': () => {
      const inputs = formRef.current?.querySelectorAll<HTMLElement>('input, select, textarea, button[type="button"]');
      if (!inputs) return;
      const active = document.activeElement;
      const arr = Array.from(inputs);
      const idx = arr.indexOf(active as HTMLElement);
      if (idx > 0) {
        arr[idx - 1].focus();
      }
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmitBooking();
  };

  // Customer debounced lookup for repeat motorists
  const [lookupResult, setLookupResult] = useState<any | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [dismissedLookup, setDismissedLookup] = useState(false);

  useEffect(() => {
    const digits = callerPhone.replace(/[^0-9]/g, '');
    if (digits.length < 7) {
      setLookupResult(null);
      return;
    }
    if (dismissedLookup) return;

    const timer = setTimeout(async () => {
      try {
        setIsSearching(true);
        const res = await customerService.lookupCustomer(callerPhone, countryCode);
        if (res?.found && (res.customer || res.fleet)) {
          setLookupResult(res);
        } else {
          setLookupResult(null);
        }
      } catch {
        setLookupResult(null);
      } finally {
        setIsSearching(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [callerPhone, countryCode, dismissedLookup]);

  const cust = lookupResult?.customer;
  const fleet = lookupResult?.fleet;
  const latestVeh = cust?.jobs?.[0]?.vehicle || cust?.vehicles?.[0] || fleet?.vehicles?.[0];
  const latestVehicleStr = latestVeh ? `${latestVeh.year || ''} ${latestVeh.make || ''} ${latestVeh.model || ''} (${latestVeh.tireSize || 'Std tire'})`.trim() : '';
  const latestAddressStr = cust?.jobs?.[0]?.serviceAddress || cust?.address || fleet?.address || '';

  const handleApplyCustomerDetails = () => {
    if (!lookupResult) return;
    const targetName = cust?.fullName || fleet?.contactPerson || fleet?.name || '';
    if (targetName) setCallerName(targetName);

    if (latestVeh) {
      const vehMakeModel = latestVeh.make ? `${latestVeh.year || ''} ${latestVeh.make} ${latestVeh.model}`.trim() : '';
      if (vehMakeModel) setVehicleMakeModel(vehMakeModel);
      if (latestVeh.tireSize) setTireSize(latestVeh.tireSize);
    }

    if (latestAddressStr && !serviceAddress) {
      setServiceAddress(latestAddressStr);
    }

    toast.success(`Details filled in for ${targetName || 'this customer'}. Services were not changed.`);
    setDismissedLookup(true);
  };

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5"
    >
      <div className="divide-y divide-slate-200">
        <FormSection title="Caller">
          {onCountryChange && (
            <CountrySiloSelector country={countryCode as SupportedCountry} onChange={onCountryChange} />
          )}
          <PhoneInputField
            value={callerPhone}
            onChange={(formatted) => {
              setCallerPhone(formatted);
              setDismissedLookup(false);
            }}
            countryCode={countryCode}
            label="Caller phone"
            required
            autoFocus
            isSearching={isSearching}
          />
          {lookupResult && !dismissedLookup && (
            <CustomerMatch
              name={cust?.fullName || fleet?.name || 'Known caller'}
              isFleet={Boolean(fleet)}
              vehicle={latestVehicleStr}
              address={latestAddressStr}
              onUse={handleApplyCustomerDetails}
              onDismiss={() => setDismissedLookup(true)}
            />
          )}
          <FieldGrid>
            <Field label="Customer name" required>
              <Input
                type="text"
                value={callerName}
                onChange={(e) => setCallerName(e.target.value)}
                placeholder="e.g. John Smith"
                required
              />
            </Field>
            <Field label="How they reached us">
              <Select value={leadSource} onChange={(e) => setLeadSource(e.target.value)}>
                <option value="DIRECT_CALL">Phone call</option>
                <option value="WHATSAPP">WhatsApp</option>
                <option value="WEBSITE">Website booking</option>
                <option value="LANDING_PAGE_SELF_BOOK">Landing page form</option>
                <option value="FLEET_PORTAL">Fleet portal</option>
              </Select>
            </Field>
          </FieldGrid>
          <label className="flex cursor-pointer items-start gap-2 text-[13px] leading-5 text-slate-700">
            <input
              type="checkbox"
              checked={isProvisionAccount}
              onChange={(e) => setIsProvisionAccount(e.target.checked)}
              className="mt-0.5 size-4 shrink-0 cursor-pointer"
            />
            Create a customer account
          </label>
        </FormSection>

        <FormSection title="Location">
          <AddressFields
            label="Breakdown address"
            countryCode={countryCode}
            placeholder="Street address, or highway and mile marker"
            address={serviceAddress}
            onAddressChange={setServiceAddress}
            onSelectLocation={onSelectLocation}
            notes={addressNotes}
            onNotesChange={setAddressNotes}
            notesPlaceholder="e.g. Northbound shoulder past Exit 42, near the Esso station"
          />
        </FormSection>

        <FormSection title="Vehicle">
          <Field label="Year, make and model">
            <Input
              type="text"
              value={vehicleMakeModel}
              onChange={(e) => setVehicleMakeModel(e.target.value)}
              placeholder="e.g. 2021 Toyota RAV4"
            />
          </Field>
          <TireSizeField value={tireSize} onChange={setTireSize} commonSizes={COMMON_TIRE_SIZES} />
        </FormSection>

        <FormSection title="Services">
          <MultiServiceSelector
            title=""
            countryCode={countryCode}
            currencySymbol={currencySymbol}
            taxRate={taxRate}
            selectedItems={serviceItems}
            onChange={setServiceItems}
            isTaxIncluded={isTaxIncluded}
            onToggleTaxIncluded={setIsTaxIncluded}
            showTireSelector={true}
            tireCount={tireCount}
            onTireCountChange={(count) => {
              if (setTireCount) setTireCount(count);
              setServiceItems(
                serviceItems.map((item) =>
                  item.category === 'TIRE_SERVICE' ? { ...item, quantity: count } : item
                )
              );
            }}
          />
        </FormSection>

        <FormSection title="Arrival">
          {setArrivalWindow ? (
            <ArrivalFields
              arrivalWindow={arrivalWindow}
              onArrivalWindowChange={setArrivalWindow}
              urgency={urgency}
              onUrgencyChange={setUrgency}
              timezone={timezone}
              countryCode={countryCode}
            />
          ) : (
            <>
              <Field label="Minutes until arrival">
                <Input
                  type="number"
                  value={etaMinutes}
                  onChange={(e) => setEtaMinutes?.(e.target.value)}
                  placeholder="30"
                  className="w-28"
                />
              </Field>
              <UrgencyPicker value={urgency} onChange={setUrgency} urgentOnly={arrivalWindow?.mode !== 'WINDOW'} />
            </>
          )}
        </FormSection>

        <FormSection title="Notes">
          <Field label="Notes for the driver">
            <Textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Front right tire flat, hazard lights on. Lug nut key is in the glovebox."
            />
          </Field>
        </FormSection>

        {setUpfrontAmountDollars && (
          <FormSection title="Deposit">
            <DepositFields
              currencySymbol={currencySymbol}
              amount={upfrontAmountDollars}
              onAmountChange={setUpfrontAmountDollars}
              hint="Leave empty if nothing was paid yet."
              receiptUrl={upfrontReceiptUrl}
              onReceiptUrlChange={setUpfrontReceiptUrl}
            />
          </FormSection>
        )}
      </div>

      <FormFooter
        serviceItems={serviceItems}
        taxRate={taxRate}
        isTaxIncluded={isTaxIncluded}
        currencySymbol={currencySymbol}
      >
        <Button type="submit" variant="primary" size="lg" disabled={isBooking || serviceItems.length === 0}>
          {isBooking ? 'Creating…' : 'Create job'}
          <SubmitShortcut />
        </Button>
      </FormFooter>
    </form>
  );
}
