import React, { useState, useMemo, useRef } from 'react';
import PageHeader from '../components/ui/PageHeader';
import MultiServiceSelector, { type SelectedServiceItem } from '../components/common/MultiServiceSelector';
import type { ArrivalWindowData } from '../components/common/ArrivalWindowSelector';
import CountrySiloSelector from '../components/common/CountrySiloSelector';
import {
  FleetAccountFields,
  FleetDriverFields,
  FleetVehicleFields,
} from '../components/pages/inbound/FleetIntakeFields';
import {
  AddressFields,
  ArrivalFields,
  DepositFields,
  Field,
  FieldGrid,
  FormFooter,
  FormSection,
  SubmitShortcut,
  TireSizeField,
} from '../components/pages/inbound/IntakeFields';
import { REGIONS } from '../constants/regions';
import { useTenant } from '../context/TenantContext';
import { fleetService, type FleetDriverItem } from '../services/fleetService';
import { jobService } from '../services/jobService';
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';
import { formatAsYouType, validateAndNormalizePhone } from '../utils/phone';
import { resolveTimezoneFromCoords } from '../utils/date';
import Button from '../components/ui/Button';
import Textarea from '../components/ui/Textarea';

const COMMON_COMMERCIAL_TIRE_SIZES = ['11R22.5', '295/75R22.5', '275/65R18', '225/65R17'];

