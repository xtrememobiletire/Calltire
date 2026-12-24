import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import AddressAutocompleteInput from '../common/AddressAutocompleteInput';
import MultiServiceSelector, { type SelectedServiceItem } from '../common/MultiServiceSelector';
import { ArrivalWindowSelector, type ArrivalWindowData } from '../common/ArrivalWindowSelector';
import { Field, FieldGrid, FormSection, TireSizeField, UrgencyPicker } from '../pages/inbound/IntakeFields';
import { REGIONS } from '../../constants/regions';
import { useTenant } from '../../context/TenantContext';
import { useMapbox, DEFAULT_MAP_CENTER } from '../../hooks/useMapbox';
import { jobService } from '../../services/jobService';
import { userService, type UserItem } from '../../services/userService';
import { useQuery } from '@tanstack/react-query';
import mapboxgl from 'mapbox-gl';
import { toast } from 'sonner';
import { resolveTimezoneFromCoords } from '../../utils/date';
import Button from '../ui/Button';
import Dialog from '../ui/Dialog';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Textarea from '../ui/Textarea';

interface VerifyAddressModalProps {
  isOpen: boolean;
  onClose: () => void;
  booking: any;
  onSuccess?: () => void;
}

const COMMON_TIRE_SIZES = ['11R22.5', '295/75R22.5', '275/65R18', '225/65R17'];

