import { useState, useMemo, lazy, Suspense, type ReactNode } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { RefreshCw, Search } from 'lucide-react';
import { toast } from 'sonner';
import BookingList from '../components/bookings/BookingList';
import {
  bookingCode,
  bookingSource,
  type BookingRow,
  type BookingSource,
} from '../components/bookings/bookingDisplay';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import PageHeader from '../components/ui/PageHeader';
import Select from '../components/ui/Select';
import Tabs from '../components/ui/Tabs';
import { REGIONS, type RegionCode } from '../constants/regions';
import { useTenant } from '../context/TenantContext';
import { jobService } from '../services/jobService';

const VerifyAddressModal = lazy(() => import('../components/bookings/VerifyAddressModal'));

export type BookingCategoryTab = 'ALL' | BookingSource;

const TABS: readonly { id: BookingCategoryTab; label: string }[] = [
  { id: 'ALL', label: 'All' },
  { id: 'PUBLIC_WEB', label: 'Website' },
  { id: 'MEMBER', label: 'Members' },
  { id: 'FLEET', label: 'Fleets' },
];

const EMPTY_TITLES: Record<BookingCategoryTab, string> = {
  ALL: 'No bookings to check',
  PUBLIC_WEB: 'No website bookings to check',
  MEMBER: 'No member bookings to check',
  FLEET: 'No fleet bookings to check',
};

export default function Bookings() {
  const queryClient = useQueryClient();
  const { country: tenantCountry } = useTenant();
  const [selectedCountry, setSelectedCountry] = useState<RegionCode>(tenantCountry || 'CA');
  const [tab, setTab] = useState<BookingCategoryTab>('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [verifyBooking, setVerifyBooking] = useState<BookingRow | null>(null);

  const {
    data: bookingsResponse,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['bookings-queue', selectedCountry, search, page],
    queryFn: () =>
      jobService.getJobs({
        page,
        limit: 25,
        countryCode: selectedCountry,
        status: 'UNVERIFIED_PUBLIC',
        search: search || undefined,
      }),
    refetchInterval: 15000, // Website bookings arrive without a socket event
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => jobService.updateJobStatus(id, 'CANCELLED'),
    onSuccess: () => {
      toast.success('Booking rejected');
      queryClient.invalidateQueries({ queryKey: ['bookings-queue'] });
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Could not reject the booking. Try again.');
    },
  });

  const bookings = useMemo(() => (bookingsResponse?.data ?? []) as BookingRow[], [bookingsResponse]);
  const inTab = (id: BookingCategoryTab) =>
    id === 'ALL' ? bookings : bookings.filter((booking) => bookingSource(booking) === id);
  const visibleBookings = inTab(tab);

  const handleReject = (booking: BookingRow) => {
    if (confirm(`Reject booking ${bookingCode(booking)}? It will be cancelled.`)) {
      cancelMutation.mutate(booking.id);
    }
  };

  const renderList = () => {
    if (isLoading) {
      return (
        <div role="status" aria-label="Loading bookings" className="animate-pulse divide-y divide-slate-100">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="flex gap-6 px-4 py-5 sm:px-5">
              <div className="h-4 w-28 rounded bg-slate-100" />
              <div className="h-4 flex-1 rounded bg-slate-100" />
              <div className="h-4 w-20 rounded bg-slate-100" />
            </div>
          ))}
        </div>
      );
    }
    if (isError && !bookingsResponse) {
      return (
        <Message title="Could not load bookings" text="Check your connection, then try again.">
          <Button onClick={() => refetch()}>Try again</Button>
        </Message>
      );
    }
    if (visibleBookings.length === 0) {
      return (
        <Message
          title={search ? 'No bookings match this search' : EMPTY_TITLES[tab]}
          text={`Region: ${REGIONS[selectedCountry].name}. New bookings show up here by themselves.`}
        >
          <Button onClick={() => refetch()}>Refresh</Button>
        </Message>
      );
    }
    return (
      <BookingList
        bookings={visibleBookings}
        onVerify={setVerifyBooking}
        onReject={handleReject}
        isRejecting={cancelMutation.isPending}
      />
    );
  };

  return (
    <div>
      <PageHeader
        title="Bookings"
        subtitle="Check the address of each online booking before it becomes a job."
        actions={
          <Button onClick={() => refetch()} title="Refresh the list" aria-label="Refresh the list" className="w-9 px-0">
            <RefreshCw size={16} className={isFetching ? 'animate-spin' : ''} />
          </Button>
        }
      />

      <div className="overflow-clip rounded-xl border border-slate-200 bg-white">
        <Tabs
          items={TABS.map((item) => ({ ...item, count: bookingsResponse && inTab(item.id).length }))}
          value={tab}
          onChange={setTab}
        />

        <div className="flex flex-col gap-2 border-b border-slate-200 px-4 py-3 sm:flex-row sm:px-5">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
            <Input
              type="search"
              aria-label="Search bookings"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Booking code, phone or address"
              className="pl-9"
            />
          </div>
          <Select
            aria-label="Region"
            value={selectedCountry}
            onChange={(e) => {
              setSelectedCountry(e.target.value as RegionCode);
              setPage(1);
            }}
            className="sm:w-44"
          >
            {Object.values(REGIONS).map(({ code, name }) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </Select>
        </div>

        {renderList()}
      </div>

      {verifyBooking && (
        <Suspense fallback={null}>
          <VerifyAddressModal
            isOpen={Boolean(verifyBooking)}
            onClose={() => setVerifyBooking(null)}
            booking={verifyBooking}
            onSuccess={() => {
              queryClient.invalidateQueries({ queryKey: ['bookings-queue'] });
              queryClient.invalidateQueries({ queryKey: ['jobs'] });
            }}
          />
        </Suspense>
      )}
    </div>
  );
}

function Message({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <div className="px-4 py-14 text-center">
      <p className="text-[15px] font-semibold text-slate-900">{title}</p>
      <p className="mt-1 text-[13px] text-slate-600">{text}</p>
      <div className="mt-4">{children}</div>
    </div>
  );
}
