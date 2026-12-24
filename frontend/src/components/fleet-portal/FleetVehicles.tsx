import type { UseQueryResult } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import Button from '../ui/Button';
import PageHeader from '../ui/PageHeader';
import { cn } from '../../utils/cn';
import { formatPlateBadge, formatTireSpecBadge, formatUnitLabel, formatVehicleName } from '../../utils/displayFormatters';
import QueryState from './QueryState';
import SearchField from './SearchField';
import { TOUCH } from './portalDisplay';

const HEAD = 'px-3 py-2.5 text-xs font-medium text-slate-500 first:pl-5 last:pr-5';
const CELL = 'px-3 py-3 first:pl-5 last:pr-5';

interface FleetVehiclesProps {
  query: UseQueryResult<any>;
  vehicles: any[];
  /** What is left after the search. */
  filteredVehicles: any[];
  search: string;
  onSearchChange: (search: string) => void;
  onAdd: () => void;
  onRemove: (vehicleId: string) => void;
  isRemoving: boolean;
}

/** Everything known about a vehicle; an empty string where nothing was recorded. */
function describe(vehicle: any) {
  const plate = formatPlateBadge(vehicle.licensePlate, `${vehicle.make} ${vehicle.model}`);
  const tire = formatTireSpecBadge(vehicle.tireSize);
  return {
    unit: vehicle.unitNumber ? formatUnitLabel(vehicle.unitNumber) : '',
    name: formatVehicleName(`${vehicle.make || ''} ${vehicle.model || ''}`),
    plate: plate.isPlaceholder ? '' : plate.text,
    tire: tire.isPlaceholder ? '' : tire.text,
  };
}

export default function FleetVehicles({
  query,
  vehicles,
  filteredVehicles,
  search,
  onSearchChange,
  onAdd,
  onRemove,
  isRemoving,
}: FleetVehiclesProps) {
  const removeButton = (v: any) => (
    <Button
      variant="ghost"
      size="icon"
      onClick={() => {
        if (window.confirm(`Remove ${v.unitNumber ? formatUnitLabel(v.unitNumber) : v.licensePlate || `${v.make} ${v.model}`} from your account?`)) {
          onRemove(v.id);
        }
      }}
      disabled={isRemoving}
      aria-label={`Remove ${describe(v).unit || describe(v).name}`}
      title="Remove vehicle"
      className="max-sm:size-11"
    >
      <Trash2 className="size-4" />
    </Button>
  );

  return (
    <div>
      <PageHeader
        title="Vehicles"
        actions={
          <Button variant="primary" onClick={onAdd} className={`${TOUCH} max-sm:w-full`}>
            Add vehicle
          </Button>
        }
      />

      <section className="@container overflow-clip rounded-xl border border-slate-200 bg-white">
        {vehicles.length > 0 && (
          <SearchField
            label="Search vehicles"
            placeholder="Unit, plate, make, model or tire size"
            value={search}
            onChange={onSearchChange}
          />
        )}
        <QueryState
          query={query}
          what="your vehicles"
          isEmpty={filteredVehicles.length === 0}
          empty={
            vehicles.length === 0 ? (
              'No vehicles yet. Add your first one to request service faster.'
            ) : (
              <>
                <p>No vehicles match “{search}”.</p>
                <Button onClick={() => onSearchChange('')} className="mt-3">
                  Clear search
                </Button>
              </>
            )
          }
        >
          <p className="border-b border-slate-100 px-4 py-2 text-xs tabular-nums text-slate-500 sm:px-5">
            {search.trim() ? `${filteredVehicles.length} of ${vehicles.length} vehicles` : `${vehicles.length} in total`}
          </p>

          <ul className="divide-y divide-slate-100 @min-[45rem]:hidden">
            {filteredVehicles.map((v) => {
              const { unit, name, plate, tire } = describe(v);
              return (
                <li key={v.id} className="flex items-start justify-between gap-3 py-3 pl-4 pr-2 text-[13px] leading-5 text-slate-600">
                  <div className="min-w-0">
                    <p className="break-words text-sm font-semibold text-slate-900">{unit || name}</p>
                    <p className="break-words">{[v.year, unit && name].filter(Boolean).join(' ')}</p>
                    <p className="break-words">{[plate || 'No plate', tire || 'No tire size'].join(' · ')}</p>
                    {v.vin && <p className="break-all text-xs text-slate-500">VIN {v.vin}</p>}
                  </div>
                  {removeButton(v)}
                </li>
              );
            })}
          </ul>

          <table className="hidden w-full border-collapse text-left text-[13px] leading-5 text-slate-600 @min-[45rem]:table">
            <thead>
              <tr className="border-b border-slate-200">
                <th className={HEAD}>Unit</th>
                <th className={HEAD}>Vehicle</th>
                <th className={HEAD}>Plate</th>
                <th className={HEAD}>Tire size</th>
                <th className={HEAD}>VIN</th>
                <th className={cn(HEAD, 'w-16')}>
                  <span className="sr-only">Remove</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredVehicles.map((v) => {
                const { unit, name, plate, tire } = describe(v);
                return (
                  <tr key={v.id}>
                    <td className={cn(CELL, 'font-semibold text-slate-900')}>{unit || '—'}</td>
                    <td className={cn(CELL, 'font-medium text-slate-900')}>
                      {name}
                      {v.year && <span className="font-normal text-slate-500"> {v.year}</span>}
                    </td>
                    <td className={CELL}>{plate || 'No plate'}</td>
                    <td className={cn(CELL, 'tabular-nums')}>{tire || '—'}</td>
                    <td className={cn(CELL, 'break-all text-xs text-slate-500')}>{v.vin || '—'}</td>
                    <td className={cn(CELL, 'text-right')}>{removeButton(v)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </QueryState>
      </section>
    </div>
  );
}
