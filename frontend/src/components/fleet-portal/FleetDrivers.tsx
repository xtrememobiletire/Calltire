import type { UseQueryResult } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import Button from '../ui/Button';
import PageHeader from '../ui/PageHeader';
import { formatPlateBadge } from '../../utils/displayFormatters';
import QueryState from './QueryState';
import { TOUCH } from './portalDisplay';

interface FleetDriversProps {
  query: UseQueryResult<any>;
  drivers: any[];
  onAddDriver: () => void;
  onAddVehicle: () => void;
  onAssignVehicle: (driver: any) => void;
  onRemove: (driverId: string) => void;
}

export default function FleetDrivers({
  query,
  drivers,
  onAddDriver,
  onAddVehicle,
  onAssignVehicle,
  onRemove,
}: FleetDriversProps) {
  return (
    <div>
      <PageHeader
        title="Drivers"
        subtitle="Dispatch uses this list to check who is calling for roadside help."
        actions={
          <>
            <Button onClick={onAddVehicle} className={`${TOUCH} max-sm:flex-1`}>
              Add vehicle
            </Button>
            <Button variant="primary" onClick={onAddDriver} className={`${TOUCH} max-sm:flex-1`}>
              Add driver
            </Button>
          </>
        }
      />

      <section className="overflow-clip rounded-xl border border-slate-200 bg-white">
        <QueryState
          query={query}
          what="your drivers"
          isEmpty={drivers.length === 0}
          empty="No drivers yet. Add the people who may call us from the road."
        >
          <ul className="divide-y divide-slate-100">
            {drivers.map((d) => {
              const plate = formatPlateBadge(d.licensePlate, d.vehicleName || d.vehicle?.model);
              return (
                <li
                  key={d.id}
                  className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3.5 text-[13px] leading-5 text-slate-600 sm:px-5"
                >
                  <div className="min-w-0 flex-1 basis-44">
                    <p className="break-words text-sm font-semibold text-slate-900">{d.fullName}</p>
                    <p className="tabular-nums">{d.phone}</p>
                    <p className="break-words">{plate.isPlaceholder ? 'No vehicle assigned' : `Vehicle ${plate.text}`}</p>
                  </div>
                  <div className="flex items-center gap-1 max-sm:w-full max-sm:justify-between">
                    <Button onClick={() => onAssignVehicle(d)} className={TOUCH}>
                      {d.licensePlate ? 'Change vehicle' : 'Assign vehicle'}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onRemove(d.id)}
                      aria-label={`Remove ${d.fullName}`}
                      title="Remove driver"
                      className="max-sm:size-11"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        </QueryState>
      </section>
    </div>
  );
}
