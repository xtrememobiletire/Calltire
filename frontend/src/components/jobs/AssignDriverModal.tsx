import { useState, useMemo, useEffect, useId, useRef } from 'react';
import { Search } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { userService, type UserItem } from '../../services/userService';
import { useAssignDriver } from '../../hooks/useJobs';
import { useMapbox, MAPBOX_TOKEN, DEFAULT_MAP_CENTER } from '../../hooks/useMapbox';
import { jobService } from '../../services/jobService';
import { estimateDrive } from '../../utils/geo';
import { REGIONS, type RegionCode } from '../../constants/regions';
import ExternalDispatchModal from './ExternalDispatchModal';
import mapboxgl from 'mapbox-gl';
import { toast } from 'sonner';
import Button from '../ui/Button';
import Dialog from '../ui/Dialog';
import Input from '../ui/Input';
import StatusDot from '../ui/StatusDot';
import Tabs from '../ui/Tabs';
import { cn } from '../../utils/cn';
import { jobDecline } from './jobDisplay';

interface AssignDriverModalProps {
  isOpen: boolean;
  onClose: () => void;
  job: any;
}

interface GeocodeSuggestion {
  id: string;
  place_name: string;
  center: [number, number]; // [lng, lat]
}

/** Known ETAs first, then drivers with no location, then drivers outside the region. */
function dispatchRank(d: { etaMinutes: number | null; distanceKm: number | null; isOutOfRegion: boolean }): number {
  if (d.etaMinutes !== null) return d.etaMinutes;
  return d.isOutOfRegion ? 1e6 + (d.distanceKm ?? 0) : 1e5;
}

function driveTime(d: { etaMinutes: number | null; distanceKm: number | null; isOutOfRegion: boolean }): string {
  if (d.isOutOfRegion) return `Outside the region, ${d.distanceKm} km away`;
  if (d.etaMinutes !== null) return `About ${d.etaMinutes} min, ${d.distanceKm} km`;
  return 'Location unknown';
}

/**
 * Show regional drivers ranked by estimated travel minutes and a job location map
 * when open. Support internal assignment or external dispatch configuration;
 * completed/cancelled jobs disable dispatch actions.
 */
