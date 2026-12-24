import React, { useState, useRef, useEffect } from 'react';
import Modal from '../../ui/Modal';
import MultiServiceSelector, { type SelectedServiceItem } from '../../common/MultiServiceSelector';
import type { ArrivalWindowData } from '../../common/ArrivalWindowSelector';
import CountrySiloSelector from '../../common/CountrySiloSelector';
import PhoneInputField from '../../common/PhoneInputField';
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
} from '../inbound/IntakeFields';
import { REGIONS } from '../../../constants/regions';
import { useTenant } from '../../../context/TenantContext';
import { useCreateJob } from '../../../hooks/useJobs';
import { userService, type UserItem } from '../../../services/userService';
import { customerService } from '../../../services/customerService';
import { useKeyboardShortcuts } from '../../../hooks/useKeyboardShortcuts';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { validateAndNormalizePhone } from '../../../utils/phone';
import Button from '../../ui/Button';
import Input from '../../ui/Input';
import Select from '../../ui/Select';
import Textarea from '../../ui/Textarea';

interface CreateRoadsideJobModalProps {
  isOpen: boolean;
  onClose: () => void;
  prefillPhone?: string;
}

const COMMON_TIRE_SIZES = ['225/65R17', '275/65R18', '265/70R17', '11R22.5', '295/75R22.5'];