export default function FleetInbound() {
  const { country: tenantCountry } = useTenant();
  const formRef = useRef<HTMLFormElement>(null);

  // 1. Region (CA / US / UK)
  const [formCountry, setFormCountry] = useState<'CA' | 'US' | 'UK'>((tenantCountry as any) || 'CA');
  const currencySymbol = REGIONS[formCountry].symbol;
  const taxRate = formCountry === 'CA' ? 0.13 : formCountry === 'UK' ? 0.20 : 0.08;

  // 2. Fetch Fleets for current region
  const { data: fleetsResponse } = useQuery({
    queryKey: ['fleets', formCountry],
    queryFn: () => fleetService.getFleets({ countryCode: formCountry }),
  });

  const fleets = fleetsResponse?.data || [];

  // Form State
  const [isTrialRun, setIsTrialRun] = useState(false);
  const [prospectCompanyName, setProspectCompanyName] = useState('');
  const [selectedFleetId, setSelectedFleetId] = useState<string>('');
  const [selectedFleetDriverId, setSelectedFleetDriverId] = useState<string>('');
  const [driverName, setDriverName] = useState('');
  const [driverPhone, setDriverPhone] = useState('');

  // Vehicle Specs
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('');
  const [isManualVehicle, setIsManualVehicle] = useState(false);
  const [vehicleMake, setVehicleMake] = useState('');
  const [vehicleModel, setVehicleModel] = useState('');
  const [vehicleYear, setVehicleYear] = useState('');
  const [tireSize, setTireSize] = useState('11R22.5');
  const [licensePlate, setLicensePlate] = useState('');
  const [unitNumber, setUnitNumber] = useState('');

  // Location & Geocoding
  const [serviceAddress, setServiceAddress] = useState('');
  const [serviceCoords, setServiceCoords] = useState<{
    latitude: number | null;
    longitude: number | null;
    timezone?: string;
  }>({
    latitude: null,
    longitude: null,
  });

  // Commercial Work Order Services
  const [serviceItems, setServiceItems] = useState<SelectedServiceItem[]>([
    {
      serviceId: 'TIRE_SWAP_OFF_RIM',
      serviceName: 'Tire Swap (OFF RIM)',
      category: 'TIRE_SERVICE',
      unitPriceCents: 16000,
      quantity: 1,
    },
  ]);
  const [isTaxIncluded, setIsTaxIncluded] = useState(false);

  // Arrival Window & Timing
  const [arrivalWindow, setArrivalWindow] = useState<ArrivalWindowData>({ mode: 'ETA', estimatedArrivalMinutes: 30 });
  const [urgency, setUrgency] = useState<'URGENT' | 'STANDARD' | 'FUTURE'>('URGENT');
  const [notes, setNotes] = useState('');
  const [upfrontAmountDollars, setUpfrontAmountDollars] = useState('');
  const [addressNotes, setAddressNotes] = useState('');
  const [requestedByName, setRequestedByName] = useState('');
  const [upfrontReceiptUrl, setUpfrontReceiptUrl] = useState('');
  const [tireCount, setTireCount] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Success Confirmation State
  const [lastCreatedJob, setLastCreatedJob] = useState<any | null>(null);

  // Selected Fleet Object
  const selectedFleet = useMemo(() => {
    return fleets.find((f: any) => f.id === selectedFleetId);
  }, [fleets, selectedFleetId]);

  // Registered drivers for selected fleet
  const registeredFleetDrivers: FleetDriverItem[] = useMemo(() => {
    return selectedFleet?.drivers || [];
  }, [selectedFleet]);

  // Vehicles for selected fleet
  const fleetVehicles: any[] = useMemo(() => {
    return selectedFleet?.vehicles || [];
  }, [selectedFleet]);

  // Handle Fleet Selection
  const handleSelectFleet = (fleetId: string) => {
    setSelectedFleetId(fleetId);
    setSelectedFleetDriverId('');
    setSelectedVehicleId('');
    setIsManualVehicle(false);
    setVehicleMake('');
    setVehicleModel('');
    setVehicleYear('');
    setLicensePlate('');
    setUnitNumber('');
    setTireSize('11R22.5');
    setDriverName('');
    setDriverPhone('');

    const f = fleets.find((item: any) => item.id === fleetId);
    if (f) {
      if (f.latitude && f.longitude) {
        setServiceCoords((prev) => ({
          ...prev,
          timezone: resolveTimezoneFromCoords(f.latitude, f.longitude, formCountry),
        }));
      }
      if (Array.isArray(f.vehicles) && f.vehicles.length === 1) {
        handleSelectVehicle(f.vehicles[0].id, f.vehicles);
      }
    }
  };

  // Handle Registered Fleet Driver Selection
  const handleSelectFleetDriver = (driverId: string) => {
    setSelectedFleetDriverId(driverId);
    if (!driverId) return;

    const fd = registeredFleetDrivers.find((d) => d.id === driverId);
    if (fd) {
      setDriverName(fd.fullName || '');
      setDriverPhone(fd.phone ? formatAsYouType(fd.phone, formCountry) : '');

      if ((fd as any).vehicleId) {
        handleSelectVehicle((fd as any).vehicleId, fleetVehicles);
      } else if (fd.licensePlate) {
        const match = fleetVehicles.find((v) => v.licensePlate?.toLowerCase() === fd.licensePlate?.toLowerCase());
        if (match) handleSelectVehicle(match.id, fleetVehicles);
      }
    }
  };

  // Handle Vehicle Selection from Registry
  const handleSelectVehicle = (vehicleId: string, vehiclesList = fleetVehicles) => {
    setSelectedVehicleId(vehicleId);
    if (!vehicleId) return;

    const v = vehiclesList.find((item: any) => item.id === vehicleId);
    if (v) {
      setVehicleMake(v.make || '');
      setVehicleModel(v.model || '');
      setVehicleYear(v.year ? String(v.year) : '');
      setLicensePlate(v.licensePlate || '');
      setUnitNumber(v.unitNumber || '');
      if (v.tireSize) setTireSize(v.tireSize);
    }
  };

  const handleResetForm = () => {
    setSelectedFleetId('');
    setSelectedFleetDriverId('');
    setSelectedVehicleId('');
    setIsManualVehicle(false);
    setVehicleMake('');
    setVehicleModel('');
    setVehicleYear('');
    setTireSize('11R22.5');
    setLicensePlate('');
    setUnitNumber('');
    setDriverName('');
    setDriverPhone('');
    setServiceAddress('');
    setServiceCoords({ latitude: null, longitude: null });
    setServiceItems([
      {
        serviceId: 'TIRE_SWAP_OFF_RIM',
        serviceName: 'Tire Swap (OFF RIM)',
        category: 'TIRE_SERVICE',
        unitPriceCents: 16000,
        quantity: 1,
      },
    ]);
    setArrivalWindow({ mode: 'ETA', estimatedArrivalMinutes: 30 });
    setUrgency('URGENT');
    setNotes('');
    setUpfrontAmountDollars('');
    setUpfrontReceiptUrl('');
    setAddressNotes('');
    setRequestedByName('');
    setTireCount(1);
    setLastCreatedJob(null);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (!selectedFleetId && !(isTrialRun && prospectCompanyName.trim())) {
      toast.error('Choose a fleet account, or tick "Free trial job" and enter the company name');
      return;
    }
    if (!serviceAddress) {
      toast.error('Enter the breakdown address');
      return;
    }
    if (!driverName || !driverPhone) {
      toast.error("Enter the driver's name and phone number");
      return;
    }

    const phoneValidation = validateAndNormalizePhone(driverPhone, formCountry);
    if (!phoneValidation.isValid) {
      toast.error(phoneValidation.error || 'Enter a valid phone number for the driver');
      return;
    }

    if (serviceItems.length === 0) {
      toast.error('Add at least one service');
      return;
    }

    setIsSubmitting(true);
    try {
      const subtotalCents = serviceItems.reduce(
        (sum, item) => sum + item.unitPriceCents * item.quantity,
        0
      );
      const taxCents = isTaxIncluded ? 0 : Math.round(subtotalCents * taxRate);
      const totalCents = subtotalCents + taxCents;

      const upfrontCents = upfrontAmountDollars ? Math.round((parseFloat(upfrontAmountDollars) || 0) * 100) : 0;

      const structuredNotes = [
        requestedByName ? `[Requested By: ${requestedByName.trim()}]` : '',
        addressNotes ? `[Address Notes: ${addressNotes.trim()}]` : '',
        `Unit: ${unitNumber || 'N/A'}${notes ? ` | ${notes}` : ''}`,
      ].filter(Boolean).join(' ');

      const created = await jobService.createJob({
        countryCode: formCountry,
        fleetId: selectedFleetId || undefined,
        isTestService: isTrialRun,
        prospectCompanyName: isTrialRun && !selectedFleetId ? prospectCompanyName.trim() : undefined,
        recipientName: driverName,
        recipientPhone: phoneValidation.normalized,
        serviceAddress,
        serviceLatitude: serviceCoords.latitude ?? undefined,
        serviceLongitude: serviceCoords.longitude ?? undefined,
        serviceTimezone: serviceCoords.timezone,
        vehicleId: isManualVehicle ? undefined : selectedVehicleId || undefined,
        urgency,
        paymentMethod: 'INVOICE_NET30',
        source: 'FLEET_PORTAL',
        upfrontAmountCents: upfrontCents,
        upfrontReceiptUrl: upfrontReceiptUrl.trim() || undefined,
        notes: `Unit: ${unitNumber || 'N/A'}${notes ? ` | ${notes}` : ''}`,
        problemNotes: structuredNotes || undefined,
        arrivalWindowStart: arrivalWindow.arrivalWindowStart,
        arrivalWindowEnd: arrivalWindow.arrivalWindowEnd,
        estimatedArrivalMinutes: arrivalWindow.estimatedArrivalMinutes,
        appointmentDate: arrivalWindow.appointmentDate,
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
          make: vehicleMake || 'Commercial',
          model: vehicleModel || 'Unit',
          year: vehicleYear ? parseInt(vehicleYear, 10) : new Date().getFullYear(),
          tireSize,
          licensePlate: licensePlate || undefined,
          unitNumber: unitNumber || undefined,
        },
      });

      setLastCreatedJob(created);
      toast.success('Fleet job created');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Could not create the fleet job. Try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Keyboard navigation & Alt+Enter submit shortcut
  useKeyboardShortcuts({
    'Alt+Enter': () => {
      if (!lastCreatedJob) handleSubmit();
    },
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

  if (lastCreatedJob) {
    return (
      <div className="mx-auto max-w-3xl">
        <PageHeader title="Fleet intake" />
        <section role="status" className="rounded-xl border border-slate-200 bg-white px-4 py-14 text-center">
          <h2 className="text-[15px] font-semibold leading-6 text-slate-900">
            Fleet job {lastCreatedJob.jobCode} created
          </h2>
          <p className="mx-auto mt-1 max-w-md text-[13px] leading-5 text-slate-600">
            {[selectedFleet?.name || prospectCompanyName, serviceAddress].filter(Boolean).join(', ')}. Billed on Net 30
            terms.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Button size="lg" onClick={handleResetForm}>
              New fleet job
            </Button>
            <Link to="/fleet-jobs" className="btn-primary btn-lg">
              Open fleet jobs
            </Link>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Fleet intake" subtitle="Take a fleet call and create the job." />

      <form
        ref={formRef}
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5"
      >
        <div className="divide-y divide-slate-200">
          <FormSection title="Fleet account">
            <CountrySiloSelector
              country={formCountry}
              onChange={(c) => {
                setFormCountry(c);
                setSelectedFleetId('');
                setSelectedFleetDriverId('');
              }}
            />
            <FleetAccountFields
              fleets={fleets}
              selectedFleet={selectedFleet}
              selectedFleetId={selectedFleetId}
              onSelectFleet={handleSelectFleet}
              isTrialRun={isTrialRun}
              onTrialRunChange={(isTrial) => {
                setIsTrialRun(isTrial);
                if (isTrial) {
                  // A trial starts free of charge. The dispatcher can still edit the prices.
                  setServiceItems((prev) => prev.map((it) => ({ ...it, unitPriceCents: 0 })));
                }
              }}
              prospectCompanyName={prospectCompanyName}
              onProspectCompanyNameChange={setProspectCompanyName}
            />
          </FormSection>

          <FormSection title="Driver at the vehicle">
            <FleetDriverFields
              countryCode={formCountry}
              hasFleet={Boolean(selectedFleetId)}
              drivers={registeredFleetDrivers}
              selectedDriverId={selectedFleetDriverId}
              onSelectDriver={handleSelectFleetDriver}
              name={driverName}
              onNameChange={setDriverName}
              phone={driverPhone}
              onPhoneChange={setDriverPhone}
              requestedBy={requestedByName}
              onRequestedByChange={setRequestedByName}
            />
          </FormSection>

          <FormSection title="Location">
            <AddressFields
              label="Breakdown or yard address"
              countryCode={formCountry}
              placeholder="Yard, dock, or highway and mile marker"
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
              notesPlaceholder="e.g. Loading dock 14, gate code 4492"
            />
          </FormSection>

          <FormSection title="Vehicle">
            <FieldGrid>
              <FleetVehicleFields
                hasFleet={Boolean(selectedFleetId)}
                vehicles={fleetVehicles}
                selectedVehicleId={selectedVehicleId}
                onSelectVehicle={handleSelectVehicle}
                isManual={isManualVehicle}
                onManualChange={(isManual) => {
                  setIsManualVehicle(isManual);
                  if (isManual) setSelectedVehicleId('');
                }}
                unitNumber={unitNumber}
                onUnitNumberChange={setUnitNumber}
                licensePlate={licensePlate}
                onLicensePlateChange={setLicensePlate}
              />
              <TireSizeField value={tireSize} onChange={setTireSize} commonSizes={COMMON_COMMERCIAL_TIRE_SIZES} />
            </FieldGrid>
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

          <FormSection title="Notes">
            <Field label="PO number and instructions">
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. PO 99482. Driver waits in the tractor at dock 14."
                rows={2}
              />
            </Field>
          </FormSection>

          <FormSection title="Deposit">
            <DepositFields
              currencySymbol={currencySymbol}
              amount={upfrontAmountDollars}
              onAmountChange={setUpfrontAmountDollars}
              hint="Leave empty for normal Net 30 billing."
              receiptUrl={upfrontReceiptUrl}
              onReceiptUrlChange={setUpfrontReceiptUrl}
            />
          </FormSection>
        </div>

        <FormFooter
          serviceItems={serviceItems}
          taxRate={taxRate}
          isTaxIncluded={isTaxIncluded}
          currencySymbol={currencySymbol}
        >
          <Button size="lg" onClick={handleResetForm}>
            Clear form
          </Button>
          <Button type="submit" variant="primary" size="lg" disabled={isSubmitting}>
            {isSubmitting ? 'Creating…' : 'Create fleet job'}
            <SubmitShortcut />
          </Button>
        </FormFooter>
      </form>
    </div>
  );
}
