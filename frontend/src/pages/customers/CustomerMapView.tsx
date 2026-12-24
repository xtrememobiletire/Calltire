import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, RefreshCw } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import CustomerMap from '../../components/maps/CustomerMap';
import { mapService, type MapCustomer } from '../../services/mapService';
import { useTenant } from '../../context/TenantContext';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { cn } from '../../utils/cn';

export default function CustomerMapView() {
  const { country } = useTenant();
  const [search, setSearch] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);

  const { data: customers = [], isLoading, refetch } = useQuery({
    queryKey: ['customers-map-view', country],
    queryFn: () => mapService.getCustomers(country),
  });

  const filtered = customers.filter((c) => {
    if (!search.trim()) return true;
    const term = search.toLowerCase();
    return (
      c.fullName.toLowerCase().includes(term) ||
      c.phone.includes(term) ||
      (c.address && c.address.toLowerCase().includes(term))
    );
  });

  return (
    <div>
      <PageHeader
        title="Customer map"
        subtitle="Customers without a map position are not shown."
        actions={
          <Button onClick={() => refetch()}>
            <RefreshCw size={16} />
            Refresh
          </Button>
        }
      />

      <div className="grid overflow-clip rounded-xl border border-slate-200 bg-white lg:h-[calc(100dvh-13rem)] lg:max-h-[45rem] lg:min-h-[28rem] lg:grid-cols-[minmax(0,1fr)_22rem]">
        <CustomerMap
          customers={filtered}
          selectedCustomerId={selectedCustomerId}
          onSelectCustomer={(c: MapCustomer) => setSelectedCustomerId(c.id)}
          height="100%"
          className="h-80 lg:h-full"
        />
        <div className="flex max-h-[32rem] min-h-0 flex-col border-t border-slate-200 lg:max-h-none lg:border-l lg:border-t-0">
          <div className="relative shrink-0 border-b border-slate-200 p-3">
            <Search className="pointer-events-none absolute left-6 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
            <Input
              type="search"
              aria-label="Search customers"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Name, phone or address"
              className="pl-9"
            />
          </div>
          {isLoading || filtered.length === 0 ? (
            <p className="px-4 py-10 text-center text-[13px] text-slate-500">
              {isLoading ? 'Loading customers' : 'No customers match.'}
            </p>
          ) : (
            <ul className="min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto">
              {filtered.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    aria-pressed={selectedCustomerId === c.id}
                    onClick={() => setSelectedCustomerId(c.id)}
                    className={cn(
                      'block w-full cursor-pointer px-4 py-3 text-left text-xs leading-4.5 text-slate-500 transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-slate-900',
                      selectedCustomerId === c.id ? 'bg-slate-100' : 'hover:bg-slate-50'
                    )}
                  >
                    <span className="block text-[13px] font-medium leading-5 text-slate-900">{c.fullName}</span>
                    <span className="block">
                      {c.customerType === 'MEMBERSHIP' ? 'Member · ' : ''}
                      <span className="tabular-nums">{c.phone}</span>
                    </span>
                    <span className="block">{c.address || 'No address recorded'}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