export default function CreateRoadsideJobModal({ isOpen, onClose, prefillPhone = '' }: CreateRoadsideJobModalProps) {
  const { country: tenantCountry } = useTenant();
  const createJobMutation = useCreateJob();
  const formRef = useRef<HTMLFormElement>(null);

  // 1. Region (CA / US / UK)
  const [formCountry, setFormCountry] = useState<'CA' | 'US' | 'UK'>((tenantCountry as any) || 'CA');

  useEffect(() => {
    if (isOpen) {
      setFormCountry((tenantCountry as any) || 'CA');
    }
  }, [isOpen, tenantCountry]);

  const currencySymbol = REGIONS[formCountry].symbol;
  const taxRate = formCountry === 'CA' ? 0.13 : formCountry === 'UK' ? 0.20 : 0.08;

  // 2. Customer Info
  const [customerPhone, setCustomerPhone] = useState(prefillPhone);
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [makeUserAccount, setMakeUserAccount] = useState(true);

  // 3. Address & Geocoding
  const [serviceAddress, setServiceAddress] = useState('');
  const [serviceCoords, setServiceCoords] = useState<{
    latitude: number | null;
    longitude: number | null;
    timezone?: string;
  }>({
    latitude: null,
    longitude: null,
  });

  // 4. Vehicle Specs
  const [vehicleMakeModel, setVehicleMakeModel] = useState('');
  const [vehicleYear, setVehicleYear] = useState('');
  const [licensePlate, setLicensePlate] = useState('');
  const [tireSize, setTireSize] = useState('225/65R17');

  // 5. Work Order Services
  const [serviceItems, setServiceItems] = useState<SelectedServiceItem[]>([
    {
      serviceId: 'TIRE_REPAIR',
      serviceName: 'Tire Repair (Plug)',
      category: 'TIRE_SERVICE',
      unitPriceCents: 12000,
      quantity: 1,
    },
  ]);
  const [isTaxIncluded, setIsTaxIncluded] = useState(false);

  // 6. Arrival Window & Urgency
  const [arrivalWindow, setArrivalWindow] = useState<ArrivalWindowData>({ mode: 'ETA', estimatedArrivalMinutes: 30 });
  const [urgency, setUrgency] = useState<'URGENT' | 'STANDARD' | 'FUTURE'>('URGENT');

  // 7. Direct Driver Assignment & Notes
  const [assignedDriverId, setAssignedDriverId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('POS');
  const [upfrontAmountInput, setUpfrontAmountInput] = useState('');
  const [upfrontReceiptUrl, setUpfrontReceiptUrl] = useState('');
  const [addressNotes, setAddressNotes] = useState('');
  const [tireCount, setTireCount] = useState(1);
  const [notes, setNotes] = useState('');

  // Fetch regional drivers for selected formCountry
  const { data: drivers = [] } = useQuery<UserItem[]>({
    queryKey: ['drivers', formCountry],
    queryFn: () => userService.getDrivers(formCountry),
    enabled: isOpen,
  });

  const [lookupResult, setLookupResult] = useState<any | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [dismissedLookup, setDismissedLookup] = useState(false);

  useEffect(() => {
    const digits = customerPhone.replace(/[^0-9]/g, '');
    if (digits.length < 7) {
      setLookupResult(null);
      return;
    }
    if (dismissedLookup) return;

    const timer = setTimeout(async () => {
      try {
        setIsSearching(true);
        const res = await customerService.lookupCustomer(customerPhone, formCountry);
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
  }, [customerPhone, formCountry, dismissedLookup]);

  const cust = lookupResult?.customer;
  const fleet = lookupResult?.fleet;
  const latestVeh = cust?.jobs?.[0]?.vehicle || cust?.vehicles?.[0] || fleet?.vehicles?.[0];
  const latestVehicleStr = latestVeh ? `${latestVeh.year || ''} ${latestVeh.make || ''} ${latestVeh.model || ''} (${latestVeh.tireSize || 'Std tire'})`.trim() : '';
  const latestAddressStr = cust?.jobs?.[0]?.serviceAddress || cust?.address || fleet?.address || '';

  const handleApplyCustomerDetails = () => {
    if (!lookupResult) return;
    const targetName = cust?.fullName || fleet?.contactPerson || fleet?.name || '';
    if (targetName) setCustomerName(targetName);
    if (cust?.email) setCustomerEmail(cust.email);

    if (latestVeh) {
      const vehMakeModel = latestVeh.make ? `${latestVeh.make} ${latestVeh.model}`.trim() : '';
      if (vehMakeModel) setVehicleMakeModel(vehMakeModel);
      if (latestVeh.year) setVehicleYear(String(latestVeh.year));
      if (latestVeh.tireSize) setTireSize(latestVeh.tireSize);
      if (latestVeh.licensePlate) setLicensePlate(latestVeh.licensePlate);
    }

    if (latestAddressStr && !serviceAddress) {
      setServiceAddress(latestAddressStr);
    }

    toast.success(`Details filled in for ${targetName || 'this customer'}. Services were not changed.`);
    setDismissedLookup(true);
  };

  const resetForm = () => {
    setLookupResult(null);
    setDismissedLookup(false);
    setCustomerPhone('');
    setCustomerName('');
    setCustomerEmail('');
    setMakeUserAccount(true);
    setServiceAddress('');
    setServiceCoords({ latitude: null, longitude: null });
    setVehicleMakeModel('');
    setVehicleYear('');
    setLicensePlate('');
    setTireSize('225/65R17');
    setServiceItems([
      {
        serviceId: 'TIRE_REPAIR',
        serviceName: 'Tire Repair (Plug)',
        category: 'TIRE_SERVICE',
        unitPriceCents: 12000,
        quantity: 1,
      },
    ]);
    setArrivalWindow({ mode: 'ETA', estimatedArrivalMinutes: 30 });
    setUrgency('URGENT');
    setAssignedDriverId('');
    setPaymentMethod('POS');
    setUpfrontAmountInput('');
    setUpfrontReceiptUrl('');
    setAddressNotes('');
    setTireCount(1);
    setNotes('');
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (!customerPhone || !serviceAddress) {
      toast.error("Enter the caller's phone number and the breakdown address");
      return;
    }

    const phoneValidation = validateAndNormalizePhone(customerPhone, formCountry);
    if (!phoneValidation.isValid) {
      toast.error(phoneValidation.error || 'Enter a valid phone number');
      return;
    }

    if (serviceItems.length === 0) {
      toast.error('Add at least one service');
      return;
    }

    const subtotalCents = serviceItems.reduce(
      (sum, item) => sum + item.unitPriceCents * item.quantity,
      0
    );
    const taxCents = isTaxIncluded ? 0 : Math.round(subtotalCents * taxRate);
    const totalCents = subtotalCents + taxCents;

    const upfrontCents = upfrontAmountInput ? Math.round((parseFloat(upfrontAmountInput) || 0) * 100) : 0;

    const structuredNotes = [
      customerName ? `[Requested By: ${customerName.trim()}]` : '',
      addressNotes ? `[Address Notes: ${addressNotes.trim()}]` : '',
      notes ? notes.trim() : ''
    ].filter(Boolean).join(' ');

    try {
      await createJobMutation.mutateAsync({
        countryCode: formCountry,
        customerName: customerName || 'Valued Customer',
        customerPhone: phoneValidation.normalized,
        recipientName: customerName || 'Valued Customer',
        recipientPhone: phoneValidation.normalized,
        customerEmail: customerEmail || undefined,
        serviceAddress,
        serviceLatitude: serviceCoords.latitude,
        serviceLongitude: serviceCoords.longitude,
        serviceTimezone: serviceCoords.timezone,
        urgency,
        paymentMethod,
        driverId: assignedDriverId || undefined,
        upfrontAmountCents: upfrontCents,
        upfrontReceiptUrl: upfrontReceiptUrl.trim() || undefined,
        notes,
        problemNotes: structuredNotes || undefined,
        makeUserAccount,
        arrivalWindowStart: arrivalWindow.arrivalWindowStart || new Date(Date.now() + (arrivalWindow.estimatedArrivalMinutes || 30) * 60000).toISOString(),
        arrivalWindowEnd: arrivalWindow.arrivalWindowEnd || new Date(Date.now() + ((arrivalWindow.estimatedArrivalMinutes || 30) + 30) * 60000).toISOString(),
        estimatedArrivalMinutes: arrivalWindow.estimatedArrivalMinutes || 30,
        appointmentDate: arrivalWindow.appointmentDate || arrivalWindow.arrivalWindowStart || new Date(Date.now() + (arrivalWindow.estimatedArrivalMinutes || 30) * 60000).toISOString(),
        serviceItems: serviceItems.map((item) => ({
          serviceName: item.serviceName,
          category: item.category,
          unitPriceCents: item.unitPriceCents,
          quantity: item.quantity,
        })),
        subtotalCents,
        taxCents,
        totalCents,
        vehicle: {
          makeModel: vehicleMakeModel || 'Customer Vehicle',
          year: vehicleYear ? parseInt(vehicleYear, 10) : new Date().getFullYear(),
          tireSize,
          licensePlate: licensePlate || undefined,
        },
      });

      toast.success('Job created');
      resetForm();
      onClose();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Could not create the job. Try again.');
    }
  };

  // Keyboard navigation & Alt+Enter submit shortcut
  useKeyboardShortcuts({
    'Alt+Enter': () => {
      if (isOpen) handleSubmit();
    },
    'Alt+ArrowDown': () => {
      if (!isOpen) return;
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
      if (!isOpen) return;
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

  const handleClose = () => {
    resetForm();
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="New roadside job" maxWidth="max-w-3xl">
      <form ref={formRef} onSubmit={handleSubmit}>
        <div className="divide-y divide-slate-200">
          <FormSection title="Caller">
            <CountrySiloSelector
              country={formCountry}
              onChange={(c) => {
                setFormCountry(c);
                setServiceAddress('');
                setServiceCoords({ latitude: null, longitude: null });
                setCustomerPhone('');
              }}
            />
            <PhoneInputField
              value={customerPhone}
              onChange={(formatted) => {
                setCustomerPhone(formatted);
                setDismissedLookup(false);
              }}
              countryCode={formCountry}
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
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. John Smith"
                  required
                />
              </Field>
              <Field label="Email">
                <Input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="john@example.com"
                />
              </Field>
            </FieldGrid>
            <label className="flex cursor-pointer items-start gap-2 text-[13px] leading-5 text-slate-700">
              <input
                type="checkbox"
                checked={makeUserAccount}
                onChange={(e) => setMakeUserAccount(e.target.checked)}
                className="mt-0.5 size-4 shrink-0 cursor-pointer"
              />
              Create a customer account
            </label>
          </FormSection>

          <FormSection title="Location">
            <AddressFields
              label="Breakdown address"
              countryCode={formCountry}
              placeholder="Street address, or highway and mile marker"
              address={serviceAddress}
              onAddressChange={setServiceAddress}
              onSelectLocation={(loc) => {
                setServiceAddress(loc.address);
                setServiceCoords({
                  latitude: loc.latitude,
                  longitude: loc.longitude,
                  timezone: loc.timezone,
                });
              }}
              coords={serviceCoords}
              notes={addressNotes}
              onNotesChange={setAddressNotes}
              notesPlaceholder="e.g. Northbound shoulder past Exit 42, near the Esso station"
            />
          </FormSection>

          <FormSection title="Vehicle">
            <Field label="Make and model">
              <Input
                type="text"
                value={vehicleMakeModel}
                onChange={(e) => setVehicleMakeModel(e.target.value)}
                placeholder="e.g. Honda Civic"
              />
            </Field>
            <div className="grid grid-cols-2 items-start gap-4">
              <Field label="Year">
                <Input
                  type="number"
                  value={vehicleYear}
                  onChange={(e) => setVehicleYear(e.target.value)}
                  placeholder="2023"
                />
              </Field>
              <Field label="License plate">
                <Input
                  type="text"
                  value={licensePlate}
                  onChange={(e) => setLicensePlate(e.target.value.toUpperCase())}
                  placeholder="e.g. CZXP-921"
                />
              </Field>
            </div>
            <TireSizeField value={tireSize} onChange={setTireSize} commonSizes={COMMON_TIRE_SIZES} />
          </FormSection>

          <FormSection title="Services">
            <MultiServiceSelector
              title=""
              countryCode={formCountry}
              currencySymbol={currencySymbol}
              taxRate={taxRate}
              selectedItems={serviceItems}
              onChange={setServiceItems}
              isTaxIncluded={isTaxIncluded}
              onToggleTaxIncluded={setIsTaxIncluded}
              showTireSelector={true}
              tireCount={tireCount}
              onTireCountChange={(count) => {
                setTireCount(count);
                setServiceItems((prev) =>
                  prev.map((item) =>
                    item.category === 'TIRE_SERVICE' ? { ...item, quantity: count } : item
                  )
                );
              }}
            />
          </FormSection>

          <FormSection title="Arrival">
            <ArrivalFields
              arrivalWindow={arrivalWindow}
              onArrivalWindowChange={setArrivalWindow}
              urgency={urgency}
              onUrgencyChange={setUrgency}
              timezone={serviceCoords.timezone}
              countryCode={formCountry}
            />
          </FormSection>

          <FormSection title="Driver and notes">
            <FieldGrid>
              <Field label="Driver" hint={`${drivers.length} drivers in this region`}>
                <Select value={assignedDriverId} onChange={(e) => setAssignedDriverId(e.target.value)}>
                  <option value="">No driver yet, keep it pending</option>
                  {drivers.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.fullName} ({d.phone || 'No phone'}) · {d.assignedVehicle || 'Van'}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Notes for the driver">
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. On the shoulder with hazard lights on. Customer has the lug nut key."
                  rows={2}
                />
              </Field>
            </FieldGrid>
          </FormSection>

          <FormSection title="Deposit">
            <DepositFields
              currencySymbol={currencySymbol}
              amount={upfrontAmountInput}
              onAmountChange={setUpfrontAmountInput}
              hint="Leave empty if nothing was paid yet."
              receiptUrl={upfrontReceiptUrl}
              onReceiptUrlChange={setUpfrontReceiptUrl}
            />
          </FormSection>
        </div>

        <FormFooter
          sticky
          serviceItems={serviceItems}
          taxRate={taxRate}
          isTaxIncluded={isTaxIncluded}
          currencySymbol={currencySymbol}
        >
          <Button size="lg" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="lg" disabled={createJobMutation.isPending}>
            {createJobMutation.isPending ? 'Creating…' : 'Create job'}
            <SubmitShortcut />
          </Button>
        </FormFooter>
      </form>
    </Modal>
  );
}
