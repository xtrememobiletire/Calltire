import { useState } from 'react';
import { Users, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { formatAsYouType, validateAndNormalizePhone } from '../../utils/phone';
import Button from '../ui/Button';
import Input from '../ui/Input';
import { Table, Td, Th } from '../ui/Table';

export interface FleetDriverItem {
  fullName: string;
  phone: string;
  licensePlate?: string;
}

interface FleetDriversSectionProps {
  drivers: FleetDriverItem[];
  onAddDriver: (driver: FleetDriverItem) => void;
  onRemoveDriver: (index: number) => void;
  countryCode?: string;
}

export default function FleetDriversSection({
  drivers,
  onAddDriver,
  onRemoveDriver,
  countryCode = 'CA',
}: FleetDriversSectionProps) {
  const normCountry = (countryCode || 'CA').toUpperCase();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [licensePlate, setLicensePlate] = useState('');

  const phoneValidation = phone ? validateAndNormalizePhone(phone, normCountry) : null;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim()) {
      toast.error('Driver name and phone number are required');
      return;
    }

    const validation = validateAndNormalizePhone(phone, normCountry);
    if (!validation.isValid) {
      toast.error(validation.error || 'Please enter a valid driver phone number');
      return;
    }

    onAddDriver({
      fullName: fullName.trim(),
      phone: validation.normalized,
      licensePlate: licensePlate.trim().toUpperCase() || undefined,
    });

    setFullName('');
    setPhone('');
    setLicensePlate('');
  };

  return (
    <div className="space-y-4 text-xs">
      {/* Add New Driver Form */}
      <form onSubmit={handleAdd} className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-3">
        <div className="text-xs font-bold uppercase tracking-wider text-slate-500 font-mono flex items-center justify-between">
          <span>Enroll Fleet Driver / Operator</span>
          <span className="text-slate-400 font-normal">Optional now, addable anytime</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Driver Full Name *</label>
            <Input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Alex Henderson"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1 flex items-center justify-between">
              <span>Driver Mobile Phone *</span>
              <span className="text-xs font-mono text-slate-400">Dial: {normCountry === 'UK' ? '+44 (UK)' : '+1 (' + normCountry + ')'}</span>
            </label>
            <div className={`relative flex rounded-xl border transition-all overflow-hidden bg-white ${
              phone && phoneValidation && !phoneValidation.isValid
                ? 'border-red-400 focus-within:ring-2 focus-within:ring-red-500/20'
                : 'border-slate-200 focus-within:ring-2 focus-within:ring-red-500/20'
            }`}>
              <span className="inline-flex items-center px-2.5 text-xs font-mono font-bold text-slate-600 bg-slate-50 border-r border-slate-200 select-none">
                {normCountry === 'UK' ? '+44' : '+1'}
              </span>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(formatAsYouType(e.target.value, normCountry))}
                placeholder={normCountry === 'UK' ? '7123 456789' : '(416) 555-0201'}
                className="w-full px-2.5 py-1.5 text-xs font-mono font-bold text-slate-900 placeholder:text-slate-400 focus:outline-none bg-transparent"
              />
            </div>
            {phone && phoneValidation && !phoneValidation.isValid && (
              <p className="text-xs text-red-600 mt-0.5 font-medium">{phoneValidation.error}</p>
            )}
            {phone && phoneValidation && phoneValidation.isValid && (
              <p className="text-xs text-emerald-600 mt-0.5 font-mono font-semibold">✓ {phoneValidation.normalized}</p>
            )}
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Assigned Vehicle Plate</label>
            <Input
              type="text"
              value={licensePlate}
              onChange={(e) => setLicensePlate(e.target.value)}
              placeholder="e.g. AB12345"
              className="uppercase"
            />
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <Button
            type="submit"
            size="sm"
          >
            <Plus size={13} />
            <span>Add Driver to Roster</span>
          </Button>
        </div>
      </form>

      {/* Added Drivers Table */}
      <div className="space-y-2">
        <div className="text-xs font-bold text-slate-700 flex items-center justify-between">
          <span>Enrolled Drivers ({drivers.length})</span>
          {drivers.length > 0 && (
            <span className="text-xs text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 whitespace-nowrap">
              Ready to enroll
            </span>
          )}
        </div>

        {drivers.length === 0 ? (
          <div className="p-4 rounded-xl border border-dashed border-slate-200 text-center text-slate-400">
            <Users size={24} className="mx-auto mb-1 text-slate-300" />
            <p className="font-medium text-xs">No drivers added yet</p>
            <p className="text-xs">You can enroll drivers now or manage them later in the fleet portal.</p>
          </div>
        ) : (
          <Table framed>
              <thead>
                <tr>
                  <Th>Driver Name</Th>
                  <Th>Phone (E.164 Normalized)</Th>
                  <Th>Assigned Plate</Th>
                  <Th className="text-right">Action</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {drivers.map((d, idx) => (
                  <tr key={`${d.phone}-${idx}`} className="hover:bg-slate-50/60">
                    <Td className="font-semibold text-slate-900">{d.fullName}</Td>
                    <Td className="font-bold text-slate-800">
                      <span>{formatAsYouType(d.phone, normCountry)}</span>
                      <span className="ml-2 text-xs text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 font-normal whitespace-nowrap">
                        {d.phone}
                      </span>
                    </Td>
                    <Td className="font-bold text-slate-800">{d.licensePlate || '—'}</Td>
                    <Td className="text-right">
                      <button
                        type="button"
                        onClick={() => onRemoveDriver(idx)}
                        className="text-rose-500 hover:text-rose-700 p-1 rounded hover:bg-rose-50 transition cursor-pointer"
                        title="Remove driver"
                      >
                        <Trash2 size={13} />
                      </button>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
        )}
      </div>
    </div>
  );
}
