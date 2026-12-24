import type { ReactNode } from 'react';
import AddressAutocompleteInput from '../common/AddressAutocompleteInput';
import ChoiceButton from '../common/ChoiceButton';
import MultiServiceSelector from '../common/MultiServiceSelector';
import DepositFields from '../fleet-portal/DepositFields';
import Field from '../fleet-portal/Field';
import { SECTION_TITLE } from '../fleet-portal/portalDisplay';
import UrgencyChoice, { type Urgency } from '../fleet-portal/UrgencyChoice';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Textarea from '../ui/Textarea';
import type { RegionConfig } from '../../constants/regions';
import type { MemberBooking } from './useMemberBooking';

const URGENCY_HINTS: Record<Urgency, string> = {
  URGENT: 'Broken down. Arrival in about 30 to 45 minutes',
  STANDARD: 'Help today, not an emergency',
  FUTURE: 'On a date you choose',
};

const SUBMIT_LABELS: Record<Urgency, string> = {
  URGENT: 'Request urgent service',
  STANDARD: 'Request service',
  FUTURE: 'Schedule service',
};

interface MemberRequestFormProps {
  booking: MemberBooking;
  vehicles: any[];
  region: RegionConfig;
}

export default function MemberRequestForm({ booking, vehicles, region }: MemberRequestFormProps) {
  const { urgencyType, setServiceItems } = booking;
  const usesSavedVehicle = !booking.isNewVehicleInline && vehicles.length > 0;

  return (
    <form
      onSubmit={booking.handleSubmitBooking}
      className="max-w-2xl divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white px-4 sm:px-6"
    >
      <Section title="When do you need us?">
        <UrgencyChoice value={urgencyType} onChange={booking.setUrgencyType} hints={URGENCY_HINTS} />
        {urgencyType === 'FUTURE' && (
          <Field label="Date and time">
            {(id) => (
              <Input
                id={id}
                type="datetime-local"
                value={booking.appointmentDate}
                onChange={(e) => booking.setAppointmentDate(e.target.value)}
                required
              />
            )}
          </Field>
        )}
      </Section>

      <Section title="Which vehicle?">
        {vehicles.length > 0 && (
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="Saved or new vehicle">
            <ChoiceButton selected={usesSavedVehicle} onClick={() => booking.setIsNewVehicleInline(false)}>
              Your vehicles
            </ChoiceButton>
            <ChoiceButton selected={!usesSavedVehicle} onClick={() => booking.setIsNewVehicleInline(true)}>
              New vehicle
            </ChoiceButton>
          </div>
        )}
        {usesSavedVehicle ? (
          <SavedVehicle vehicles={vehicles} vehicleId={booking.vehicleId} onChange={booking.setVehicleId} />
        ) : (
          <NewVehicle value={booking.inlineVehicle} onChange={booking.setInlineVehicle} />
        )}
      </Section>

      <Section title="What do you need?">
        <MultiServiceSelector
          items={booking.serviceItems}
          onChange={setServiceItems}
          currencySymbol={region.symbol}
          hidePricing={true}
          showTireSelector={true}
          tireCount={booking.tireCount}
          onTireCountChange={(count) => {
            booking.setTireCount(count);
            setServiceItems((prev) =>
              prev.map((item) => (item.category === 'TIRE_SERVICE' ? { ...item, quantity: count } : item))
            );
          }}
          title=""
        />
      </Section>

      <Section title="Where are you?">
        <div>
          <p className="mb-1.5 text-xs font-medium text-slate-700">
            Address
          </p>
          <AddressAutocompleteInput
            value={booking.address}
            countryCode={region.code}
            onChange={(val) => booking.setAddress(val)}
            onSelectLocation={(loc) => {
              booking.setAddress(loc.address);
              booking.setCoords({ latitude: loc.latitude, longitude: loc.longitude, timezone: loc.timezone });
              if (loc.timezone) booking.setServiceTimezone(loc.timezone);
            }}
            placeholder="Street, or highway and direction"
            required
          />
        </div>
        <Field label="What happened? (optional)">
          {(id) => (
            <Textarea
              id={id}
              value={booking.notes}
              onChange={(e) => booking.setNotes(e.target.value)}
              placeholder="Front driver-side tire is flat, parked on the shoulder"
              rows={3}
            />
          )}
        </Field>
      </Section>

      <Section title="Deposit (optional)">
        <DepositFields
          currencySymbol={region.symbol}
          amountCents={booking.upfrontAmountCents}
          onAmountChange={booking.setUpfrontAmountCents}
          photoUrl={booking.localReceiptPreview}
          onPhotoChange={booking.setLocalReceiptPreview}
        />
      </Section>

      <div className="py-4 sm:py-5">
        <Button type="submit" variant="primary" size="lg" disabled={booking.isSending} className="w-full">
          {booking.isSending ? 'Sending…' : SUBMIT_LABELS[urgencyType]}
        </Button>
      </div>
    </form>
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

interface SavedVehicleProps {
  vehicles: any[];
  vehicleId: string;
  onChange: (vehicleId: string) => void;
}

function SavedVehicle({ vehicles, vehicleId, onChange }: SavedVehicleProps) {
  const selected = vehicles.find((v) => v.id === vehicleId);
  return (
    <div>
      <Select aria-label="Your vehicle" value={vehicleId} onChange={(e) => onChange(e.target.value)} required>
        <option value="">Choose a vehicle</option>
        {vehicles.map((v) => (
          <option key={v.id} value={v.id}>
            {[`${v.year} ${v.make} ${v.model}`, v.licensePlate].filter(Boolean).join(' · ')}
          </option>
        ))}
      </Select>
      {selected && (
        <p className="mt-1.5 break-words text-xs leading-4.5 text-slate-500">
          {[
            selected.licensePlate || 'No plate',
            `Tires ${selected.tireSize || 'TBD'}`,
            selected.color,
            selected.vin && `VIN ${selected.vin}`,
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
      )}
    </div>
  );
}

interface NewVehicleProps {
  value: MemberBooking['inlineVehicle'];
  onChange: MemberBooking['setInlineVehicle'];
}

function NewVehicle({ value, onChange }: NewVehicleProps) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3">
        <Field label="Make">
          {(id) => (
            <Input
              id={id}
              type="text"
              placeholder="Toyota"
              value={value.make}
              onChange={(e) => onChange((prev) => ({ ...prev, make: e.target.value }))}
              required
            />
          )}
        </Field>
        <Field label="Model">
          {(id) => (
            <Input
              id={id}
              type="text"
              placeholder="RAV4"
              value={value.model}
              onChange={(e) => onChange((prev) => ({ ...prev, model: e.target.value }))}
              required
            />
          )}
        </Field>
        <Field label="Year">
          {(id) => (
            <Input
              id={id}
              type="number"
              value={value.year}
              onChange={(e) => onChange((prev) => ({ ...prev, year: Number(e.target.value) }))}
              min={1980}
              max={new Date().getFullYear() + 1}
            />
          )}
        </Field>
        <Field label="Plate (optional)">
          {(id) => (
            <Input
              id={id}
              type="text"
              placeholder="ABCD-123"
              value={value.licensePlate}
              onChange={(e) => onChange((prev) => ({ ...prev, licensePlate: e.target.value.toUpperCase() }))}
              className="uppercase"
            />
          )}
        </Field>
        <Field label="Tire size (optional)">
          {(id) => (
            <Input
              id={id}
              type="text"
              placeholder="225/65R17"
              value={value.tireSize}
              onChange={(e) => onChange((prev) => ({ ...prev, tireSize: e.target.value }))}
            />
          )}
        </Field>
        <Field label="Color (optional)">
          {(id) => (
            <Input
              id={id}
              type="text"
              placeholder="Silver"
              value={value.color}
              onChange={(e) => onChange((prev) => ({ ...prev, color: e.target.value }))}
            />
          )}
        </Field>
      </div>
      <p className="text-xs leading-4.5 text-slate-500">We save it to your vehicles when you send the request.</p>
    </div>
  );
}
