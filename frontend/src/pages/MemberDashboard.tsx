import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import InvoiceList from '../components/fleet-portal/InvoiceList';
import { TOUCH, isOpenRequest, type PortalJob } from '../components/fleet-portal/portalDisplay';
import QueryState from '../components/fleet-portal/QueryState';
import RequestList from '../components/fleet-portal/RequestList';
import InvoicePdfModal from '../components/invoices/InvoicePdfModal';
import MemberReceipts from '../components/member-portal/MemberReceipts';
import MemberRequestForm from '../components/member-portal/MemberRequestForm';
import MemberVehicleDialog, { type NewMemberVehicle } from '../components/member-portal/MemberVehicleDialog';
import MemberVehicleList from '../components/member-portal/MemberVehicleList';
import { useMemberBooking } from '../components/member-portal/useMemberBooking';
import Button from '../components/ui/Button';
import PageHeader from '../components/ui/PageHeader';
import Panel from '../components/ui/Panel';
import { useAuth } from '../context/AuthContext';
import { useTenant } from '../context/TenantContext';
import { api } from '../utils/api';
import { cn } from '../utils/cn';

const EMPTY_VEHICLE = (): NewMemberVehicle => ({
  make: '',
  model: '',
  year: new Date().getFullYear(),
  licensePlate: '',
  tireSize: '225/65R17',
  color: '',
  vin: '',
});

const RECENT = 3;

