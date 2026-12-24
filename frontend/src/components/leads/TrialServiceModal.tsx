import { useEffect, useId, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { REGIONS, type RegionCode } from '../../constants/regions';
import { api } from '../../utils/api';
import { cleanText } from '../../utils/displayFormatters';
import Button from '../ui/Button';
import Dialog from '../ui/Dialog';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Textarea from '../ui/Textarea';

const LABEL = 'mb-1 block text-[13px] font-medium text-slate-700';

interface TrialServiceModalProps {
  lead: any | null;
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (params: {
    id: string;
    data: {
      unitNumber?: string;
      tireSizes?: string;
      location?: string;
      scheduledDate?: string;
      description?: string;
      driverId?: string;
      priceDollars?: number;
    };
  }) => void;
  isPending: boolean;
}

export default function TrialServiceModal({
  lead,
  isOpen,
  onClose,
  onSubmit,
  isPending,
}: TrialServiceModalProps) {
  const id = useId();
  const [form, setForm] = useState({
    unitNumber: '',
    tireSizes: '',
    location: '',
    scheduledDate: '',
    description: '',
    driverId: '',
    priceDollars: 0,
  });

  const { data: drivers = [] } = useQuery({
    queryKey: ['available-drivers', lead?.countryCode],
    queryFn: async () => {
      const res = await api.get(`/users?role=DRIVER&countryCode=${lead?.countryCode || 'CA'}`);
      return res.data?.data?.users || res.data?.data || [];
    },
    enabled: isOpen && !!lead,
  });

  useEffect(() => {
    if (lead) {
      setForm({
        unitNumber: '',
        tireSizes: lead.commonTireSizes || '',
        location: lead.address || '',
        scheduledDate: '',
        description: `Trial road service for prospective fleet onboarding: ${lead.companyName}`,
        driverId: '',
        priceDollars: 0,
      });
    }
  }, [lead]);

  if (!isOpen || !lead) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      id: lead.id,
      data: {
        unitNumber: form.unitNumber || undefined,
        tireSizes: form.tireSizes || undefined,
        location: form.location || undefined,
        scheduledDate: form.scheduledDate || undefined,
        description: form.description || undefined,
        driverId: form.driverId || undefined,
        priceDollars: Number(form.priceDollars) || 0,
      },
    });
  };

  const { symbol } = REGIONS[lead.countryCode as RegionCode] ?? REGIONS.CA;

  return (
    <Dialog
      title="Book a trial job"
      description={[cleanText(lead.companyName), lead.contactPerson, lead.phone].filter(Boolean).join(' · ')}
      onClose={onClose}
      closeOnBackdrop
    >
      <form onSubmit={handleSubmit}>
        <div className="space-y-4 px-4 py-4 sm:px-5">
          <div>
            <label htmlFor={`${id}-location`} className={LABEL}>
              Address
            </label>
            <Input
              id={`${id}-location`}
              placeholder="Yard or roadside address"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={`${id}-date`} className={LABEL}>
                Date and time
              </label>
              <Input
                id={`${id}-date`}
                type="datetime-local"
                value={form.scheduledDate}
                onChange={(e) => setForm({ ...form, scheduledDate: e.target.value })}
              />
            </div>
            <div>
              <label htmlFor={`${id}-driver`} className={LABEL}>
                Driver
              </label>
              <Select
                id={`${id}-driver`}
                value={form.driverId}
                onChange={(e) => setForm({ ...form, driverId: e.target.value })}
              >
                <option value="">Assign later</option>
                {drivers.map((d: any) => (
                  <option key={d.id} value={d.id}>
                    {d.fullName} ({d.phone || 'no phone'})
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label htmlFor={`${id}-unit`} className={LABEL}>
                Unit number
              </label>
              <Input
                id={`${id}-unit`}
                placeholder="For example 104"
                value={form.unitNumber}
                onChange={(e) => setForm({ ...form, unitNumber: e.target.value })}
              />
            </div>
            <div>
              <label htmlFor={`${id}-tire`} className={LABEL}>
                Tire size
              </label>
              <Input
                id={`${id}-tire`}
                placeholder="For example 11R22.5"
                value={form.tireSizes}
                onChange={(e) => setForm({ ...form, tireSizes: e.target.value })}
              />
            </div>
            <div>
              <label htmlFor={`${id}-price`} className={LABEL}>
                Price ({symbol})
              </label>
              <Input
                id={`${id}-price`}
                type="number"
                min="0"
                step="any"
                value={form.priceDollars}
                onChange={(e) => setForm({ ...form, priceDollars: Number(e.target.value) })}
              />
              {form.priceDollars === 0 && <p className="mt-1 text-xs text-slate-500">Free trial</p>}
            </div>
          </div>

          <div>
            <label htmlFor={`${id}-description`} className={LABEL}>
              Instructions for the driver
            </label>
            <Textarea
              id={`${id}-description`}
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-200 px-4 py-3 sm:px-5">
          <Button onClick={onClose} className="max-sm:min-h-11">
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={isPending} className="max-sm:min-h-11">
            {isPending ? 'Booking...' : 'Book trial job'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
