import type { ReactNode } from 'react';
import AddressAutocompleteInput from '../common/AddressAutocompleteInput';
import { ArrivalWindowSelector } from '../common/ArrivalWindowSelector';
import ChoiceButton from '../common/ChoiceButton';
import { DriverCombobox } from '../common/DriverCombobox';
import MultiServiceSelector from '../common/MultiServiceSelector';
import { VehicleCombobox } from '../common/VehicleCombobox';
import Button from '../ui/Button';
import Input from '../ui/Input';
import PageHeader from '../ui/PageHeader';
import Textarea from '../ui/Textarea';
import type { RegionConfig } from '../../constants/regions';
import { formatUnitLabel } from '../../utils/displayFormatters';
import DepositFields from './DepositFields';
import Field from './Field';
import { SECTION_TITLE } from './portalDisplay';
import UrgencyChoice, { type Urgency } from './UrgencyChoice';
import type { FleetBooking } from './useFleetBooking';

const TIRE_SIZES = ['11R22.5', '295/75R22.5', '275/70R22.5', '255/70R22.5', '225/70R19.5'];

const URGENCY_HINTS: Record<Urgency, string> = {
  URGENT: 'Broken down, needs help now',
  STANDARD: 'Yard, depot or planned stop',
  FUTURE: 'On a date you choose',
};

const URGENCY_SUMMARY: Record<Urgency, string> = {
  URGENT: 'Urgent',
  STANDARD: 'Standard',
  FUTURE: 'Scheduled',
};

interface FleetRequestFormProps {
  booking: FleetBooking;
  fleet: any;
  region: RegionConfig;
}

