import type { FleetDriverItem } from '../../../services/fleetService';
import PhoneInputField from '../../common/PhoneInputField';
import Input from '../../ui/Input';
import Select from '../../ui/Select';
import { Field, FieldGrid } from './IntakeFields';

interface FleetAccountFieldsProps {
  fleets: any[];
  selectedFleet: any;
  selectedFleetId: string;
  onSelectFleet: (fleetId: string) => void;
  isTrialRun: boolean;
  onTrialRunChange: (isTrial: boolean) => void;
  prospectCompanyName: string;
  onProspectCompanyNameChange: (name: string) => void;
}

/** Fleet account that pays for the job, or the company name of a prospect on a free trial. */
export function FleetAccountFields({
  fleets,
  selectedFleet,
  selectedFleetId,
  onSelectFleet,
  isTrialRun,
  onTrialRunChange,
  prospectCompanyName,
  onProspectCompanyNameChange,
}: FleetAccountFieldsProps) {
  return (
    <>
      <Field
        label="Fleet account"
        required={!isTrialRun}
        hint={isTrialRun ? 'Leave empty if the company has no account yet.' : `${fleets.length} accounts in this region`}
      >
        <Select
          value={selectedFleetId}
          onChange={(e) => onSelectFleet(e.target.value)}
          required={!isTrialRun}
          autoFocus
        >
          <option value="">Choose a fleet account</option>
          {fleets.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name} {f.fleetCode ? `(${f.fleetCode})` : ''} · {f.vehicles?.length || 0} vehicles ·{' '}
              {f.drivers?.length || 0} drivers
            </option>
          ))}
        </Select>
      </Field>

      {selectedFleet && (
        <dl className="flex flex-wrap gap-x-8 gap-y-2 text-[13px] leading-5 text-slate-900">
          <div>
            <dt className="text-xs text-slate-500">Billing</dt>
            <dd>{selectedFleet.paymentTerms || 'Net 30 invoice'}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Company phone</dt>
            <dd className="tabular-nums">{selectedFleet.companyPhone || selectedFleet.phone || 'Not recorded'}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Contact</dt>
            <dd>{selectedFleet.contactPerson || 'Not recorded'}</dd>
          </div>
        </dl>
      )}

      <label className="flex cursor-pointer items-start gap-2 text-[13px] leading-5 text-slate-700">
        <input
          type="checkbox"
          checked={isTrialRun}
          onChange={(e) => onTrialRunChange(e.target.checked)}
          className="mt-0.5 size-4 shrink-0 cursor-pointer"
        />
        <span>
          Free trial job
          <span className="block text-xs text-slate-500">
            For a fleet account or a new company. Sets all prices to 0; you can still change them.
          </span>
        </span>
      </label>

      {isTrialRun && !selectedFleetId && (
        <Field label="Company name" required>
          <Input
            type="text"
            value={prospectCompanyName}
            onChange={(e) => onProspectCompanyNameChange(e.target.value)}
            placeholder="e.g. Maple Freight Ltd."
          />
        </Field>
      )}
    </>
  );
}

interface FleetDriverFieldsProps {
  countryCode: string;
  hasFleet: boolean;
  drivers: FleetDriverItem[];
  selectedDriverId: string;
  onSelectDriver: (driverId: string) => void;
  name: string;
  onNameChange: (name: string) => void;
  phone: string;
  onPhoneChange: (phone: string) => void;
  requestedBy: string;
  onRequestedByChange: (name: string) => void;
}

/** The person standing next to the vehicle, and who asked for the job. */
export function FleetDriverFields({
  countryCode,
  hasFleet,
  drivers,
  selectedDriverId,
  onSelectDriver,
  name,
  onNameChange,
  phone,
  onPhoneChange,
  requestedBy,
  onRequestedByChange,
}: FleetDriverFieldsProps) {
  let placeholder = 'Choose a driver, or type the details below';
  if (!hasFleet) placeholder = 'Choose a fleet account first';
  else if (drivers.length === 0) placeholder = 'No drivers on file, type the details below';

  return (
    <FieldGrid>
      <Field label="Driver on file" hint={hasFleet && drivers.length > 0 && `${drivers.length} on file`}>
        <Select value={selectedDriverId} onChange={(e) => onSelectDriver(e.target.value)} disabled={!hasFleet}>
          <option value="">{placeholder}</option>
          {drivers.map((d) => (
            <option key={d.id} value={d.id}>
              {d.fullName} ({d.phone}) {d.licenseNumber ? `· License ${d.licenseNumber}` : ''}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Driver name" required>
        <Input
          type="text"
          value={name}
          onChange={(e) => onNameChange(e.target.value)}
          placeholder="e.g. Mike Vance"
          required
        />
      </Field>
      <PhoneInputField
        value={phone}
        onChange={onPhoneChange}
        countryCode={countryCode}
        label="Driver phone"
        required
      />
      <Field label="Requested by">
        <Input
          type="text"
          value={requestedBy}
          onChange={(e) => onRequestedByChange(e.target.value)}
          placeholder="e.g. Sarah Connor, fleet manager"
        />
      </Field>
    </FieldGrid>
  );
}

interface FleetVehicleFieldsProps {
  hasFleet: boolean;
  vehicles: any[];
  selectedVehicleId: string;
  onSelectVehicle: (vehicleId: string) => void;
  isManual: boolean;
  onManualChange: (isManual: boolean) => void;
  unitNumber: string;
  onUnitNumberChange: (unit: string) => void;
  licensePlate: string;
  onLicensePlateChange: (plate: string) => void;
}

/** A vehicle from the fleet's list, or unit number and plate when it is not on that list. */
export function FleetVehicleFields({
  hasFleet,
  vehicles,
  selectedVehicleId,
  onSelectVehicle,
  isManual,
  onManualChange,
  unitNumber,
  onUnitNumberChange,
  licensePlate,
  onLicensePlateChange,
}: FleetVehicleFieldsProps) {
  return (
    <div className="space-y-3">
      {isManual ? (
        <div className="grid grid-cols-2 items-start gap-4">
          <Field label="Unit number">
            <Input
              type="text"
              value={unitNumber}
              onChange={(e) => onUnitNumberChange(e.target.value)}
              placeholder="e.g. TRK-402"
            />
          </Field>
          <Field label="License plate">
            <Input
              type="text"
              value={licensePlate}
              onChange={(e) => onLicensePlateChange(e.target.value.toUpperCase())}
              placeholder="e.g. 9812-FL"
            />
          </Field>
        </div>
      ) : (
        <Field label="Vehicle">
          <Select value={selectedVehicleId} onChange={(e) => onSelectVehicle(e.target.value)} disabled={!hasFleet}>
            <option value="">{hasFleet ? 'Choose a vehicle' : 'Choose a fleet account first'}</option>
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.unitNumber ? `Unit ${v.unitNumber} · ` : ''}
                {v.year} {v.make} {v.model} · Plate {v.licensePlate || 'not recorded'} · {v.tireSize || '11R22.5'}
              </option>
            ))}
          </Select>
        </Field>
      )}
      <label className="flex cursor-pointer items-center gap-2 text-[13px] text-slate-700">
        <input
          type="checkbox"
          checked={isManual}
          onChange={(e) => onManualChange(e.target.checked)}
          className="size-4 shrink-0 cursor-pointer"
        />
        Not on the list, or a rental
      </label>
    </div>
  );
}