export default function AssignDriverModal({ isOpen, onClose, job }: AssignDriverModalProps) {
  const queryClient = useQueryClient();
  const assignDriverMutation = useAssignDriver();
  const addressId = useId();
  const [activeJob, setActiveJob] = useState<any>(job);
  const isCompletedJob = activeJob?.status === 'COMPLETED' || activeJob?.status === 'CANCELLED';
  const [selectedDriverId, setSelectedDriverId] = useState<string>('');
  const [driverSearch, setDriverSearch] = useState<string>('');
  const [driverFilterType, setDriverFilterType] = useState<'INTERNAL' | 'EXTERNAL'>('INTERNAL');
  const [showExternalModal, setShowExternalModal] = useState<boolean>(false);
  const [selectedExternalContractor, setSelectedExternalContractor] = useState<{
    name?: string;
    phone?: string;
    address?: string;
  } | null>(null);

  // Local address and geocoding state
  const [currentAddress, setCurrentAddress] = useState<string>('');
  const [currentLat, setCurrentLat] = useState<number | null>(null);
  const [currentLng, setCurrentLng] = useState<number | null>(null);
  const [isEditingAddress, setIsEditingAddress] = useState<boolean>(false);
  const [addressSearchInput, setAddressSearchInput] = useState<string>('');
  const [suggestions, setSuggestions] = useState<GeocodeSuggestion[]>([]);
  const [isSearchingGeocode, setIsSearchingGeocode] = useState<boolean>(false);
  const [isSavingAddress, setIsSavingAddress] = useState<boolean>(false);

  useEffect(() => {
    setActiveJob(job);
    if (job) {
      setCurrentAddress(job.serviceAddress || job.locationAddress || '');
      setCurrentLat(job.serviceLatitude ?? job.latitude ?? null);
      setCurrentLng(job.serviceLongitude ?? job.longitude ?? null);
      setIsEditingAddress(false);
      setAddressSearchInput('');
      setSuggestions([]);
    }
  }, [job]);

  // 1. Strict regional isolation: query only drivers matching the job's countryCode
  const countryCode = job?.countryCode || 'CA';
  const { data: rawDrivers = [], isLoading } = useQuery<UserItem[]>({
    queryKey: ['drivers', countryCode],
    queryFn: () => userService.getDrivers(countryCode),
    enabled: isOpen && Boolean(job),
  });

  // 2. Compute driving distances and roadside ETAs using current address coordinates
  const rankedDrivers = useMemo(() => {
    return rawDrivers.map((drv) => {
      const { distanceKm, etaMinutes, isOutOfRegion } =
        currentLat !== null && currentLng !== null && drv.latitude != null && drv.longitude != null
          ? estimateDrive(currentLat, currentLng, drv.latitude, drv.longitude)
          : { distanceKm: null, etaMinutes: null, isOutOfRegion: false };

      const isExternal =
        drv.assignedVehicle === 'EXTERNAL_CONTRACTOR' ||
        drv.assignedVehicle?.startsWith('EXTERNAL');

      return {
        ...drv,
        distanceKm,
        etaMinutes,
        isOutOfRegion,
        isExternal,
      };
    }).sort((a, b) => dispatchRank(a) - dispatchRank(b));
  }, [rawDrivers, currentLat, currentLng]);

  // Filtered drivers by local search and driverFilterType
  const filteredDrivers = useMemo(() => {
    return rankedDrivers.filter((d) => {
      if (driverFilterType === 'INTERNAL' && d.isExternal) return false;
      if (driverFilterType === 'EXTERNAL' && !d.isExternal) return false;

      if (!driverSearch.trim()) return true;
      const q = driverSearch.toLowerCase();
      return (
        d.fullName.toLowerCase().includes(q) ||
        (d.address && d.address.toLowerCase().includes(q)) ||
        (d.assignedVehicle && d.assignedVehicle.toLowerCase().includes(q)) ||
        (d.phone && d.phone.toLowerCase().includes(q))
      );
    });
  }, [rankedDrivers, driverFilterType, driverSearch]);

  const internalCount = useMemo(() => rankedDrivers.filter((d) => !d.isExternal).length, [rankedDrivers]);
  const externalCount = useMemo(() => rankedDrivers.filter((d) => d.isExternal).length, [rankedDrivers]);

  const activeSelectedDriverId = selectedDriverId || filteredDrivers[0]?.id || rankedDrivers[0]?.id || '';
  const selectedDriver = rankedDrivers.find((d) => d.id === activeSelectedDriverId) || rankedDrivers[0];

  // 3. Mapbox Map Visual Setup
  const initialCenter: [number, number] = currentLng && currentLat ? [currentLng, currentLat] : DEFAULT_MAP_CENTER;
  const { containerRef, map, isLoaded } = useMapbox({
    center: initialCenter,
    zoom: 11,
    interactive: true,
    enabled: isOpen,
  });

  const jobMarkerRef = useRef<mapboxgl.Marker | null>(null);
  const driverMarkerRef = useRef<mapboxgl.Marker | null>(null);

  // Address search via Mapbox Autofill
  const handleSearchGeocode = async (query: string) => {
    setAddressSearchInput(query);
    if (!query || query.length < 3) {
      setSuggestions([]);
      return;
    }
    setIsSearchingGeocode(true);
    try {
      const token = MAPBOX_TOKEN;
      const cc = countryCode.toLowerCase();
      const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?access_token=${token}&country=${cc}&limit=5`;
      const res = await fetch(url);
      const data = await res.json();
      if (data && data.features) {
        setSuggestions(
          data.features.map((f: any) => ({
            id: f.id,
            place_name: f.place_name,
            center: f.center,
          }))
        );
      }
    } catch (err) {
      console.warn('Geocoding error:', err);
    } finally {
      setIsSearchingGeocode(false);
    }
  };

  const handleSelectAddress = async (s: GeocodeSuggestion) => {
    try {
      setIsSavingAddress(true);
      const newAddress = s.place_name;
      const [lng, lat] = s.center;
      await jobService.verifyBookingAddress(job.id, {
        serviceAddress: newAddress,
        serviceLatitude: lat,
        serviceLongitude: lng,
      });
      setCurrentAddress(newAddress);
      setCurrentLat(lat);
      setCurrentLng(lng);
      setIsEditingAddress(false);
      setSuggestions([]);
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      queryClient.invalidateQueries({ queryKey: ['fleet-jobs'] });
      toast.success('Address updated');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Could not update the address. Try again.');
    } finally {
      setIsSavingAddress(false);
    }
  };

  // Update Mapbox Visual Markers & Fit Bounds
  useEffect(() => {
    if (!map || !isLoaded) return;

    // Remove previous markers
    if (jobMarkerRef.current) jobMarkerRef.current.remove();
    if (driverMarkerRef.current) driverMarkerRef.current.remove();

    const bounds = new mapboxgl.LngLatBounds();
    let hasCoords = false;

    // Destination Marker (Red)
    if (currentLng && currentLat) {
      const destEl = document.createElement('div');
      destEl.className = 'w-7 h-7 rounded-full bg-red-600 border-2 border-white flex items-center justify-center text-white';
      destEl.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>';

      jobMarkerRef.current = new mapboxgl.Marker(destEl)
        .setLngLat([currentLng, currentLat])
        .setPopup(new mapboxgl.Popup({ offset: 12 }).setText(`Job: ${currentAddress}`))
        .addTo(map);

      bounds.extend([currentLng, currentLat]);
      hasCoords = true;
    }

    // Selected driver marker
    if (selectedDriver?.longitude && selectedDriver?.latitude) {
      const drvEl = document.createElement('div');
      drvEl.className = 'w-7 h-7 rounded-full bg-slate-900 border-2 border-white flex items-center justify-center text-white';
      drvEl.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="1" y="3" width="15" height="13"></rect><polygon points="16 8 20 8 23 11 23 16 16 16 8"></polygon><circle cx="5.5" cy="18.5" r="2.5"></circle><circle cx="18.5" cy="18.5" r="2.5"></circle></svg>';

      driverMarkerRef.current = new mapboxgl.Marker(drvEl)
        .setLngLat([selectedDriver.longitude, selectedDriver.latitude])
        .setPopup(new mapboxgl.Popup({ offset: 12 }).setText(`Driver: ${selectedDriver.fullName}`))
        .addTo(map);

      bounds.extend([selectedDriver.longitude, selectedDriver.latitude]);
      hasCoords = true;
    }

    if (hasCoords) {
      if (currentLng && currentLat && selectedDriver?.longitude && selectedDriver?.latitude) {
        map.fitBounds(bounds, { padding: 60, maxZoom: 14, duration: 800 });
      } else if (currentLng && currentLat) {
        map.flyTo({ center: [currentLng, currentLat], zoom: 12, duration: 600 });
      }
    }
  }, [map, isLoaded, currentLng, currentLat, selectedDriver, currentAddress]);

  /**
   * Reject completed/cancelled jobs or missing drivers. Open external dispatch
   * configuration for contractors, or assign the selected internal driver with
   * travel ETA in minutes and close on success; request failures become error toasts.
   */
  const handleAssign = async () => {
    if (isCompletedJob) {
      toast.error(`This job is ${activeJob?.status.toLowerCase()}, so its driver cannot be changed.`);
      return;
    }

    if (!selectedDriver) {
      toast.error('Choose a driver first.');
      return;
    }

    if (selectedDriver.isExternal) {
      setSelectedExternalContractor({
        name: selectedDriver.fullName,
        phone: selectedDriver.phone,
        address: selectedDriver.address,
      });
      setShowExternalModal(true);
      return;
    }

    try {
      const { isOutOfRegion, etaMinutes, distanceKm } = selectedDriver;
      await assignDriverMutation.mutateAsync({
        jobId: job.id,
        driverId: activeSelectedDriverId,
        etaMinutes: etaMinutes ?? undefined,
        driverEstimatedArrivalAt:
          etaMinutes !== null ? new Date(Date.now() + etaMinutes * 60000).toISOString() : undefined,
      });
      toast.success(
        isOutOfRegion
          ? `${selectedDriver.fullName} assigned. They are outside the region, ${distanceKm} km away.`
          : etaMinutes !== null
          ? `${selectedDriver.fullName} assigned, about ${etaMinutes} min away`
          : `${selectedDriver.fullName} assigned. Location unknown, so no arrival time.`
      );
      onClose();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Could not assign the driver. Try again.');
    }
  };

  if (!isOpen || !job) {
    return null;
  }

  const decline = activeJob ? jobDecline(activeJob) : '';
  const hasLink = Boolean(activeJob?.externalDispatchToken) && activeJob?.externalDispatchStatus !== 'DENIED';
  const hasPosition = Boolean(currentLat && currentLng);

  const startEditingAddress = () => {
    setIsEditingAddress(true);
    setAddressSearchInput(currentAddress);
  };

  return (
    <>
      <Dialog
        title={isCompletedJob ? 'Dispatch details' : 'Assign a driver'}
        description={`${job.jobNumber || job.jobCode || ''}. Drivers in ${REGIONS[countryCode as RegionCode]?.name ?? countryCode}, nearest first.`}
        onClose={onClose}
        closeOnBackdrop
        className="flex max-h-[calc(100dvh-1.5rem)] max-w-5xl flex-col overflow-hidden sm:max-h-[92dvh]"
      >
        <div className="min-h-0 flex-1 overflow-y-auto text-[13px] leading-5 text-slate-600 lg:grid lg:grow-0 lg:basis-144 lg:grid-cols-2 lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden">
          <div className="flex flex-col border-b border-slate-200 lg:min-h-0 lg:border-b-0 lg:border-r">
            <div className="relative px-4 py-3 sm:px-5">
              {isEditingAddress ? (
                <>
                  <label htmlFor={addressId} className="mb-1 block font-medium text-slate-900">
                    Job address
                  </label>
                  <div className="flex gap-2">
                    <Input
                      id={addressId}
                      type="text"
                      autoFocus
                      value={addressSearchInput}
                      onChange={(e) => handleSearchGeocode(e.target.value)}
                      placeholder="Street address or postal code"
                      className="min-w-0 flex-1"
                    />
                    <Button
                      onClick={() => {
                        setIsEditingAddress(false);
                        setSuggestions([]);
                      }}
                      className="min-h-11 sm:min-h-9"
                    >
                      Cancel
                    </Button>
                  </div>
                  <p aria-live="polite" className="mt-1 text-xs text-slate-500">
                    {isSavingAddress ? 'Saving the address…' : isSearchingGeocode ? 'Searching…' : 'Choose an address from the list to save it.'}
                  </p>
                  {suggestions.length > 0 && (
                    <ul className="absolute inset-x-4 top-full z-20 -mt-2 max-h-56 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-300 bg-white sm:inset-x-5">
                      {suggestions.map((s) => (
                        <li key={s.id}>
                          <button
                            type="button"
                            onClick={() => handleSelectAddress(s)}
                            disabled={isSavingAddress}
                            className="min-h-11 w-full cursor-pointer px-3 py-2 text-left text-slate-900 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-slate-900 disabled:cursor-default disabled:opacity-50"
                          >
                            {s.place_name}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              ) : (
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500">Job address</p>
                    <p className="break-words font-medium text-slate-900">{currentAddress || 'No address recorded'}</p>
                    {!hasPosition && (
                      <>
                        <StatusDot status="PENDING" label="Not on the map" className="mt-1" />
                        <p className="text-xs text-slate-500">Change the address to see drive times.</p>
                      </>
                    )}
                  </div>
                  <Button size="sm" onClick={startEditingAddress} className="shrink-0">
                    Change address
                  </Button>
                </div>
              )}
            </div>
            <div ref={containerRef} className="h-52 w-full bg-slate-100 lg:h-auto lg:min-h-0 lg:flex-1" />
          </div>

          <div className="flex flex-col lg:min-h-0">
            <Tabs
              items={[
                { id: 'INTERNAL', label: 'Own drivers', count: isLoading ? undefined : internalCount },
                { id: 'EXTERNAL', label: 'Contractors', count: isLoading ? undefined : externalCount },
              ]}
              value={driverFilterType}
              onChange={setDriverFilterType}
              className="shrink-0"
            />
            <div className="relative shrink-0 border-b border-slate-200 px-4 py-3 sm:px-5">
              <Search className="pointer-events-none absolute left-7 top-1/2 size-4 -translate-y-1/2 text-slate-500 sm:left-8" />
              <Input
                type="search"
                aria-label="Search drivers"
                value={driverSearch}
                onChange={(e) => setDriverSearch(e.target.value)}
                placeholder="Name, phone, vehicle or address"
                className="pl-9"
              />
            </div>

            <div className="lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
              {isLoading ? (
                <div role="status" aria-label="Loading drivers" className="animate-pulse divide-y divide-slate-100">
                  {Array.from({ length: 4 }, (_, i) => (
                    <div key={i} className="flex justify-between gap-6 px-4 py-5 sm:px-5">
                      <div className="h-4 w-40 rounded bg-slate-100" />
                      <div className="h-4 w-20 rounded bg-slate-100" />
                    </div>
                  ))}
                </div>
              ) : filteredDrivers.length === 0 ? (
                <p className="px-4 py-10 text-center sm:px-5">
                  {driverSearch.trim()
                    ? 'No one matches this search.'
                    : driverFilterType === 'EXTERNAL'
                    ? 'No contractors in this region.'
                    : 'No drivers in this region.'}
                </p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {filteredDrivers.map((drv) => {
                    const isSelected = activeSelectedDriverId === drv.id;
                    const vehicle = drv.isExternal
                      ? drv.assignedVehicle?.replace(/^EXTERNAL:\s*/, '').replace('EXTERNAL_CONTRACTOR', '')
                      : drv.assignedVehicle;
                    const detail = [vehicle, drv.isExternal ? drv.phone || drv.address : drv.address].filter(Boolean).join(' · ');

                    return (
                      <li key={drv.id}>
                        <button
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => setSelectedDriverId(drv.id)}
                          className={cn(
                            'flex w-full cursor-pointer items-start gap-3 px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-slate-900 sm:px-5',
                            isSelected ? 'bg-slate-100' : 'hover:bg-slate-50'
                          )}
                        >
                          <span
                            aria-hidden="true"
                            className={cn(
                              'mt-0.5 size-4 shrink-0 rounded-full bg-white',
                              isSelected ? 'border-5 border-slate-900' : 'border border-slate-400'
                            )}
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block break-words font-medium text-slate-900">{drv.fullName}</span>
                            {detail && <span className="block break-words text-xs leading-4.5 text-slate-500">{detail}</span>}
                            <span className="block text-xs leading-4.5 tabular-nums text-slate-700">{driveTime(drv)}</span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 flex-col gap-3 border-t border-slate-200 px-4 py-3 text-[13px] leading-5 text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="min-w-0">
            {isCompletedJob ? (
              <p>This job is {activeJob?.status.toLowerCase()}. Its driver can no longer be changed.</p>
            ) : (
              <>
                {selectedDriver && (
                  <p>
                    <span className="font-medium text-slate-900">{selectedDriver.fullName}</span>: {driveTime(selectedDriver)}
                  </p>
                )}
                {hasLink && (
                  <p>
                    {activeJob.externalDispatchStatus === 'ACCEPTED'
                      ? `${activeJob.externalCompanyName || 'A contractor'} has accepted this job.`
                      : `Sent to ${activeJob.externalCompanyName || 'a contractor'}, not accepted yet.`}
                  </p>
                )}
                {decline && <p className="text-red-700">{decline}</p>}
                {activeJob?.externalDispatchStatus === 'DENIED' && activeJob.driverDeclineReason && (
                  <p className="break-words">Reason given: {activeJob.driverDeclineReason}</p>
                )}
              </>
            )}
          </div>

          {!isCompletedJob && (
            <div className="flex shrink-0 flex-col-reverse gap-2 sm:flex-row">
              <Button
                onClick={() => {
                  setSelectedExternalContractor(null);
                  setShowExternalModal(true);
                }}
                className="min-h-11 sm:min-h-9"
              >
                {hasLink ? 'Contractor link' : 'Send to another contractor'}
              </Button>
              <Button
                variant="primary"
                onClick={handleAssign}
                disabled={!selectedDriver?.isExternal && (!activeSelectedDriverId || assignDriverMutation.isPending)}
                className="min-h-11 min-w-0 whitespace-normal sm:min-h-9"
              >
                {selectedDriver?.isExternal
                  ? `Set up link for ${selectedDriver.fullName}`
                  : assignDriverMutation.isPending
                  ? 'Assigning…'
                  : selectedDriver
                  ? `Assign ${selectedDriver.fullName}`
                  : 'Choose a driver'}
              </Button>
            </div>
          )}
        </div>
      </Dialog>

      <ExternalDispatchModal
        isOpen={showExternalModal}
        onClose={() => {
          setShowExternalModal(false);
          setSelectedExternalContractor(null);
        }}
        job={activeJob}
        initialContractor={selectedExternalContractor || undefined}
        onUpdated={(updatedJob) => {
          if (updatedJob) {
            setActiveJob(updatedJob);
          }
          queryClient.invalidateQueries({ queryKey: ['jobs'] });
          queryClient.invalidateQueries({ queryKey: ['fleet-jobs'] });
        }}
      />
    </>
  );
}