export default function FleetRequestForm({ booking, fleet, region }: FleetRequestFormProps) {
  const {
    bookingForm,
    setBookingForm,
    localReceiptPreview,
    setLocalReceiptPreview,
    arrivalWindow,
    setArrivalWindow,
    serviceItems,
    setServiceItems,
    driverOptions,
    vehicleOptions,
    handleDriverSelect,
    handleVehicleSelect,
    handleBookService,
    isSending,
  } = booking;
  const isUrgent = bookingForm.urgency === 'URGENT';

  const chooseUrgency = (urgency: Urgency) => {
    setBookingForm((prev) => ({ ...prev, urgency }));
    if (urgency === 'URGENT') {
      setArrivalWindow((prev) => ({ ...prev, mode: 'ETA', estimatedArrivalMinutes: 30 }));
    } else {
      setArrivalWindow((prev) => ({ ...prev, mode: 'WINDOW', estimatedArrivalMinutes: undefined }));
    }
  };

  const vehicleSummary = [bookingForm.unitNumber && formatUnitLabel(bookingForm.unitNumber), bookingForm.licensePlate]
    .filter(Boolean)
    .join(' · ');

  return (
    <div>
      <PageHeader title="Request service" />
      <form
        onSubmit={handleBookService}
        className="grid gap-4 sm:gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start xl:grid-cols-[minmax(0,1fr)_23rem]"
      >
        <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white px-4 sm:px-6">
          <Section title="When do you need us?">
            <UrgencyChoice value={bookingForm.urgency} onChange={chooseUrgency} hints={URGENCY_HINTS} />
            {isUrgent ? (
              <p className="text-[13px] leading-5 text-slate-600">
                Dispatch treats this as a priority. Estimated arrival is about 30 to 45 minutes.
              </p>
            ) : (
              <ArrivalWindowSelector
                value={arrivalWindow}
                timezone={fleet?.timezone || 'America/Toronto'}
                countryCode={region.code}
                onChange={setArrivalWindow}
                showPktWindow={false}
                hideModeToggle={true}
                hidePresets={true}
                hideSummaryStrip={true}
              />
            )}
          </Section>

          <Section title="What do you need?">
            <MultiServiceSelector
              items={serviceItems}
              onChange={setServiceItems}
              currencySymbol={region.symbol}
              taxRate={region.taxRate}
              discountPercent={fleet?.discountPercent || 0}
              discountLabel={fleet?.discountPercent ? `Fleet Contract Discount (-${fleet.discountPercent}%)` : undefined}
              allowPriceEdit={false}
              showTaxToggle={false}
              showTireSelector={true}
              tireCount={bookingForm.tireCount}
              onTireCountChange={(cnt) => setBookingForm((prev) => ({ ...prev, tireCount: cnt }))}
              title=""
              hidePricing={true}
            />
          </Section>

          <Section title="Vehicle and driver">
            <div className="grid gap-4 sm:grid-cols-2">
              <VehicleCombobox
                label="Vehicle"
                placeholder="Choose a vehicle"
                vehicles={vehicleOptions}
                selectedUnitNumber={bookingForm.unitNumber}
                selectedLicensePlate={bookingForm.licensePlate}
                selectedVehicleDetails={bookingForm.vehicleDetails}
                onSelect={handleVehicleSelect}
                onClear={() =>
                  setBookingForm((prev) => ({ ...prev, vehicleId: '', unitNumber: '', licensePlate: '', vehicleDetails: '' }))
                }
              />
              <Field label="Tire size">
                {(id) => (
                  <>
                    <Input
                      id={id}
                      type="text"
                      value={bookingForm.tireSize}
                      onChange={(e) => setBookingForm({ ...bookingForm, tireSize: e.target.value })}
                      placeholder="11R22.5 or 295/75R22.5"
                    />
                    <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Common tire sizes">
                      {TIRE_SIZES.map((size) => (
                        <ChoiceButton
                          key={size}
                          selected={bookingForm.tireSize === size}
                          onClick={() => setBookingForm((prev) => ({ ...prev, tireSize: size }))}
                          className="tabular-nums"
                        >
                          {size}
                        </ChoiceButton>
                      ))}
                    </div>
                  </>
                )}
              </Field>
              <DriverCombobox
                label="Driver or contact"
                placeholder="Choose a driver"
                drivers={driverOptions}
                selectedDriverName={bookingForm.recipientName}
                selectedDriverPhone={bookingForm.driverPhone}
                onSelect={handleDriverSelect}
                onClear={() => setBookingForm((prev) => ({ ...prev, driverId: '', recipientName: '', driverPhone: '' }))}
              />
              <Field label="Driver or contact phone">
                {(id) => (
                  <Input
                    id={id}
                    type="tel"
                    value={bookingForm.driverPhone}
                    onChange={(e) => setBookingForm({ ...bookingForm, driverPhone: e.target.value })}
                    placeholder={fleet?.contactPhone}
                  />
                )}
              </Field>
            </div>
          </Section>

          <Section title="Where is the vehicle?">
            <div>
              <p className="mb-1.5 text-xs font-medium text-slate-700">
                Address
              </p>
              <AddressAutocompleteInput
                value={bookingForm.address}
                countryCode={region.code}
                onChange={(val) => setBookingForm((prev) => ({ ...prev, address: val }))}
                onSelectLocation={(loc) => {
                  setBookingForm((prev) => ({
                    ...prev,
                    address: loc.address,
                    serviceLatitude: loc.latitude,
                    serviceLongitude: loc.longitude,
                    serviceTimezone: loc.timezone,
                  }));
                }}
                placeholder="Street, highway marker or yard"
                required
              />
            </div>
            <Field label="Wheel position and other notes">
              {(id) => (
                <Textarea
                  id={id}
                  value={bookingForm.notes}
                  onChange={(e) => setBookingForm({ ...bookingForm, notes: e.target.value })}
                  placeholder="Trailer right rear outer tire, parked on the shoulder with hazard lights on"
                  rows={3}
                />
              )}
            </Field>
          </Section>

          <Section title="Deposit (optional)">
            <DepositFields
              currencySymbol={region.symbol}
              amountCents={bookingForm.upfrontAmountCents}
              onAmountChange={(cents) => setBookingForm({ ...bookingForm, upfrontAmountCents: cents })}
              photoUrl={localReceiptPreview}
              onPhotoChange={setLocalReceiptPreview}
            />
          </Section>
        </div>

        <aside className="rounded-xl border border-slate-200 bg-white lg:sticky lg:top-0">
          <h2 className={`${SECTION_TITLE} border-b border-slate-200 px-4 py-3 sm:px-5`}>Your request</h2>
          <dl className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-3 gap-y-2 px-4 py-4 text-[13px] leading-5 sm:px-5">
            <Row label="Priority">{URGENCY_SUMMARY[bookingForm.urgency]}</Row>
            <Row label="Arrival">
              {isUrgent ? 'About 30 to 45 minutes' : arrivalWindow.displayLabel || 'Choose a time'}
            </Row>
            <Row label="Services">
              {serviceItems.length === 0
                ? 'None yet'
                : serviceItems.map((item, idx) => (
                    <span key={idx} className="block">
                      {item.serviceName} × {item.quantity}
                    </span>
                  ))}
            </Row>
            <Row label="Vehicle">{vehicleSummary || 'Not chosen'}</Row>
            <Row label="Tires">
              {bookingForm.tireCount} × {bookingForm.tireSize || 'size not given'}
            </Row>
            <Row label="Driver">{bookingForm.recipientName || 'Not chosen'}</Row>
            <Row label="Phone">{bookingForm.driverPhone || fleet?.contactPhone || 'Not given'}</Row>
            <Row label="Address">{bookingForm.address || 'Not given'}</Row>
            {bookingForm.upfrontAmountCents > 0 && (
              <Row label="Deposit">
                {region.symbol}
                {(bookingForm.upfrontAmountCents / 100).toFixed(2)}
              </Row>
            )}
          </dl>
          <div className="border-t border-slate-200 p-4 sm:px-5">
            <Button type="submit" variant="primary" size="lg" disabled={isSending} className="w-full">
              {isSending ? 'Sending…' : isUrgent ? 'Request urgent service' : 'Request service'}
            </Button>
          </div>
        </aside>
      </form>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-4 py-5 sm:py-6">
      <h2 className={SECTION_TITLE}>{title}</h2>
      {children}
    </section>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-slate-500">{label}</dt>
      <dd className="min-w-0 break-words font-medium text-slate-900">{children}</dd>
    </>
  );
}
