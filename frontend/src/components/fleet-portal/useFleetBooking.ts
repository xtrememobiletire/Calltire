import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api } from '../../utils/api';
import type { ArrivalWindowData } from '../common/ArrivalWindowSelector';
import type { DriverOption } from '../common/DriverCombobox';
import type { SelectedServiceItem } from '../common/MultiServiceSelector';
import type { VehicleOption } from '../common/VehicleCombobox';

interface FleetBookingInput {
  fleet: any;
  vehicles: any[];
  drivers: any[];
  onBooked: () => void;
}

export type FleetBooking = ReturnType<typeof useFleetBooking>;

/** State and submit logic of the request form. Lives in the page, so a draft survives a tab change. */
export function useFleetBooking({ fleet, vehicles, drivers, onBooked }: FleetBookingInput) {
  const queryClient = useQueryClient();

  const [bookingForm, setBookingForm] = useState({
    urgency: 'STANDARD' as 'STANDARD' | 'URGENT' | 'FUTURE',
    appointmentDate: '',
    arrivalWindowStart: '',
    arrivalWindowEnd: '',
    estimatedArrivalMinutes: 30,
    driverId: '',
    recipientName: '',
    driverPhone: '',
    vehicleId: '',
    unitNumber: '',
    licensePlate: '',
    vehicleMake: '',
    vehicleModel: '',
    vehicleYear: '',
    vehicleDetails: '',
    tireCount: 1,
    tireSize: '11R22.5',
    address: '',
    addressNotes: '',
    requestedByName: '',
    upfrontAmountCents: 0,
    upfrontReceiptUrl: '',
    serviceLatitude: null as number | null,
    serviceLongitude: null as number | null,
    serviceTimezone: '',
    notes: '',
  });

  const [localReceiptPreview, setLocalReceiptPreview] = useState<string | null>(null);
  const [arrivalWindow, setArrivalWindow] = useState<ArrivalWindowData>({
    mode: 'WINDOW',
  });

  const [serviceItems, setServiceItems] = useState<SelectedServiceItem[]>([
    {
      serviceId: 'TIRE_REPAIR',
      serviceName: 'Flat Tire Repair (Plug)',
      category: 'TIRE_SERVICE',
      unitPriceCents: 12000,
      quantity: 1,
    },
  ]);

  // Start from the fleet's own address and phone once the account has loaded
  useEffect(() => {
    if (fleet?.address && !bookingForm.address) {
      setBookingForm((prev) => ({
        ...prev,
        address: fleet.address,
        serviceLatitude: fleet.latitude ?? prev.serviceLatitude,
        serviceLongitude: fleet.longitude ?? prev.serviceLongitude,
        driverPhone: fleet.contactPhone || fleet.phone || prev.driverPhone,
      }));
    }
  }, [fleet?.address, fleet?.contactPhone, fleet?.phone, fleet?.latitude, fleet?.longitude, bookingForm.address]);

  const bookServiceMutation = useMutation({
    mutationFn: async (payload: any) => {
      return await api.post('/fleet-portal/request-service', payload);
    },
    onSuccess: () => {
      toast.success('Request sent. Our dispatch team has it now.');
      queryClient.invalidateQueries({ queryKey: ['fleet-portal-jobs'] });
      queryClient.invalidateQueries({ queryKey: ['fleet-portal-dashboard'] });
      onBooked();
      setBookingForm((prev) => ({
        ...prev,
        appointmentDate: '',
        notes: '',
      }));
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || err.response?.data?.error || err.message || 'Could not send your request. Try again.');
    },
  });

  const driverOptions: DriverOption[] = useMemo(() => {
    return drivers.map((d: any) => ({
      id: d.id,
      name: d.fullName,
      phone: d.phone,
      vehicleId: d.vehicleId || d.vehicle?.id,
      unitNumber: d.vehicle?.unitNumber,
      licensePlate: d.licensePlate || d.vehicle?.licensePlate,
      vehicle: d.vehicle || null,
    }));
  }, [drivers]);

  const vehicleOptions: VehicleOption[] = useMemo(() => {
    return vehicles.map((v: any) => ({
      id: v.id,
      unitNumber: v.unitNumber,
      licensePlate: v.licensePlate,
      make: v.make,
      model: v.model,
      year: v.year,
      vin: v.vin,
    }));
  }, [vehicles]);

  const handleDriverSelect = (driver: { id?: string; name: string; phone: string; vehicleId?: string; unitNumber?: string; licensePlate?: string }) => {
    const matchedVeh = driver.vehicleId
      ? vehicles.find((v: any) => v.id === driver.vehicleId)
      : driver.licensePlate
      ? vehicles.find((v: any) => v.licensePlate?.toLowerCase() === driver.licensePlate?.toLowerCase())
      : null;

    setBookingForm((prev) => ({
      ...prev,
      driverId: driver.id || '',
      recipientName: driver.name,
      driverPhone: driver.phone || prev.driverPhone,
      vehicleId: matchedVeh?.id || prev.vehicleId,
      unitNumber: matchedVeh?.unitNumber || driver.unitNumber || prev.unitNumber,
      licensePlate: matchedVeh?.licensePlate || driver.licensePlate || prev.licensePlate,
      vehicleMake: matchedVeh?.make || prev.vehicleMake,
      vehicleModel: matchedVeh?.model || prev.vehicleModel,
      vehicleYear: matchedVeh?.year ? String(matchedVeh.year) : prev.vehicleYear,
      tireSize: matchedVeh?.tireSize || prev.tireSize,
    }));
  };

  const handleVehicleSelect = (veh: { id?: string; unitNumber: string; licensePlate: string; make?: string; model?: string; year?: number; description?: string }) => {
    const fullVeh = veh.id ? vehicles.find((v: any) => v.id === veh.id) : null;
    setBookingForm((prev) => ({
      ...prev,
      vehicleId: veh.id || '',
      unitNumber: veh.unitNumber,
      licensePlate: veh.licensePlate,
      vehicleMake: veh.make || fullVeh?.make || '',
      vehicleModel: veh.model || fullVeh?.model || '',
      vehicleYear: veh.year ? String(veh.year) : fullVeh?.year ? String(fullVeh.year) : '',
      vehicleDetails: veh.description || '',
      tireSize: fullVeh?.tireSize || prev.tireSize,
    }));
  };

  const handleBookService = (e: FormEvent) => {
    e.preventDefault();
    if (bookingForm.urgency === 'FUTURE' && !arrivalWindow.appointmentDate && !arrivalWindow.arrivalWindowStart) {
      toast.error('Choose a date and arrival time');
      return;
    }
    if (serviceItems.length === 0) {
      toast.error('Add at least one service');
      return;
    }
    const finalAddress = (bookingForm.address || fleet?.address || '').trim();
    if (!finalAddress) {
      toast.error('Enter the address where you need us');
      return;
    }

    const isUrgent = bookingForm.urgency === 'URGENT';
    const nowMs = Date.now();
    const finalAppointmentDate = isUrgent
      ? new Date(nowMs + 30 * 60000).toISOString()
      : arrivalWindow.appointmentDate || arrivalWindow.arrivalWindowStart || new Date().toISOString();
    const winStartIso = isUrgent
      ? new Date(nowMs + 30 * 60000).toISOString()
      : arrivalWindow.arrivalWindowStart || finalAppointmentDate;
    const winEndIso = isUrgent
      ? new Date(nowMs + 60 * 60000).toISOString()
      : arrivalWindow.arrivalWindowEnd || new Date(new Date(winStartIso).getTime() + 60 * 60000).toISOString();

    bookServiceMutation.mutate({
      urgency: bookingForm.urgency,
      appointmentDate: finalAppointmentDate,
      arrivalWindowStart: winStartIso,
      arrivalWindowEnd: winEndIso,
      estimatedArrivalMinutes: isUrgent ? 30 : null,
      address: finalAddress,
      serviceAddress: finalAddress,
      serviceLatitude: bookingForm.serviceLatitude,
      serviceLongitude: bookingForm.serviceLongitude,
      serviceTimezone: bookingForm.serviceTimezone,
      recipientName: bookingForm.recipientName || undefined,
      recipientPhone: bookingForm.driverPhone || fleet?.contactPhone || undefined,
      driverId: bookingForm.driverId || undefined,
      vehicleId: bookingForm.vehicleId || undefined,
      unitNumber: bookingForm.unitNumber || undefined,
      licensePlate: bookingForm.licensePlate || undefined,
      vehicleMake: bookingForm.vehicleMake || undefined,
      vehicleModel: bookingForm.vehicleModel || undefined,
      vehicleYear: bookingForm.vehicleYear ? Number(bookingForm.vehicleYear) : undefined,
      tireCount: bookingForm.tireCount,
      tireSize: bookingForm.tireSize,
      upfrontAmountCents: bookingForm.upfrontAmountCents > 0 ? bookingForm.upfrontAmountCents : undefined,
      problemNotes: bookingForm.notes || undefined,
      fleetId: fleet?.id,
      serviceItems: serviceItems.map((s) => ({
        serviceName: s.serviceName,
        category: s.category,
        unitPriceCents: s.unitPriceCents,
        quantity: s.quantity,
        notes: s.notes,
      })),
    });
  };

  return {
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
    isSending: bookServiceMutation.isPending,
  };
}
