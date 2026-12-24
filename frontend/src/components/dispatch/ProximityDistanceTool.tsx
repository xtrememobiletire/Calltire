import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Panel from '../ui/Panel';
import AddressAutocompleteInput, { type GeocodeLocation } from '../common/AddressAutocompleteInput';
import { useTenant } from '../../context/TenantContext';
import { userService } from '../../services/userService';
import { estimateDrive } from '../../utils/geo';

const MAX_RESULTS = 5;

interface ProximityDistanceToolProps {
  /** Drivers with an active job; undefined while unknown. */
  busyDriverIds?: string[];
}

/** Rank the region's own drivers by estimated drive time from their last saved location. */
export default function ProximityDistanceTool({ busyDriverIds }: ProximityDistanceToolProps) {
  const { country } = useTenant();
  const [address, setAddress] = useState('');
  const [target, setTarget] = useState<(GeocodeLocation & { country: string }) | null>(null);
  const activeTarget = target?.country === country ? target : null;

  const { data: drivers = [], isLoading, isError } = useQuery({
    queryKey: ['drivers', country],
    queryFn: () => userService.getDrivers(country),
    enabled: Boolean(activeTarget),
  });

  const { nearest, unlocated } = useMemo(() => {
    const own = drivers.filter((d) => !d.assignedVehicle?.startsWith('EXTERNAL'));
    if (!activeTarget) return { nearest: [], unlocated: 0 };
    const located = own.flatMap((d) =>
      d.latitude != null && d.longitude != null
        ? [{ ...d, ...estimateDrive(activeTarget.latitude, activeTarget.longitude, d.latitude, d.longitude) }]
        : []
    );
    return {
      nearest: located.sort((a, b) => a.distanceKm - b.distanceKm).slice(0, MAX_RESULTS),
      unlocated: own.length - located.length,
    };
  }, [drivers, activeTarget]);

  return (
    <Panel title="Find the nearest driver" className="overflow-visible">
      <div className="p-4 sm:px-5">
      <AddressAutocompleteInput
        value={address}
        onChange={(value) => {
          setAddress(value);
          setTarget(null);
        }}
        onSelectLocation={(location) => setTarget({ ...location, country })}
        countryCode={country}
        placeholder="Address or postal code"
      />

      {!activeTarget ? (
        <p className="mt-3 text-xs text-slate-500">Choose a suggested address to rank drivers.</p>
      ) : isLoading ? (
        <p className="mt-3 text-xs text-slate-500">Loading drivers</p>
      ) : isError ? (
        <p role="alert" className="mt-3 text-xs text-red-700">Could not load drivers.</p>
      ) : (
        <>
          {nearest.length === 0 ? (
            <p className="mt-3 text-xs text-slate-500">No drivers in this region have a saved location.</p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {nearest.map((d) => (
                <li key={d.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium leading-5 text-slate-900 truncate">{d.fullName}</p>
                    <p className="text-xs text-slate-500 truncate">
                      {[
                        d.assignedVehicle,
                        busyDriverIds ? (busyDriverIds.includes(d.id) ? 'On a job' : 'No active job') : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <p className="text-[13px] font-semibold leading-5 text-slate-900">
                      {d.etaMinutes === null ? 'Out of area' : `~${d.etaMinutes} min`}
                    </p>
                    <p className="text-xs text-slate-500">~{d.distanceKm} km</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-2 text-xs text-slate-500">
            Estimated from last saved locations, not live traffic.
            {unlocated > 0 && ` ${unlocated} driver${unlocated === 1 ? ' has' : 's have'} no saved location.`}
          </p>
        </>
      )}
      </div>
    </Panel>
  );
}
