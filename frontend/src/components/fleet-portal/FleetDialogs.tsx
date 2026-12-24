import type { FormEvent, ReactNode } from 'react';
import Button from '../ui/Button';
import Dialog from '../ui/Dialog';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Field from './Field';
import { TOUCH } from './portalDisplay';

export interface NewVehicle {
  unitNumber: string;
  year: number;
  make: string;
  model: string;
  licensePlate: string;
  tireSize: string;
  vin: string;
}

export interface NewDriver {
  fullName: string;
  phone: string;
  licensePlate: string;
}

interface FormDialogProps {
  title: string;
  submitLabel: string;
  busyLabel: string;
  busy: boolean;
  onSubmit: () => void;
  onClose: () => void;
  children: ReactNode;
}

function FormDialog({ title, submitLabel, busyLabel, busy, onSubmit, onClose, children }: FormDialogProps) {
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit();
  };
  return (
    <Dialog title={title} onClose={onClose} busy={busy} className="max-w-md">
      <form onSubmit={handleSubmit}>
        <div className="space-y-4 p-4 sm:p-5">{children}</div>
        <div className="flex justify-end gap-2 border-t border-slate-200 px-4 py-3 sm:px-5">
          <Button onClick={onClose} disabled={busy} className={TOUCH}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={busy} className={TOUCH}>
            {busy ? busyLabel : submitLabel}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

interface AddVehicleDialogProps {
  value: NewVehicle;
  onChange: (vehicle: NewVehicle) => void;
  busy: boolean;
  onSubmit: () => void;
  onClose: () => void;
}

export function AddVehicleDialog({ value, onChange, busy, onSubmit, onClose }: AddVehicleDialogProps) {
  const set = (change: Partial<NewVehicle>) => onChange({ ...value, ...change });
  return (
    <FormDialog
      title="Add vehicle"
      submitLabel="Add vehicle"
      busyLabel="Adding…"
      busy={busy}
      onSubmit={onSubmit}
      onClose={onClose}
    >
      <div className="grid grid-cols-2 gap-x-3 gap-y-4">
        <Field label="Make">
          {(id) => (
            <Input
              id={id}
              type="text"
              required
              placeholder="Freightliner"
              value={value.make}
              onChange={(e) => set({ make: e.target.value })}
            />
          )}
        </Field>
        <Field label="Model">
          {(id) => (
            <Input
              id={id}
              type="text"
              required
              placeholder="Cascadia"
              value={value.model}
              onChange={(e) => set({ model: e.target.value })}
            />
          )}
        </Field>
        <Field label="Year">
          {(id) => (
            <Input id={id} type="number" value={value.year} onChange={(e) => set({ year: Number(e.target.value) })} />
          )}
        </Field>
        <Field label="Tire size">
          {(id) => (
            <Input
              id={id}
              type="text"
              required
              placeholder="11R22.5"
              value={value.tireSize}
              onChange={(e) => set({ tireSize: e.target.value })}
            />
          )}
        </Field>
        <Field label="Unit (optional)">
          {(id) => (
            <Input
              id={id}
              type="text"
              placeholder="18"
              value={value.unitNumber}
              onChange={(e) => set({ unitNumber: e.target.value })}
            />
          )}
        </Field>
        <Field label="Plate (optional)">
          {(id) => (
            <Input
              id={id}
              type="text"
              placeholder="KT-20"
              value={value.licensePlate}
              onChange={(e) => set({ licensePlate: e.target.value })}
              className="uppercase"
            />
          )}
        </Field>
        <Field label="VIN (optional)" className="col-span-2">
          {(id) => (
            <Input
              id={id}
              type="text"
              placeholder="17 characters"
              value={value.vin}
              onChange={(e) => set({ vin: e.target.value })}
              className="uppercase"
            />
          )}
        </Field>
      </div>
    </FormDialog>
  );
}

interface VehicleSelectProps {
  id: string;
  value: string;
  onChange: (plate: string) => void;
  vehicles: any[];
}

function VehicleSelect({ id, value, onChange, vehicles }: VehicleSelectProps) {
  return (
    <Select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">No vehicle</option>
      {vehicles.map((v) => (
        <option key={v.id} value={v.licensePlate || `${v.make} ${v.model}`}>
          {[v.licensePlate, `${v.year} ${v.make} ${v.model}`, v.tireSize].filter(Boolean).join(' · ')}
        </option>
      ))}
    </Select>
  );
}

function NewVehicleButton({ onClick }: { onClick: () => void }) {
  return (
    <Button variant="ghost" size="sm" onClick={onClick} className="-my-1.5 max-sm:min-h-10">
      Add new vehicle
    </Button>
  );
}

interface AddDriverDialogProps {
  value: NewDriver;
  onChange: (driver: NewDriver) => void;
  vehicles: any[];
  busy: boolean;
  onAddVehicle: () => void;
  onSubmit: () => void;
  onClose: () => void;
}

export function AddDriverDialog({
  value,
  onChange,
  vehicles,
  busy,
  onAddVehicle,
  onSubmit,
  onClose,
}: AddDriverDialogProps) {
  const set = (change: Partial<NewDriver>) => onChange({ ...value, ...change });
  return (
    <FormDialog
      title="Add driver"
      submitLabel="Add driver"
      busyLabel="Adding…"
      busy={busy}
      onSubmit={onSubmit}
      onClose={onClose}
    >
      <Field label="Full name">
        {(id) => (
          <Input
            id={id}
            type="text"
            required
            placeholder="John Doe"
            value={value.fullName}
            onChange={(e) => set({ fullName: e.target.value })}
          />
        )}
      </Field>
      <Field label="Phone they will call from">
        {(id) => (
          <Input
            id={id}
            type="tel"
            required
            placeholder="+17035550199"
            value={value.phone}
            onChange={(e) => set({ phone: e.target.value })}
          />
        )}
      </Field>
      <Field label="Vehicle (optional)" action={<NewVehicleButton onClick={onAddVehicle} />}>
        {(id) => (
          <VehicleSelect
            id={id}
            value={value.licensePlate}
            onChange={(licensePlate) => set({ licensePlate })}
            vehicles={vehicles}
          />
        )}
      </Field>
    </FormDialog>
  );
}

interface AssignVehicleDialogProps {
  driverName: string;
  plate: string;
  onPlateChange: (plate: string) => void;
  vehicles: any[];
  busy: boolean;
  onAddVehicle: () => void;
  onSubmit: () => void;
  onClose: () => void;
}

export function AssignVehicleDialog({
  driverName,
  plate,
  onPlateChange,
  vehicles,
  busy,
  onAddVehicle,
  onSubmit,
  onClose,
}: AssignVehicleDialogProps) {
  return (
    <FormDialog
      title={`Vehicle for ${driverName}`}
      submitLabel="Save"
      busyLabel="Saving…"
      busy={busy}
      onSubmit={onSubmit}
      onClose={onClose}
    >
      <Field label="Your vehicles" action={<NewVehicleButton onClick={onAddVehicle} />}>
        {(id) => <VehicleSelect id={id} value={plate} onChange={onPlateChange} vehicles={vehicles} />}
      </Field>
      <Field label="Or type a plate">
        {(id) => (
          <Input
            id={id}
            type="text"
            placeholder="KT-15"
            value={plate}
            onChange={(e) => onPlateChange(e.target.value)}
            className="uppercase"
          />
        )}
      </Field>
    </FormDialog>
  );
}