export default function VerifyAddressModal({
  isOpen,
  onClose,
  booking,
  onSuccess,
}: VerifyAddressModalProps) {
  const navigate = useNavigate();
  const { country: tenantCountry } = useTenant();

  const countryCode = (booking?.countryCode || tenantCountry || 'CA') as 'CA' | 'US' | 'UK';
  const currencySymbol = REGIONS[countryCode].symbol;
  const taxRate = countryCode === 'CA' ? 0.13 : countryCode === 'UK' ? 0.20 : 0.08;

  // Address and contact
  const [serviceAddress, setServiceAddress] = useState<string>('');
  const [serviceCoords, setServiceCoords] = useState<{
    latitude: number | null;
    longitude: number | null;
    timezone?: string;
  }>({
    latitude: null,
    longitude: null,
  });
  const [recipientName, setRecipientName] = useState<string>('');
  const [recipientPhone, setRecipientPhone] = useState<string>('');

  // Vehicle
  const [vehicleMake, setVehicleMake] = useState<string>('');
  const [vehicleModel, setVehicleModel] = useState<string>('');
  const [vehicleYear, setVehicleYear] = useState<string>('');
  const [unitNumber, setUnitNumber] = useState<string>('');
  const [tireSize, setTireSize] = useState<string>('11R22.5');
  const [licensePlate, setLicensePlate] = useState<string>('');
  const [vehicleColor, setVehicleColor] = useState<string>('');

  // Arrival and services
  const [urgency, setUrgency] = useState<'URGENT' | 'STANDARD' | 'FUTURE'>('URGENT');
  const [arrivalWindow, setArrivalWindow] = useState<ArrivalWindowData>({
    mode: 'ETA',
    estimatedArrivalMinutes: 30,
  });
  const [serviceItems, setServiceItems] = useState<SelectedServiceItem[]>([
    {
      serviceId: 'TIRE_REPAIR',
      serviceName: 'Tire Repair (plug)',
      category: 'TIRE_SERVICE',
      unitPriceCents: 8000,
      quantity: 1,
    },
  ]);
  const [isTaxIncluded, setIsTaxIncluded] = useState<boolean>(false);

  // Payment, driver and notes
  const [assignedDriverId, setAssignedDriverId] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<string>('POS');
  const [problemNotes, setProblemNotes] = useState<string>('');
  const [upfrontAmountCents, setUpfrontAmountCents] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Query Available Regional Drivers for Technician Assignment
  const { data: drivers = [] } = useQuery<UserItem[]>({
    queryKey: ['drivers', countryCode],
    queryFn: () => userService.getDrivers(countryCode),
    enabled: isOpen,
  });

  const rawCustomerAddress = booking?.serviceAddress || booking?.locationAddress || '';
  const isFleet = booking?.source === 'FLEET_PORTAL' || Boolean(booking?.fleetId);
  const isMember = booking?.source === 'MEMBER_PORTAL' || booking?.customer?.customerType === 'MEMBERSHIP';

  const discountPercent = isFleet
    ? Math.max(0, Number(booking?.fleet?.discountPercent || 0))
    : isMember
    ? 10
    : 0;

  const discountLabel = isFleet
    ? `Contract discount (${discountPercent}%)`
    : isMember
    ? 'Member discount (10%)'
    : undefined;

  // Initialize state when booking opens
  useEffect(() => {
    if (booking) {
      setServiceAddress(rawCustomerAddress);
      setRecipientName(booking.recipientName || booking.customer?.fullName || booking.customer?.name || '');
      setRecipientPhone(booking.recipientPhone || booking.customer?.phone || '');

      const rawNotes = booking.problemNotes || booking.notes || '';
      const strippedNotes = rawNotes
        .replace(/\[Requested By:\s*[^\]]+\]\s*/g, '')
        .replace(/\[Address Notes:\s*[^\]]+\]\s*/g, '')
        .replace(/\[Fleet Self-Request\]\s*/g, '')
        .trim();
      setProblemNotes(strippedNotes);

      setUpfrontAmountCents(booking.upfrontAmountCents || booking.depositCents || 0);

      const lat = typeof booking.serviceLatitude === 'number' ? booking.serviceLatitude : null;
      const lng = typeof booking.serviceLongitude === 'number' ? booking.serviceLongitude : null;
      const tz = booking.serviceTimezone || resolveTimezoneFromCoords(lat, lng, countryCode);

      setServiceCoords({
        latitude: lat,
        longitude: lng,
        timezone: tz,
      });

      // Pre-fill vehicle specs
      const v = booking.vehicle;
      if (v) {
        setVehicleMake(v.make || '');
        setVehicleModel(v.model || '');
        setVehicleYear(v.year ? String(v.year) : '');
        setVehicleColor(v.color || (booking as any).vehicleColor || '');
        setUnitNumber(v.unitNumber || booking.unitNumber || '');
        setTireSize(v.tireSize || booking.tireSize || (isFleet ? '11R22.5' : '225/65R17'));
        setLicensePlate(v.licensePlate || booking.licensePlate || '');
      } else {
        setVehicleMake(booking.vehicleMake || '');
        setVehicleModel(booking.vehicleModel || '');
        setVehicleYear(booking.vehicleYear ? String(booking.vehicleYear) : '');
        setVehicleColor((booking as any).vehicleColor || '');
        setUnitNumber(booking.unitNumber || '');
        setTireSize(booking.tireSize || (isFleet ? '11R22.5' : '225/65R17'));
        setLicensePlate(booking.licensePlate || '');
      }

      // Pre-fill services
      if (booking.serviceItems && Array.isArray(booking.serviceItems) && booking.serviceItems.length > 0) {
        setServiceItems(
          booking.serviceItems.map((si: any) => ({
            serviceId: si.id || si.serviceName,
            serviceName: si.serviceName,
            category:
              si.category === 'ROADSIDE' || si.category === 'ROADSIDE_ASSISTANCE'
                ? 'ROADSIDE_ASSISTANCE'
                : si.category === 'MAINTENANCE'
                ? 'MAINTENANCE'
                : 'TIRE_SERVICE',
            unitPriceCents: si.unitPriceCents || 12000,
            quantity: si.quantity || 1,
            notes: si.notes || '',
          }))
        );
      } else {
        setServiceItems([
          {
            serviceId: 'TIRE_REPAIR',
            serviceName: isFleet ? 'Commercial Tire Repair' : 'Tire Repair (plug)',
            category: 'TIRE_SERVICE',
            unitPriceCents: isFleet ? 12000 : 8000,
            quantity: 1,
            notes: '',
          },
        ]);
      }

      // Timing & Urgency
      const rawUrg = String(booking.urgency || '').toUpperCase();
      if (rawUrg === 'URGENT' || rawUrg === 'EMERGENCY' || rawUrg === 'CRITICAL' || rawUrg === 'HIGH') {
        setUrgency('URGENT');
        setArrivalWindow({
          mode: 'ETA',
          estimatedArrivalMinutes: booking.estimatedArrivalMinutes || 30,
        });
      } else if (rawUrg === 'FUTURE' || rawUrg === 'LOW' || rawUrg === 'SCHEDULED') {
        setUrgency('FUTURE');
        setArrivalWindow({
          mode: 'WINDOW',
          appointmentDate: booking.appointmentDate || booking.scheduledAt,
          arrivalWindowStart: booking.arrivalWindowStart,
          arrivalWindowEnd: booking.arrivalWindowEnd,
        });
      } else {
        setUrgency('STANDARD');
        if (booking.appointmentDate || booking.arrivalWindowStart) {
          setArrivalWindow({
            mode: 'WINDOW',
            appointmentDate: booking.appointmentDate || booking.scheduledAt,
            arrivalWindowStart: booking.arrivalWindowStart,
            arrivalWindowEnd: booking.arrivalWindowEnd,
          });
        } else {
          setArrivalWindow({
            mode: 'ETA',
            estimatedArrivalMinutes: booking.estimatedArrivalMinutes || 30,
          });
        }
      }

      setPaymentMethod(booking.paymentMethod || (isFleet ? 'INVOICE_NET30' : 'POS'));
      setAssignedDriverId(booking.driverId || '');
    }
  }, [booking, rawCustomerAddress, countryCode, isFleet]);

  const initialCenter: [number, number] =
    serviceCoords.longitude && serviceCoords.latitude
      ? [serviceCoords.longitude, serviceCoords.latitude]
      : DEFAULT_MAP_CENTER;

  const { containerRef, map, isLoaded } = useMapbox({
    center: initialCenter,
    zoom: 12,
    interactive: true,
  });

  const markerRef = useRef<mapboxgl.Marker | null>(null);

  useEffect(() => {
    if (!map || !isLoaded) return;

    if (markerRef.current) {
      markerRef.current.remove();
    }

    if (serviceCoords.longitude && serviceCoords.latitude) {
      const coords: [number, number] = [serviceCoords.longitude, serviceCoords.latitude];
      const el = document.createElement('div');
      el.className =
        'size-8 rounded-full border-2 border-white bg-red-600 flex items-center justify-center text-white';
      el.innerHTML =
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>';

      markerRef.current = new mapboxgl.Marker(el)
        .setLngLat(coords)
        .setPopup(new mapboxgl.Popup({ offset: 12 }).setText(serviceAddress || 'Service address'))
        .addTo(map);

      map.flyTo({ center: coords, zoom: 14, duration: 600 });
    }
  }, [map, isLoaded, serviceCoords, serviceAddress]);

  const subtotalCents = serviceItems.reduce(
    (sum, item) => sum + item.unitPriceCents * item.quantity,
    0
  );
  const discountCents = Math.round(subtotalCents * (discountPercent / 100));

  const handleConfirm = async () => {
    if (!serviceAddress) {
      toast.error('Enter the service address');
      return;
    }

    if (!tireSize && !vehicleModel) {
      toast.error('Enter the tire size or the vehicle model');
      return;
    }

    if (serviceItems.length === 0) {
      toast.error('Add at least one service');
      return;
    }

    setIsSubmitting(true);
    try {
      const isEtaMode = urgency === 'URGENT' || arrivalWindow.mode === 'ETA';
      const nowMs = Date.now();
      const etaMinutes = arrivalWindow.estimatedArrivalMinutes || 30;

      const apptDateIso = isEtaMode
        ? new Date(nowMs + etaMinutes * 60000).toISOString()
        : arrivalWindow.appointmentDate || arrivalWindow.arrivalWindowStart || new Date().toISOString();

      const winStartIso = isEtaMode
        ? new Date(nowMs + etaMinutes * 60000).toISOString()
        : arrivalWindow.arrivalWindowStart || apptDateIso;

      const winEndIso = isEtaMode
        ? new Date(nowMs + (etaMinutes + 30) * 60000).toISOString()
        : arrivalWindow.arrivalWindowEnd || new Date(new Date(winStartIso).getTime() + 60 * 60000).toISOString();

      await jobService.verifyBookingAddress(booking.id, {
        serviceAddress,
        serviceLatitude: serviceCoords.latitude,
        serviceLongitude: serviceCoords.longitude,
        serviceTimezone: serviceCoords.timezone,
        appointmentDate: apptDateIso,
        arrivalWindowStart: winStartIso,
        arrivalWindowEnd: winEndIso,
        estimatedArrivalMinutes: isEtaMode ? etaMinutes : null,
        driverId: assignedDriverId || null,
        recipientName: recipientName || undefined,
        recipientPhone: recipientPhone || undefined,
        upfrontAmountCents: upfrontAmountCents > 0 ? upfrontAmountCents : undefined,
        problemNotes: problemNotes || undefined,
        urgency,
        paymentMethod,
        vehicleMake: vehicleMake || undefined,
        vehicleModel: vehicleModel || undefined,
        vehicleYear: vehicleYear ? Number(vehicleYear) : undefined,
        vehicleColor: vehicleColor || undefined,
        unitNumber: unitNumber || undefined,
        tireSize: tireSize || undefined,
        licensePlate: licensePlate && licensePlate.trim() ? licensePlate.trim().toUpperCase() : undefined,
        discountCents,
        serviceItems: serviceItems.map((item) => ({
          serviceName: item.serviceName,
          category:
            item.category === 'ROADSIDE_ASSISTANCE' || (item.category as string) === 'ROADSIDE'
              ? 'ROADSIDE_ASSISTANCE'
              : item.category === 'MAINTENANCE'
              ? 'MAINTENANCE'
              : 'TIRE_SERVICE',
          unitPriceCents: item.unitPriceCents,
          quantity: item.quantity,
          notes: item.notes || null,
        })),
      });

      const selectedDriver = drivers.find((d) => d.id === assignedDriverId);
      if (selectedDriver) {
        toast.success(`Booking confirmed and sent to ${selectedDriver.fullName}`);
      } else {
        toast.success('Booking confirmed. It is now in Jobs, without a driver.');
      }
      onSuccess?.();
      onClose();
      navigate('/jobs');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Could not confirm the booking. Try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen || !booking) return null;

  const source = isFleet
    ? `Fleet booking, ${booking.fleet?.name || 'company not recorded'}`
    : isMember
    ? `Member booking, ${recipientName || 'name not recorded'}`
    : 'Website booking';

  return (
    <Dialog
      title={`Check booking ${booking.jobCode || booking.jobNumber}`}
      description={source}
      onClose={onClose}
      busy={isSubmitting}
      closeOnBackdrop
      className="flex max-h-[calc(100dvh-1.5rem)] max-w-4xl flex-col overflow-hidden sm:max-h-[92dvh]"
    >
      <div className="flex-1 divide-y divide-slate-200 overflow-y-auto px-4 pt-4 sm:px-5 sm:pt-5">
        <FormSection title="Address and contact">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-4">
              {rawCustomerAddress && (
                <dl className="text-[13px] leading-5">
                  <dt className="text-xs text-slate-500">Address the customer entered</dt>
                  <dd className="break-words text-slate-900">{rawCustomerAddress}</dd>
                </dl>
              )}
              <Field
                label="Confirmed address"
                required
                hint={
                  serviceCoords.latitude && serviceCoords.longitude
                    ? `Found on the map: ${serviceCoords.latitude.toFixed(4)}, ${serviceCoords.longitude.toFixed(4)} (${serviceCoords.timezone || 'local time'})`
                    : 'Not on the map yet. Pick a suggestion from the list so the driver gets the exact spot.'
                }
              >
                <AddressAutocompleteInput
                  value={serviceAddress}
                  onChange={setServiceAddress}
                  onSelectLocation={(loc) => {
                    setServiceAddress(loc.address);
                    setServiceCoords({
                      latitude: loc.latitude,
                      longitude: loc.longitude,
                      timezone: loc.timezone,
                    });
                  }}
                  countryCode={countryCode}
                  placeholder="Street address, highway exit or landmark"
                />
              </Field>
              <FieldGrid>
                <Field label="Contact name">
                  <Input
                    type="text"
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    placeholder="Person at the vehicle"
                  />
                </Field>
                <Field label="Contact phone">
                  <Input
                    type="tel"
                    value={recipientPhone}
                    onChange={(e) => setRecipientPhone(e.target.value)}
                    placeholder="+1 (555) 000-0000"
                    className="tabular-nums"
                  />
                </Field>
              </FieldGrid>
            </div>
            <div
              ref={containerRef}
              role="region"
              aria-label="Map of the service address"
              className="relative h-56 w-full overflow-hidden rounded-lg border border-slate-200 md:h-full md:min-h-56"
            />
          </div>
        </FormSection>

        <FormSection title="Vehicle">
          <div className="grid grid-cols-2 items-start gap-4 sm:grid-cols-3">
            {isFleet && (
              <Field label="Unit number">
                <Input
                  type="text"
                  value={unitNumber}
                  onChange={(e) => setUnitNumber(e.target.value)}
                  placeholder="e.g. S-42"
                />
              </Field>
            )}
            <Field label="Year">
              <Input
                type="text"
                value={vehicleYear}
                onChange={(e) => setVehicleYear(e.target.value)}
                placeholder="2024"
              />
            </Field>
            <Field label="Make">
              <Input
                type="text"
                value={vehicleMake}
                onChange={(e) => setVehicleMake(e.target.value)}
                placeholder="e.g. Ford"
              />
            </Field>
            <Field label="Model">
              <Input
                type="text"
                value={vehicleModel}
                onChange={(e) => setVehicleModel(e.target.value)}
                placeholder="e.g. F-550"
              />
            </Field>
            <Field label="License plate">
              <Input
                type="text"
                value={licensePlate}
                onChange={(e) => setLicensePlate(e.target.value.toUpperCase())}
              />
            </Field>
            <Field label="Color">
              <Input
                type="text"
                value={vehicleColor}
                onChange={(e) => setVehicleColor(e.target.value)}
                placeholder="e.g. White"
              />
            </Field>
          </div>
          <TireSizeField value={tireSize} onChange={setTireSize} commonSizes={COMMON_TIRE_SIZES} />
        </FormSection>

        <FormSection title="Arrival">
          <UrgencyPicker
            value={urgency}
            onChange={(next) => {
              setUrgency(next);
              if (next === 'URGENT') {
                setArrivalWindow({ mode: 'ETA', estimatedArrivalMinutes: 30 });
              } else {
                setArrivalWindow((prev) => ({ ...prev, mode: 'WINDOW' }));
              }
            }}
          />
          <ArrivalWindowSelector
            value={arrivalWindow}
            onChange={setArrivalWindow}
            timezone={serviceCoords.timezone || booking?.serviceTimezone}
            countryCode={countryCode}
            hideModeToggle={true}
            showPktWindow={true}
          />
        </FormSection>

        <FormSection title="Services">
          <MultiServiceSelector
            items={serviceItems}
            onChange={setServiceItems}
            countryCode={countryCode}
            currencySymbol={currencySymbol}
            taxRate={taxRate}
            isTaxIncluded={isTaxIncluded}
            setIsTaxIncluded={setIsTaxIncluded}
            discountPercent={discountPercent}
            discountLabel={discountLabel}
            allowPriceEdit={true}
            title=""
          />
        </FormSection>

        <FormSection title="Payment, driver and notes">
          <FieldGrid>
            <Field label="Payment method">
              <Select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                {isFleet ? (
                  <>
                    <option value="INVOICE_NET30">Invoice, Net 30</option>
                    <option value="POS">Card on site</option>
                    <option value="E_TRANSFER">E-transfer</option>
                    <option value="CASH">Cash</option>
                  </>
                ) : (
                  <>
                    <option value="POS">Card on site</option>
                    <option value="E_TRANSFER">E-transfer</option>
                    <option value="CASH">Cash</option>
                    <option value="CREDIT_CARD">Saved credit card</option>
                  </>
                )}
              </Select>
            </Field>
            <Field label={`Deposit already paid (${currencySymbol})`}>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={upfrontAmountCents ? (upfrontAmountCents / 100).toFixed(2) : ''}
                onChange={(e) => setUpfrontAmountCents(Math.round((parseFloat(e.target.value) || 0) * 100))}
                placeholder="0.00"
                className="tabular-nums"
              />
            </Field>
            <Field label="Driver">
              <Select value={assignedDriverId} onChange={(e) => setAssignedDriverId(e.target.value)}>
                <option value="">No driver yet, keep it pending</option>
                {drivers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.fullName} {d.phone ? `(${d.phone})` : ''}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Notes for the driver">
              <Textarea
                value={problemNotes}
                onChange={(e) => setProblemNotes(e.target.value)}
                placeholder="e.g. Front left flat, gate code 4829, parked behind the warehouse"
                rows={2}
              />
            </Field>
          </FieldGrid>
        </FormSection>
      </div>

      <div className="flex shrink-0 justify-end gap-2 border-t border-slate-200 px-4 py-3 sm:px-5">
        <Button size="lg" onClick={onClose} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button variant="primary" size="lg" onClick={handleConfirm} disabled={isSubmitting}>
          {isSubmitting ? 'Confirming…' : assignedDriverId ? 'Confirm and send to driver' : 'Confirm booking'}
        </Button>
      </div>
    </Dialog>
  );
}