/** Member portal. One page behind five addresses: /member/dashboard, garage, request, history and invoices. */
export default function MemberDashboard() {
  const location = useLocation();
  const { user } = useAuth();
  const { country, region } = useTenant();
  const queryClient = useQueryClient();

  const firstName = user?.fullName ? user.fullName.split(' ')[0] : 'Member';

  const getActiveView = () => {
    if (location.pathname.startsWith('/member/garage')) return 'garage';
    if (location.pathname.startsWith('/member/request')) return 'request';
    if (location.pathname.startsWith('/member/history')) return 'history';
    if (location.pathname.startsWith('/member/invoices')) return 'invoices';
    return 'overview';
  };
  const activeView = getActiveView();

  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);
  const [isAddVehicleOpen, setIsAddVehicleOpen] = useState(false);
  const [newVehicle, setNewVehicle] = useState(EMPTY_VEHICLE);

  const vehiclesQuery = useQuery({
    queryKey: ['member-portal-vehicles'],
    queryFn: async () => {
      const res = await api.get('/member-portal/vehicles');
      return res.data?.data || [];
    },
  });
  const { data: vehicles = [] } = vehiclesQuery;

  const jobsQuery = useQuery({
    queryKey: ['member-portal-jobs'],
    queryFn: async () => {
      const res = await api.get('/member-portal/jobs');
      return res.data?.data || [];
    },
  });
  const jobs: PortalJob[] = jobsQuery.data ?? [];

  const invoicesQuery = useQuery({
    queryKey: ['member-portal-invoices'],
    queryFn: async () => {
      const res = await api.get('/member-portal/invoices');
      return res.data?.data || [];
    },
  });
  const { data: invoices = [] } = invoicesQuery;

  const { data: receipts = [] } = useQuery({
    queryKey: ['member-portal-receipts'],
    queryFn: async () => {
      const res = await api.get('/member-portal/receipts');
      return res.data?.data || [];
    },
  });

  const booking = useMemberBooking(vehicles, country);

  const addVehicleMutation = useMutation({
    mutationFn: async (payload: any) => {
      return await api.post('/member-portal/vehicles', payload);
    },
    onSuccess: (res: any) => {
      toast.success('Vehicle added');
      queryClient.invalidateQueries({ queryKey: ['member-portal-vehicles'] });
      setIsAddVehicleOpen(false);
      const createdId = res.data?.data?.id;
      if (createdId) booking.setVehicleId(createdId);
      setNewVehicle(EMPTY_VEHICLE());
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Could not add the vehicle. Try again.');
    },
  });

  const handleAddVehicleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!newVehicle.make.trim() || !newVehicle.model.trim()) {
      toast.error('Enter the make and model');
      return;
    }
    addVehicleMutation.mutate(newVehicle);
  };

  const openJobs = jobs.filter(isOpenRequest);
  const pastJobs = jobs.filter((job) => !isOpenRequest(job));

  const requestLink = (
    <Link to="/member/request" className={cn('btn-primary max-sm:w-full', TOUCH)}>
      Request service
    </Link>
  );

  const openRequests = (
    <Panel title="Open requests" count={jobsQuery.data ? openJobs.length : undefined}>
      <QueryState
        query={jobsQuery}
        what="your requests"
        isEmpty={openJobs.length === 0}
        empty="You have no open requests."
      >
        <RequestList jobs={openJobs} showTechnicianPhone />
      </QueryState>
    </Panel>
  );

  const vehicleList = (
    <QueryState
      query={vehiclesQuery}
      what="your vehicles"
      isEmpty={vehicles.length === 0}
      empty={
        <>
          <p>No vehicles yet. Save one to request service faster.</p>
          <Button onClick={() => setIsAddVehicleOpen(true)} className={cn('mt-3', TOUCH)}>
            Add your first vehicle
          </Button>
        </>
      }
    >
      <MemberVehicleList vehicles={vehicles} />
    </QueryState>
  );

  return (
    <div>
      {activeView === 'overview' && (
        <>
          <PageHeader
            title={`Welcome back, ${firstName}`}
            subtitle="Members get priority day and night, and 10% off, taken off automatically."
            actions={requestLink}
          />
          <div className="space-y-4 sm:space-y-6">
            {openRequests}
            <Panel
              title="Your vehicles"
              count={vehiclesQuery.data?.length}
              action={
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsAddVehicleOpen(true)}
                    className="max-sm:min-h-11"
                  >
                    Add vehicle
                  </Button>
                  <Link to="/member/garage" className="btn-ghost btn-sm max-sm:min-h-11">
                    View all
                  </Link>
                </div>
              }
            >
              {vehicleList}
            </Panel>
            <Panel
              title="Recent services"
              action={
                <Link to="/member/history" className="btn-ghost btn-sm max-sm:min-h-11">
                  View all
                </Link>
              }
            >
              <QueryState
                query={jobsQuery}
                what="your past services"
                isEmpty={pastJobs.length === 0}
                empty="No past services yet."
              >
                <RequestList jobs={pastJobs.slice(0, RECENT)} showTechnicianPhone />
              </QueryState>
            </Panel>
          </div>
        </>
      )}

      {activeView === 'garage' && (
        <>
          <PageHeader
            title="Your vehicles"
            actions={
              <Button
                variant="primary"
                onClick={() => setIsAddVehicleOpen(true)}
                className={cn('max-sm:w-full', TOUCH)}
              >
                Add vehicle
              </Button>
            }
          />
          <Panel title="Saved vehicles" count={vehiclesQuery.data?.length}>
            {vehicleList}
          </Panel>
        </>
      )}

      {activeView === 'request' && (
        <>
          <PageHeader title="Request service" />
          <MemberRequestForm booking={booking} vehicles={vehicles} region={region} />
        </>
      )}

      {activeView === 'history' && (
        <>
          <PageHeader title="Service history" actions={requestLink} />
          <div className="space-y-4 sm:space-y-6">
            {openRequests}
            <Panel title="Past services" count={jobsQuery.data ? pastJobs.length : undefined}>
              <QueryState
                query={jobsQuery}
                what="your past services"
                isEmpty={pastJobs.length === 0}
                empty="No past services yet."
              >
                <RequestList jobs={pastJobs} showTechnicianPhone />
              </QueryState>
            </Panel>
          </div>
        </>
      )}

      {activeView === 'invoices' && (
        <>
          <PageHeader title="Invoices and receipts" />
          <div className="space-y-4 sm:space-y-6">
            <Panel title="Invoices" count={invoicesQuery.data?.length}>
              <QueryState
                query={invoicesQuery}
                what="your invoices"
                isEmpty={invoices.length === 0}
                empty="No invoices yet."
              >
                <InvoiceList invoices={invoices} onOpen={setSelectedInvoiceId} />
              </QueryState>
            </Panel>
            {receipts.length > 0 && <MemberReceipts receipts={receipts} />}
          </div>
        </>
      )}

      {isAddVehicleOpen && (
        <MemberVehicleDialog
          value={newVehicle}
          onChange={setNewVehicle}
          isSaving={addVehicleMutation.isPending}
          onSubmit={handleAddVehicleSubmit}
          onClose={() => setIsAddVehicleOpen(false)}
        />
      )}

      {selectedInvoiceId && (
        <InvoicePdfModal
          isOpen={!!selectedInvoiceId}
          invoiceId={selectedInvoiceId}
          onClose={() => setSelectedInvoiceId(null)}
          onStatusUpdated={() => {
            queryClient.invalidateQueries({ queryKey: ['member-portal-invoices'] });
          }}
        />
      )}
    </div>
  );
}
