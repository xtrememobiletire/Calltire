import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { AddDriverDialog, AddVehicleDialog, AssignVehicleDialog, type NewDriver, type NewVehicle } from '../components/fleet-portal/FleetDialogs';
import FleetDrivers from '../components/fleet-portal/FleetDrivers';
import FleetInvoices from '../components/fleet-portal/FleetInvoices';
import FleetOverview from '../components/fleet-portal/FleetOverview';
import FleetRequestForm from '../components/fleet-portal/FleetRequestForm';
import FleetRequests from '../components/fleet-portal/FleetRequests';
import FleetShell, { type FleetTab } from '../components/fleet-portal/FleetShell';
import FleetVehicles from '../components/fleet-portal/FleetVehicles';
import { useFleetBooking } from '../components/fleet-portal/useFleetBooking';
import InvoicePdfModal from '../components/invoices/InvoicePdfModal';
import StatusDot from '../components/ui/StatusDot';
import { REGIONS, type RegionCode } from '../constants/regions';
import { useSocket } from '../context/SocketContext';
import { useTenant } from '../context/TenantContext';
import { api } from '../utils/api';

/** Portal for fleet companies. Holds the data and drafts; every tab draws from it. */
export default function FleetDashboard() {
  const { country: tenantCountry } = useTenant();
  const { socket } = useSocket();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<FleetTab>('dashboard');
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);
  const [pendingSearch, setPendingSearch] = useState('');
  const [paidSearch, setPaidSearch] = useState('');
  const [vehicleSearch, setVehicleSearch] = useState('');

  // Modals for adding vehicle, driver, and assigning vehicle
  const [isAddVehicleOpen, setIsAddVehicleOpen] = useState(false);
  const [isAddDriverOpen, setIsAddDriverOpen] = useState(false);
  const [isAssignVehicleOpen, setIsAssignVehicleOpen] = useState(false);
  const [assigningDriver, setAssigningDriver] = useState<any | null>(null);
  const [assignPlate, setAssignPlate] = useState('');

  // New vehicle form state
  const [newVehicle, setNewVehicle] = useState<NewVehicle>({
    unitNumber: '',
    year: new Date().getFullYear(),
    make: '',
    model: '',
    licensePlate: '',
    tireSize: '11R22.5',
    vin: '',
  });

  // New driver form state
  const [newDriver, setNewDriver] = useState<NewDriver>({
    fullName: '',
    phone: '',
    licensePlate: '',
  });

  const accountQuery = useQuery({
    queryKey: ['fleet-portal-dashboard'],
    queryFn: async () => {
      const res = await api.get('/fleet-portal/dashboard');
      return res.data?.data;
    },
    staleTime: 30000,
  });
  const { data: dashboardData } = accountQuery;

  const fleet = dashboardData?.fleet;
  const fleetCountry = (fleet?.countryCode || tenantCountry || 'CA') as RegionCode;
  const region = REGIONS[fleetCountry] ?? REGIONS.CA;

  const vehiclesQuery = useQuery({
    queryKey: ['fleet-portal-vehicles'],
    queryFn: async () => {
      const res = await api.get('/fleet-portal/vehicles');
      return res.data?.data || [];
    },
    staleTime: 30000,
  });
  const { data: vehicles = [] } = vehiclesQuery;

  const driversQuery = useQuery({
    queryKey: ['fleet-portal-drivers'],
    queryFn: async () => {
      const res = await api.get('/fleet-portal/drivers');
      return res.data?.data || [];
    },
    staleTime: 30000,
  });
  const { data: drivers = [] } = driversQuery;

  const jobsQuery = useQuery({
    queryKey: ['fleet-portal-jobs'],
    queryFn: async () => {
      const res = await api.get('/fleet-portal/jobs');
      return res.data?.data || [];
    },
    staleTime: 15000,
  });
  const { data: jobs = [] } = jobsQuery;

  const pendingQuery = useQuery({
    queryKey: ['fleet-portal-invoices', 'PENDING'],
    queryFn: async () => {
      const res = await api.get('/fleet-portal/invoices?status=PENDING');
      return res.data?.data || [];
    },
    staleTime: 30000,
  });
  const { data: pendingInvoices = [] } = pendingQuery;

  const paidQuery = useQuery({
    queryKey: ['fleet-portal-invoices', 'PAID'],
    queryFn: async () => {
      const res = await api.get('/fleet-portal/invoices?status=PAID');
      return res.data?.data || [];
    },
    staleTime: 30000,
  });
  const { data: paidInvoices = [] } = paidQuery;

  useEffect(() => {
    if (!socket) return;
    const handleJobUpdate = () => {
      queryClient.invalidateQueries({ queryKey: ['fleet-portal-jobs'] });
      queryClient.invalidateQueries({ queryKey: ['fleet-portal-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['fleet-portal-invoices'] });
    };

    socket.on('job:created', handleJobUpdate);
    socket.on('job:status_updated', handleJobUpdate);
    socket.on('job:assigned', handleJobUpdate);

    return () => {
      socket.off('job:created', handleJobUpdate);
      socket.off('job:status_updated', handleJobUpdate);
      socket.off('job:assigned', handleJobUpdate);
    };
  }, [socket, queryClient]);

  const addVehicleMutation = useMutation({
    mutationFn: async (payload: any) => {
      return await api.post('/fleet-portal/vehicles', payload);
    },
    onSuccess: () => {
      toast.success('Vehicle added');
      queryClient.invalidateQueries({ queryKey: ['fleet-portal-vehicles'] });
      queryClient.invalidateQueries({ queryKey: ['fleet-portal-dashboard'] });
      setIsAddVehicleOpen(false);
      setNewVehicle({
        unitNumber: '',
        year: new Date().getFullYear(),
        make: '',
        model: '',
        licensePlate: '',
        tireSize: '11R22.5',
        vin: '',
      });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Could not add the vehicle. Try again.');
    },
  });

  const deleteVehicleMutation = useMutation({
    mutationFn: async (id: string) => {
      return await api.delete(`/fleet-portal/vehicles/${id}`);
    },
    onSuccess: () => {
      toast.success('Vehicle removed');
      queryClient.invalidateQueries({ queryKey: ['fleet-portal-vehicles'] });
      queryClient.invalidateQueries({ queryKey: ['fleet-portal-dashboard'] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Could not remove the vehicle. Try again.');
    },
  });

  const addDriverMutation = useMutation({
    mutationFn: async (payload: any) => {
      return await api.post('/fleet-portal/drivers', payload);
    },
    onSuccess: () => {
      toast.success('Driver added');
      queryClient.invalidateQueries({ queryKey: ['fleet-portal-drivers'] });
      queryClient.invalidateQueries({ queryKey: ['fleet-portal-dashboard'] });
      setIsAddDriverOpen(false);
      setNewDriver({ fullName: '', phone: '', licensePlate: '' });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Could not add the driver. Try again.');
    },
  });

  const deleteDriverMutation = useMutation({
    mutationFn: async (id: string) => {
      return await api.delete(`/fleet-portal/drivers/${id}`);
    },
    onSuccess: () => {
      toast.success('Driver removed');
      queryClient.invalidateQueries({ queryKey: ['fleet-portal-drivers'] });
      queryClient.invalidateQueries({ queryKey: ['fleet-portal-dashboard'] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Could not remove the driver. Try again.');
    },
  });

  const updateDriverMutation = useMutation({
    mutationFn: async ({ id, licensePlate }: { id: string; licensePlate: string }) => {
      return await api.patch(`/fleet-portal/drivers/${id}`, { licensePlate });
    },
    onSuccess: () => {
      toast.success('Vehicle saved');
      queryClient.invalidateQueries({ queryKey: ['fleet-portal-drivers'] });
      setIsAssignVehicleOpen(false);
      setAssigningDriver(null);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Could not save the vehicle. Try again.');
    },
  });

  const filteredPendingInvoices = useMemo(() => {
    const q = pendingSearch.trim().toLowerCase();
    if (!q) return pendingInvoices;
    return pendingInvoices.filter((inv: any) =>
      inv.invoiceNumber?.toLowerCase().includes(q) ||
      inv.notes?.toLowerCase().includes(q)
    );
  }, [pendingInvoices, pendingSearch]);

  const filteredPaidInvoices = useMemo(() => {
    const q = paidSearch.trim().toLowerCase();
    if (!q) return paidInvoices;
    return paidInvoices.filter((inv: any) =>
      inv.invoiceNumber?.toLowerCase().includes(q) ||
      inv.notes?.toLowerCase().includes(q)
    );
  }, [paidInvoices, paidSearch]);

  const filteredVehicles = useMemo(() => {
    const q = vehicleSearch.trim().toLowerCase();
    if (!q) return vehicles;
    return vehicles.filter((v: any) =>
      (v.unitNumber && String(v.unitNumber).toLowerCase().includes(q)) ||
      (v.licensePlate && String(v.licensePlate).toLowerCase().includes(q)) ||
      (v.make && String(v.make).toLowerCase().includes(q)) ||
      (v.model && String(v.model).toLowerCase().includes(q)) ||
      (v.year && String(v.year).toLowerCase().includes(q)) ||
      (v.tireSize && String(v.tireSize).toLowerCase().includes(q)) ||
      (v.vin && String(v.vin).toLowerCase().includes(q))
    );
  }, [vehicles, vehicleSearch]);

  const pendingAmountCents = useMemo(() => {
    return pendingInvoices.reduce((sum: number, inv: any) => sum + (inv.balanceDueCents ?? inv.totalCents ?? 0), 0);
  }, [pendingInvoices]);

  const booking = useFleetBooking({ fleet, vehicles, drivers, onBooked: () => setActiveTab('status') });

  const closeAssignVehicle = () => {
    setIsAssignVehicleOpen(false);
    setAssigningDriver(null);
  };

  return (
    <FleetShell
      tab={activeTab}
      onTabChange={setActiveTab}
      counts={{
        status: jobs.length,
        vehicles: vehicles.length,
        drivers: drivers.length,
        'pending-invoices': pendingInvoices.length,
        'paid-invoices': paidInvoices.length,
      }}
      fleet={fleet}
      regionCode={fleetCountry}
    >
      {fleet?.status === 'PENDING' && (
        <div className="mb-4 rounded-xl border border-slate-200 bg-white px-4 py-3 sm:mb-6 sm:px-5">
          <StatusDot status="PENDING" label="Your account is waiting for approval" />
          <p className="mt-0.5 text-[13px] leading-5 text-slate-600">
            You can add vehicles and look around. We send help once your account is approved.
          </p>
        </div>
      )}

      {activeTab === 'dashboard' && (
        <FleetOverview
          fleet={fleet}
          accountQuery={accountQuery}
          jobsQuery={jobsQuery}
          jobs={jobs}
          vehicleCount={vehiclesQuery.data?.length}
          driverCount={driversQuery.data?.length}
          unpaidCount={pendingQuery.data?.length}
          unpaidCents={pendingAmountCents}
          currencySymbol={region.symbol}
          onOpenTab={setActiveTab}
          onAddVehicle={() => setIsAddVehicleOpen(true)}
          onAddDriver={() => setIsAddDriverOpen(true)}
        />
      )}

      {activeTab === 'vehicles' && (
        <FleetVehicles
          query={vehiclesQuery}
          vehicles={vehicles}
          filteredVehicles={filteredVehicles}
          search={vehicleSearch}
          onSearchChange={setVehicleSearch}
          onAdd={() => setIsAddVehicleOpen(true)}
          onRemove={(id) => deleteVehicleMutation.mutate(id)}
          isRemoving={deleteVehicleMutation.isPending}
        />
      )}

      {activeTab === 'drivers' && (
        <FleetDrivers
          query={driversQuery}
          drivers={drivers}
          onAddDriver={() => setIsAddDriverOpen(true)}
          onAddVehicle={() => setIsAddVehicleOpen(true)}
          onAssignVehicle={(driver) => {
            setAssigningDriver(driver);
            setAssignPlate(driver.licensePlate || '');
            setIsAssignVehicleOpen(true);
          }}
          onRemove={(id) => deleteDriverMutation.mutate(id)}
        />
      )}

      {activeTab === 'request' && <FleetRequestForm booking={booking} fleet={fleet} region={region} />}

      {activeTab === 'status' && (
        <FleetRequests
          query={jobsQuery}
          jobs={jobs}
          accountPhone={fleet?.contactPhone ?? ''}
          onRequestService={() => setActiveTab('request')}
        />
      )}

      {activeTab === 'pending-invoices' && (
        <FleetInvoices
          title="Unpaid invoices"
          empty="You have no unpaid invoices."
          query={pendingQuery}
          invoices={filteredPendingInvoices}
          search={pendingSearch}
          onSearchChange={setPendingSearch}
          onOpen={setSelectedInvoiceId}
        />
      )}

      {activeTab === 'paid-invoices' && (
        <FleetInvoices
          title="Paid invoices"
          empty="No paid invoices yet."
          query={paidQuery}
          invoices={filteredPaidInvoices}
          search={paidSearch}
          onSearchChange={setPaidSearch}
          onOpen={setSelectedInvoiceId}
          showPaidDate
        />
      )}

      {isAddDriverOpen && (
        <AddDriverDialog
          value={newDriver}
          onChange={setNewDriver}
          vehicles={vehicles}
          busy={addDriverMutation.isPending}
          onAddVehicle={() => setIsAddVehicleOpen(true)}
          onSubmit={() => addDriverMutation.mutate(newDriver)}
          onClose={() => setIsAddDriverOpen(false)}
        />
      )}

      {isAssignVehicleOpen && assigningDriver && (
        <AssignVehicleDialog
          driverName={assigningDriver.fullName}
          plate={assignPlate}
          onPlateChange={setAssignPlate}
          vehicles={vehicles}
          busy={updateDriverMutation.isPending}
          onAddVehicle={() => setIsAddVehicleOpen(true)}
          onSubmit={() => updateDriverMutation.mutate({ id: assigningDriver.id, licensePlate: assignPlate })}
          onClose={closeAssignVehicle}
        />
      )}

      {/* After the driver dialogs, because both can open it on top of themselves. */}
      {isAddVehicleOpen && (
        <AddVehicleDialog
          value={newVehicle}
          onChange={setNewVehicle}
          busy={addVehicleMutation.isPending}
          onSubmit={() => addVehicleMutation.mutate(newVehicle)}
          onClose={() => setIsAddVehicleOpen(false)}
        />
      )}

      {selectedInvoiceId && (
        <InvoicePdfModal
          isOpen={!!selectedInvoiceId}
          onClose={() => setSelectedInvoiceId(null)}
          invoiceId={selectedInvoiceId}
          onStatusUpdated={() => {
            queryClient.invalidateQueries({ queryKey: ['fleet-portal-invoices'] });
            queryClient.invalidateQueries({ queryKey: ['fleet-portal-dashboard'] });
          }}
        />
      )}
    </FleetShell>
  );
}
