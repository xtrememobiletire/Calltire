import type { FormEvent } from 'react';
import Field from '../fleet-portal/Field';
import { TOUCH } from '../fleet-portal/portalDisplay';
import Button from '../ui/Button';
import Dialog from '../ui/Dialog';
import Input from '../ui/Input';

export interface NewMemberVehicle {
  make: string;
  model: string;
  year: number;
  licensePlate: string;
  tireSize: string;
  color: string;
  vin: string;
}

interface MemberVehicleDialogProps {
  value: NewMemberVehicle;
  onChange: (vehicle: NewMemberVehicle) => void;
  isSaving: boolean;
  onSubmit: (e: FormEvent) => void;
  onClose: () => void;
}

export default function MemberVehicleDialog({ value, onChange, isSaving, onSubmit, onClose }: MemberVehicleDialogProps) {
  const set = (change: Partial<NewMemberVehicle>) => onChange({ ...value, ...change });

  return (
    <Dialog title="Add vehicle" onClose={onClose} className="max-w-md">
      <form onSubmit={onSubmit}>
        <div className="grid grid-cols-2 gap-x-3 gap-y-4 p-4 sm:p-5">
          <Field label="Make">
            {(id) => (
              <Input
                id={id}
                type="text"
                value={value.make}
                onChange={(e) => set({ make: e.target.value })}
                placeholder="Toyota"
                required
              />
            )}
          </Field>
          <Field label="Model">
            {(id) => (
              <Input
                id={id}
                type="text"
                value={value.model}
                onChange={(e) => set({ model: e.target.value })}
                placeholder="RAV4"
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
                onChange={(e) => set({ year: Number(e.target.value) })}
                min="1980"
                max={new Date().getFullYear() + 1}
              />
            )}
          </Field>
          <Field label="Plate (optional)">
            {(id) => (
              <Input
                id={id}
                type="text"
                value={value.licensePlate}
                onChange={(e) => set({ licensePlate: e.target.value.toUpperCase() })}
                placeholder="ABCD-123"
                className="uppercase"
              />
            )}
          </Field>
          <Field label="Tire size (optional)">
            {(id) => (
              <Input
                id={id}
                type="text"
                value={value.tireSize}
                onChange={(e) => set({ tireSize: e.target.value })}
                placeholder="225/65R17"
              />
            )}
          </Field>
          <Field label="Color (optional)">
            {(id) => (
              <Input
                id={id}
                type="text"
                value={value.color}
                onChange={(e) => set({ color: e.target.value })}
                placeholder="Silver"
              />
            )}
          </Field>
          <Field label="VIN (optional)" className="col-span-2">
            {(id) => (
              <Input
                id={id}
                type="text"
                value={value.vin}
                onChange={(e) => set({ vin: e.target.value.toUpperCase() })}
                placeholder="17 characters"
                className="uppercase"
              />
            )}
          </Field>
        </div>
        <div className="flex justify-end gap-2 border-t border-slate-200 px-4 py-3 sm:px-5">
          <Button onClick={onClose} className={TOUCH}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={isSaving} className={TOUCH}>
            {isSaving ? 'Saving…' : 'Add vehicle'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
