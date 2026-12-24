import { useState, type ReactNode } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import Button from '../ui/Button';
import PageHeader from '../ui/PageHeader';
import Panel from '../ui/Panel';
import StatusDot from '../ui/StatusDot';
import { centsToDollars, formatCurrency } from '../../utils/currency';
import QueryState from './QueryState';
import RequestList from './RequestList';
import type { FleetTab } from './FleetShell';
import { TOUCH, isOpenRequest, type PortalJob } from './portalDisplay';

const PREVIEW = 5;

interface FleetOverviewProps {
  fleet: any;
  accountQuery: UseQueryResult<any>;
  jobsQuery: UseQueryResult<any>;
  jobs: PortalJob[];
  /** Undefined while the list behind a figure has not loaded. */
  vehicleCount?: number;
  driverCount?: number;
  unpaidCount?: number;
  unpaidCents: number;
  currencySymbol: string;
  onOpenTab: (tab: FleetTab) => void;
  onAddVehicle: () => void;
  onAddDriver: () => void;
}

export default function FleetOverview({
  fleet,
  accountQuery,
  jobsQuery,
  jobs,
  vehicleCount,
  driverCount,
  unpaidCount,
  unpaidCents,
  currencySymbol,
  onOpenTab,
  onAddVehicle,
  onAddDriver,
}: FleetOverviewProps) {
  const [showAllOpen, setShowAllOpen] = useState(false);
  const openJobs = jobs.filter(isOpenRequest);
  const pastJobs = jobs.filter((job) => !isOpenRequest(job));
  const accountPhone = fleet?.contactPhone ?? '';

  const figures = [
    {
      label: 'Open requests',
      value: jobsQuery.data && String(openJobs.length),
      note: 'Not finished yet',
    },
    {
      label: 'To pay',
      value: unpaidCount === undefined ? undefined : formatCurrency(centsToDollars(unpaidCents), currencySymbol),
      note: unpaidCount === 1 ? '1 unpaid invoice' : `${unpaidCount ?? 0} unpaid invoices`,
    },
    { label: 'Vehicles', value: vehicleCount?.toString(), note: 'On your account' },
    { label: 'Drivers', value: driverCount?.toString(), note: 'On your account' },
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Overview"
        className="mb-0 sm:mb-0"
        actions={
          <>
            <Button onClick={onAddVehicle} className={`${TOUCH} max-sm:flex-1`}>
              Add vehicle
            </Button>
            <Button onClick={onAddDriver} className={`${TOUCH} max-sm:flex-1`}>
              Add driver
            </Button>
            <Button
              variant="primary"
              onClick={() => onOpenTab('request')}
              className={`${TOUCH} max-sm:order-first max-sm:w-full`}
            >
              Request service
            </Button>
          </>
        }
      />

      <Panel
        title="Open requests"
        count={jobsQuery.data ? openJobs.length : undefined}
        action={
          <Button variant="ghost" size="sm" onClick={() => onOpenTab('status')} className="max-sm:min-h-11">
            All requests
          </Button>
        }
      >
        <QueryState
          query={jobsQuery}
          what="your requests"
          isEmpty={openJobs.length === 0}
          empty="You have no open requests."
        >
          <RequestList jobs={showAllOpen ? openJobs : openJobs.slice(0, PREVIEW)} accountPhone={accountPhone} />
          {openJobs.length > PREVIEW && (
            <div className="border-t border-slate-200 px-2 py-1.5 sm:px-3">
              <Button
                variant="ghost"
                size="sm"
                aria-expanded={showAllOpen}
                onClick={() => setShowAllOpen(!showAllOpen)}
                className="max-sm:min-h-11"
              >
                {showAllOpen ? 'Show fewer' : `Show all ${openJobs.length}`}
              </Button>
            </div>
          )}
        </QueryState>
      </Panel>

      <dl className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 sm:grid-cols-2 xl:grid-cols-4">
        {figures.map(({ label, value, note }) => (
          <div
            key={label}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 bg-white px-4 py-3 sm:block sm:px-5 sm:py-4"
          >
            <dt className="text-[13px] font-medium leading-5 text-slate-600">{label}</dt>
            <dd className="row-span-2 text-xl font-semibold leading-8 tracking-tight tabular-nums text-slate-900 sm:mt-1 sm:text-[26px] sm:leading-9">
              {value ?? '—'}
            </dd>
            <dd className="text-xs leading-4.5 text-slate-500">{value === undefined ? 'Not loaded' : note}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-4 sm:gap-6 xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start">
        <Panel title="Recent past requests">
          <QueryState query={jobsQuery} what="your requests" isEmpty={pastJobs.length === 0} empty="No past requests yet.">
            <RequestList jobs={pastJobs.slice(0, PREVIEW)} accountPhone={accountPhone} />
          </QueryState>
        </Panel>

        <Panel title="Your account">
          <QueryState query={accountQuery} what="your account" isEmpty={!fleet} empty="No fleet account found.">
            <dl className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-3 gap-y-2 px-4 py-4 text-[13px] leading-5 sm:px-5">
              <Detail label="Company">{fleet?.companyName}</Detail>
              <Detail label="Account no.">{fleet?.accountCode}</Detail>
              <Detail label="Status">{fleet?.status && <StatusDot status={fleet.status} />}</Detail>
              <Detail label="Email">{fleet?.contactEmail}</Detail>
              <Detail label="Phone">{fleet?.contactPhone}</Detail>
              <Detail label="Address">{fleet?.address}</Detail>
              {fleet?.website && (
                <Detail label="Website">
                  <a
                    href={fleet.website}
                    target="_blank"
                    rel="noreferrer"
                    className="underline underline-offset-2 hover:text-slate-600"
                  >
                    {fleet.website}
                  </a>
                </Detail>
              )}
            </dl>
          </QueryState>
        </Panel>
      </div>
    </div>
  );
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-slate-500">{label}</dt>
      <dd className="min-w-0 break-words text-slate-900">{children || 'Not given'}</dd>
    </>
  );
}
