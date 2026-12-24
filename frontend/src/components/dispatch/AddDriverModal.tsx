import { useState } from 'react';
import { toast } from 'sonner';
import { User, Truck, Mail, Calendar, Clock, Lock, Loader2, CheckCircle2, Building2 } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { userService } from '../../services/userService';
import { useTenant } from '../../context/TenantContext';
import PhoneInputField from '../common/PhoneInputField';
import AddressAutocompleteInput from '../common/AddressAutocompleteInput';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Dialog from '../ui/Dialog';

interface AddDriverModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

/**
 * Render an internal technician or external contractor creation form when open;
 * notify onSuccess and close after creation succeeds.
 */
export default function AddDriverModal({ isOpen, onClose, onSuccess }: AddDriverModalProps) {
  const queryClient = useQueryClient();
  const { country } = useTenant();

  const [driverType, setDriverType] = useState<'INTERNAL' | 'EXTERNAL'>('INTERNAL');
  const [fullName, setFullName] = useState('');
  const [contractorCompany, setContractorCompany] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('Welcome123!');
  const [phone, setPhone] = useState('');
  const [countryCode, setCountryCode] = useState<'CA' | 'US' | 'UK'>((country as 'CA' | 'US' | 'UK') || 'CA');
  const [assignedVehicle, setAssignedVehicle] = useState('Mobile Service Rig');
  const [address, setAddress] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [workingDays, setWorkingDays] = useState('Monday - Saturday');
  const [workingHours, setWorkingHours] = useState('8:00 AM - 6:00 PM');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  /**
   * Validate driver details, create the selected driver type, and refresh drivers.
   * External contractors use an EXTERNAL vehicle tag. Notify and close on success;
   * show request failures as error toasts.
   */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (driverType === 'EXTERNAL') {
      if (!fullName.trim() || !phone.trim()) {
        toast.error('Please enter contractor name and phone number');
        return;
      }

      try {
        setIsSubmitting(true);
        const tag = contractorCompany.trim()
          ? `EXTERNAL: ${contractorCompany.trim()}`
          : 'EXTERNAL_CONTRACTOR';

        await userService.createUser({
          fullName: fullName.trim(),
          email: email.trim().toLowerCase() || undefined,
          role: 'DRIVER',
          countryCode,
          phone: phone.trim() || undefined,
          assignedVehicle: tag,
          address: address.trim() || undefined,
          latitude: coords?.lat,
          longitude: coords?.lng,
        });

        toast.success(`External contractor ${fullName} added successfully!`);
        queryClient.invalidateQueries({ queryKey: ['drivers'] });
        onSuccess?.();
        onClose();
      } catch (err: any) {
        toast.error(err?.response?.data?.message || 'Failed to create contractor');
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    // INTERNAL FLEET
    if (!fullName.trim() || !email.trim()) {
      toast.error('Please enter technician full name and email');
      return;
    }

    try {
      setIsSubmitting(true);
      await userService.createUser({
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        password,
        role: 'DRIVER',
        countryCode,
        phone: phone.trim() || undefined,
        assignedVehicle: assignedVehicle.trim() || undefined,
        address: address.trim() || undefined,
        latitude: coords?.lat,
        longitude: coords?.lng,
        workingDays: workingDays.trim() || undefined,
        workingHours: workingHours.trim() || undefined,
      });

      toast.success(`Technician ${fullName} added successfully!`);
      queryClient.invalidateQueries({ queryKey: ['drivers'] });
      onSuccess?.();
      onClose();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to create technician account');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      title={driverType === 'INTERNAL' ? 'Add Service Technician' : 'Add External Contractor'}
      description={
        driverType === 'INTERNAL'
          ? 'Internal staff account with technician portal access'
          : 'Outsourced contractor for road dispatch & overflow'
      }
      onClose={onClose}
      busy={isSubmitting}
      className="max-w-md"
    >
      {/* Driver Type Toggle */}
      <div className="p-1 mx-5 mt-4 bg-slate-100 rounded-xl flex items-center text-xs font-semibold">
        <button
          type="button"
          onClick={() => setDriverType('INTERNAL')}
          className={`flex-1 py-1.5 rounded-lg text-center transition cursor-pointer ${
            driverType === 'INTERNAL'
              ? 'bg-white text-slate-900 shadow-2xs font-bold'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Internal Fleet
        </button>
        <button
          type="button"
          onClick={() => setDriverType('EXTERNAL')}
          className={`flex-1 py-1.5 rounded-lg text-center transition cursor-pointer ${
            driverType === 'EXTERNAL'
              ? 'bg-white text-blue-700 shadow-2xs font-bold'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          External Contractor
        </button>
      </div>

      {/* Form Body */}
      <form onSubmit={handleSubmit}>
        <div className="p-5 space-y-3 text-xs">
          {/* Full Name & Region */}
          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2">
              <label className="font-semibold text-slate-700 block mb-1">
                {driverType === 'INTERNAL' ? 'Technician Name' : 'Contractor / Driver Name'} *
              </label>
              <div className="relative">
                <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={driverType === 'INTERNAL' ? 'e.g. Mike Henderson' : 'e.g. Bilkul Roadside'}
                  className="pl-8"
                />
              </div>
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Region</label>
              <Select
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value as 'CA' | 'US' | 'UK')}
              >
                <option value="CA">Canada (CA)</option>
                <option value="US">USA (US)</option>
                <option value="UK">UK (UK)</option>
              </Select>
            </div>
          </div>

          {/* External: Company Name */}
          {driverType === 'EXTERNAL' && (
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Company / Trade Name (Optional)</label>
              <div className="relative">
                <Building2 className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  type="text"
                  value={contractorCompany}
                  onChange={(e) => setContractorCompany(e.target.value)}
                  placeholder="e.g. Bilkul Towing & Recovery Inc."
                  className="pl-8"
                />
              </div>
            </div>
          )}

          {/* Phone (Normalized via PhoneInputField) */}
          <PhoneInputField
            value={phone}
            onChange={setPhone}
            countryCode={countryCode}
            label={driverType === 'INTERNAL' ? 'Mobile Phone' : 'Contractor Phone (E.164)'}
            required={driverType === 'EXTERNAL'}
          />

          {/* Email (Required for Internal, Optional for External) */}
          {driverType === 'INTERNAL' ? (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Email (Login ID) *</label>
                <div className="relative">
                  <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="tech@calltire.net"
                    className="pl-8"
                  />
                </div>
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Initial Password *</label>
                <div className="relative">
                  <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    type="text"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-8"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Contractor Email (Optional)</label>
              <div className="relative">
                <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="dispatch@bilkulltowing.com"
                  className="pl-8"
                />
              </div>
            </div>
          )}

          {/* Internal Rig Assignment */}
          {driverType === 'INTERNAL' && (
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Assigned Rig / Van</label>
              <div className="relative">
                <Truck className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  type="text"
                  value={assignedVehicle}
                  onChange={(e) => setAssignedVehicle(e.target.value)}
                  placeholder="e.g. Nissan NV 3500 HD - Unit #04"
                  className="pl-8"
                />
              </div>
            </div>
          )}

          {/* Base / Depot Address for Mapbox Road ETA */}
          <div>
            <label className="font-semibold text-slate-700 block mb-1">
              {driverType === 'INTERNAL' ? 'Depot / Base Address' : 'Base Depot / Starting Address (for ETA)'}
            </label>
            <AddressAutocompleteInput
              value={address}
              onChange={(val) => {
                setAddress(val);
                if (!val.trim()) setCoords(null);
              }}
              onSelectLocation={(loc) => {
                setAddress(loc.address);
                setCoords({ lat: loc.latitude, lng: loc.longitude });
              }}
              countryCode={countryCode}
              placeholder="e.g. 5050 Timberlea Blvd, Mississauga, ON"
              className="!py-2 !text-xs !rounded-xl"
            />
          </div>

          {/* Shift & Working Schedule (Internal only) */}
          {driverType === 'INTERNAL' && (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Working Days</label>
                <div className="relative">
                  <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    type="text"
                    value={workingDays}
                    onChange={(e) => setWorkingDays(e.target.value)}
                    className="pl-8"
                  />
                </div>
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Working Hours</label>
                <div className="relative">
                  <Clock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    type="text"
                    value={workingHours}
                    onChange={(e) => setWorkingHours(e.target.value)}
                    className="pl-8"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2.5 rounded-b-2xl">
          <Button
            type="button"
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={isSubmitting}
            variant="primary"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Creating...
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" />
                {driverType === 'INTERNAL' ? 'Save Technician' : 'Save Contractor'}
              </>
            )}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
