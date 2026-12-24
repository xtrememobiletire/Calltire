import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import type { RegionCode } from '../../constants/regions';
import { api } from '../../utils/api';
import type { SelectedServiceItem } from '../common/MultiServiceSelector';

export type MemberBooking = ReturnType<typeof useMemberBooking>;

/** State and submit logic of the request form. Lives in the page, so a draft survives a change of screen. */
export function useMemberBooking(vehicles: any[], country: RegionCode) {
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [vehicleId, setVehicleId] = useState('');
  const [isNewVehicleInline, setIsNewVehicleInline] = useState(false);
  const [inlineVehicle, setInlineVehicle] = useState({
    year: new Date().getFullYear(),
    make: '',
    model: '',
    licensePlate: '',
    tireSize: '225/65R17',
    color: '',
  });
  const [urgencyType, setUrgencyType] = useState<'STANDARD' | 'URGENT' | 'FUTURE'>('URGENT');
  const [appointmentDate, setAppointmentDate] = useState('');
  const [address, setAddress] = useState('');
  const [upfrontAmountCents, setUpfrontAmountCents] = useState(0);
  const [tireCount, setTireCount] = useState<number>(1);
  const [coords, setCoords] = useState<{ latitude: number; longitude: number; timezone?: string } | null>(null);
  const [serviceTimezone, setServiceTimezone] = useState(Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Toronto');
  const [notes, setNotes] = useState('');
  const [localReceiptPreview, setLocalReceiptPreview] = useState<string | null>(null);
  const [serviceItems, setServiceItems] = useState<SelectedServiceItem[]>([
    {
      serviceId: 'TIRE_REPAIR',
      serviceName: 'Flat Tire Repair (Plug)',
      category: 'TIRE_SERVICE',
      unitPriceCents: 12000,
      quantity: 1,
    },
  ]);

  // Sync selected vehicle from navigation or default to first registered vehicle (or enable inline mode if 0 vehicles)
  useEffect(() => {
    const navVehId = (location.state as any)?.selectedVehicleId;
    if (navVehId) {
      setVehicleId(navVehId);
      setIsNewVehicleInline(false);
    } else if (vehicles.length > 0 && !vehicleId && !isNewVehicleInline) {
      setVehicleId(vehicles[0].id);
    } else if (vehicles.length === 0) {
      setIsNewVehicleInline(true);
    }
  }, [location.state, vehicles]);

  // If navigation passed a selectedVehicleId, pre-select it
  useEffect(() => {
    const passedVehicleId = (location.state as any)?.selectedVehicleId;
    if (passedVehicleId) {
      setVehicleId(passedVehicleId);
    } else if (!vehicleId && vehicles.length > 0) {
      setVehicleId(vehicles[0].id);
    }
  }, [location.state, vehicles]);

  const bookMemberService = useMutation({
    mutationFn: async (payload: any) => {
      return await api.post('/jobs', payload);
    },
    onSuccess: () => {
      toast.success('Request sent. Dispatch will confirm your arrival time.');
      queryClient.invalidateQueries({ queryKey: ['member-portal-jobs'] });
      navigate('/member/history');
      setAddress('');
      setCoords(null);
      setNotes('');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Could not send your request. Try again.');
    },
  });

  const handleSubmitBooking = async (e: FormEvent) => {
    e.preventDefault();
    if (!address.trim()) {
      toast.error('Enter the address where you need us');
      return;
    }
    if (urgencyType === 'FUTURE' && !appointmentDate) {
      toast.error('Choose a date and time');
      return;
    }
    if (serviceItems.length === 0) {
      toast.error('Add at least one service');
      return;
    }

    let targetVehicleId = vehicleId;
    let targetVehicle = vehicles.find((v: any) => v.id === vehicleId);
    let targetTireSize = targetVehicle?.tireSize || '225/65R17';

    // If member entered a new vehicle inline, save it to their vehicles first
    if (isNewVehicleInline || !targetVehicleId) {
      if (!inlineVehicle.make.trim() || !inlineVehicle.model.trim()) {
        toast.error('Enter the make and model of your vehicle');
        return;
      }
      try {
        const createdVehRes = await api.post('/member-portal/vehicles', inlineVehicle);
        const createdVeh = createdVehRes.data?.data;
        targetVehicleId = createdVeh?.id;
        targetVehicle = createdVeh;
        targetTireSize = inlineVehicle.tireSize || '225/65R17';
        queryClient.invalidateQueries({ queryKey: ['member-portal-vehicles'] });
      } catch (err: any) {
        toast.error(err?.response?.data?.message || 'Could not save your vehicle. Try again.');
        return;
      }
    }

    const isEmergency = urgencyType === 'URGENT';
    const isFuture = urgencyType === 'FUTURE';
    const nowIso = isEmergency
      ? new Date(Date.now() + 30 * 60000).toISOString()
      : isFuture && appointmentDate
      ? new Date(appointmentDate).toISOString()
      : new Date().toISOString();
    const endIso = new Date(new Date(nowIso).getTime() + 60 * 60000).toISOString();

    const subtotalCents = serviceItems.reduce((sum, item) => sum + item.unitPriceCents * item.quantity, 0);
    const discountCents = Math.round(subtotalCents * 0.10); // 10% member discount
    const netSubtotalCents = Math.max(0, subtotalCents - discountCents);
    const taxRate = country === 'CA' ? 0.13 : country === 'UK' ? 0.20 : 0.08;
    const taxAmountCents = Math.round(netSubtotalCents * taxRate);
    const totalCents = netSubtotalCents + taxAmountCents;

    bookMemberService.mutate({
      vehicleId: targetVehicleId,
      countryCode: country,
      serviceAddress: address.trim(),
      serviceLatitude: coords?.latitude || null,
      serviceLongitude: coords?.longitude || null,
      serviceTimezone: serviceTimezone || coords?.timezone || undefined,
      urgency: urgencyType,
      appointmentDate: nowIso,
      arrivalWindowStart: nowIso,
      arrivalWindowEnd: endIso,
      estimatedArrivalAt: nowIso,
      upfrontAmountCents: upfrontAmountCents || 0,
      subtotalCents,
      discountCents,
      taxAmountCents,
      totalCents,
      vehicle: targetVehicle ? {
        make: targetVehicle.make,
        model: targetVehicle.model,
        year: targetVehicle.year,
        tireSize: targetVehicle.tireSize,
        licensePlate: targetVehicle.licensePlate,
      } : {
        make: inlineVehicle.make,
        model: inlineVehicle.model,
        year: inlineVehicle.year,
        tireSize: targetTireSize,
        licensePlate: inlineVehicle.licensePlate,
      },
      vehicleMakeModel: targetVehicle ? `${targetVehicle.year || ''} ${targetVehicle.make} ${targetVehicle.model}`.trim() : `${inlineVehicle.year || ''} ${inlineVehicle.make} ${inlineVehicle.model}`.trim(),
      tireSize: targetTireSize,
      serviceItems: serviceItems.map((s) => ({
        serviceName: s.serviceName,
        category: s.category,
        quantity: s.quantity,
        unitPriceCents: s.unitPriceCents,
        notes: s.notes,
      })),
      problemNotes: notes ? notes.trim() : undefined,
      source: 'MEMBER_PORTAL',
    });
  };

  return {
    vehicleId,
    setVehicleId,
    isNewVehicleInline,
    setIsNewVehicleInline,
    inlineVehicle,
    setInlineVehicle,
    urgencyType,
    setUrgencyType,
    appointmentDate,
    setAppointmentDate,
    address,
    setAddress,
    upfrontAmountCents,
    setUpfrontAmountCents,
    tireCount,
    setTireCount,
    setCoords,
    setServiceTimezone,
    notes,
    setNotes,
    localReceiptPreview,
    setLocalReceiptPreview,
    serviceItems,
    setServiceItems,
    handleSubmitBooking,
    isSending: bookMemberService.isPending,
  };
}
