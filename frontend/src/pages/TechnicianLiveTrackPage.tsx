// frontend/src/pages/TechnicianLiveTrackPage.tsx
import React, { useState, useEffect, useRef, useMemo } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { Maximize2, Minimize2, LocateFixed, Navigation, ArrowLeft } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';

import { useMapbox } from '../hooks/useMapbox';
import { useJobs, useUpdateJobStatus } from '../hooks/useJobs';
import { useLiveJobTracker } from '../hooks/useLiveJobTracker';
import { useAuth } from '../context/AuthContext';
import { useTenant } from '../context/TenantContext';
import { mapService } from '../services/mapService';
import TechnicianPaymentModal from '../components/technician/TechnicianPaymentModal';
import TechnicianJobDetailModal from '../components/technician/TechnicianJobDetailModal';
import Button from '../components/ui/Button';
import PageHeader from '../components/ui/PageHeader';
import Select from '../components/ui/Select';
import StatusDot from '../components/ui/StatusDot';
import { STAGES, jobPopupContent } from '../components/technician/technicianJob';

export const TechnicianLiveTrackPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlJobId = searchParams.get('jobId');

  const { user } = useAuth();
  const { currencySymbol } = useTenant();

  // Fetch driver assigned jobs
  const { data: jobsResponse, isLoading, refetch } = useJobs({
    limit: 50,
    driverId: user?.id,
  });
  const updateStatusMutation = useUpdateJobStatus();

  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [autoStatusEnabled, setAutoStatusEnabled] = useState(true);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // Resolved destination coordinates for current job: [longitude, latitude]
  const [destinationCoords, setDestinationCoords] = useState<[number, number] | null>(null);
  const [isGeocoding, setIsGeocoding] = useState(false);

  // Filter active/pending jobs for the technician
  const activeJobs = useMemo(() => {
    const list: any[] = jobsResponse?.data || [];
    return list.filter((j) => {
      if (j.status === 'COMPLETED' || j.status === 'CANCELLED') return false;
      if (user?.id && j.driverId && j.driverId !== user.id && j.driver?.id !== user.id) return false;
      return true;
    });
  }, [jobsResponse, user]);

  // Sync selected job with URL query parameter or default to first active job
  useEffect(() => {
    if (urlJobId) {
      setSelectedJobId(urlJobId);
    } else if (activeJobs.length > 0 && !selectedJobId) {
      setSelectedJobId(activeJobs[0].id);
    }
  }, [urlJobId, activeJobs, selectedJobId]);

  const currentJob = useMemo(() => {
    if (selectedJobId) {
      return activeJobs.find((j) => j.id === selectedJobId) || activeJobs[0] || null;
    }
    return activeJobs[0] || null;
  }, [activeJobs, selectedJobId]);

  // Initialize Mapbox map
  const { containerRef, map, isLoaded } = useMapbox({
    center: [-79.3832, 43.6532],
    zoom: 12,
  });

  const techMarkerRef = useRef<mapboxgl.Marker | null>(null);
  const jobMarkerRef = useRef<mapboxgl.Marker | null>(null);

  // Connect Live GPS & Auto-Geofence Hook
  const {
    myLocation,
    distanceToJobMeters,
    gpsError,
    isTracking,
    isUpdatingStatus,
    requestImmediateLocation,
  } = useLiveJobTracker({
    activeJob: currentJob,
    destinationCoords,
    autoStatusEnabled,
  });

  // Resolve Job Coordinates (From job model or fallback geocoding)
  useEffect(() => {
    if (!currentJob) {
      setDestinationCoords(null);
      return;
    }

    const rawLat = currentJob.latitude ?? currentJob.serviceLatitude;
    const rawLng = currentJob.longitude ?? currentJob.serviceLongitude;

    if (
      rawLat !== null &&
      rawLat !== undefined &&
      rawLng !== null &&
      rawLng !== undefined &&
      !isNaN(Number(rawLat)) &&
      !isNaN(Number(rawLng)) &&
      (Number(rawLat) !== 0 || Number(rawLng) !== 0)
    ) {
      const coords: [number, number] = [Number(rawLng), Number(rawLat)];
      setDestinationCoords(coords);
      return;
    }

    // Geocode address if coordinates are missing
    const address = currentJob.locationAddress || currentJob.serviceAddress;
    if (address) {
      setIsGeocoding(true);
      let isMounted = true;
      mapService
        .geocode(address, currentJob.countryCode)
        .then((res) => {
          if (isMounted && res && res.latitude && res.longitude) {
            const coords: [number, number] = [res.longitude, res.latitude];
            setDestinationCoords(coords);
          }
        })
        .catch((err) => {
          console.warn('[TechnicianLiveTrackPage] Geocode error:', err);
        })
        .finally(() => {
          if (isMounted) setIsGeocoding(false);
        });

      return () => {
        isMounted = false;
      };
    }
  }, [
    currentJob?.id,
    currentJob?.latitude,
    currentJob?.longitude,
    currentJob?.serviceLatitude,
    currentJob?.serviceLongitude,
    currentJob?.locationAddress,
    currentJob?.serviceAddress,
    currentJob?.countryCode,
  ]);

  // When destination coordinates resolve or change, fly map to the job location
  useEffect(() => {
    if (!map || !isLoaded || !destinationCoords) return;
    map.flyTo({
      center: destinationCoords,
      zoom: 14,
      essential: true,
      duration: 1000,
    });
  }, [destinationCoords, map, isLoaded]);

  // Resize Mapbox canvas smoothly when toggling Full Screen
  useEffect(() => {
    if (map && isLoaded) {
      const timer = setTimeout(() => map.resize(), 150);
      return () => clearTimeout(timer);
    }
  }, [isFullScreen, isLoaded, map]);

  // Update Technician ("My Location") Marker on Map
  useEffect(() => {
    if (!map || !isLoaded || !myLocation) return;

    if (!techMarkerRef.current) {
      const el = document.createElement('div');
      el.className = 'tech-live-marker';
      el.innerHTML = `
        <div style="position: relative; display: flex; align-items: center; justify-content: center;">
          <div style="position: absolute; width: 36px; height: 36px; background: rgba(16, 185, 129, 0.35); border-radius: 9999px; animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>
          <div style="width: 18px; height: 18px; background: #10b981; border: 3px solid #ffffff; border-radius: 9999px; box-shadow: 0 2px 6px rgba(0,0,0,0.3);"></div>
        </div>
      `;

      techMarkerRef.current = new mapboxgl.Marker({ element: el })
        .setLngLat([myLocation.lng, myLocation.lat])
        .setPopup(new mapboxgl.Popup({ offset: 18 }).setHTML('<strong>My Live Location</strong>'))
        .addTo(map);
    } else {
      techMarkerRef.current.setLngLat([myLocation.lng, myLocation.lat]);
    }
  }, [myLocation, isLoaded, map]);

  // Update Job Destination Marker & Route Line on Map
  useEffect(() => {
    if (!map || !isLoaded) return;

    if (jobMarkerRef.current) {
      jobMarkerRef.current.remove();
      jobMarkerRef.current = null;
    }

    if (destinationCoords) {
      const el = document.createElement('div');
      el.innerHTML = `
        <div style="background: #ef4444; color: white; padding: 6px 10px; border-radius: 999px; font-weight: 700; font-size: 12px; border: 2px solid white; box-shadow: 0 4px 10px rgba(0,0,0,0.25); display: flex; align-items: center; gap: 4px; cursor: pointer;">
          <span></span>
        </div>
      `;
      el.querySelector('span')!.textContent = `#${currentJob?.jobCode || currentJob?.jobNumber || currentJob?.id.slice(0, 6)}`;

      const customerLabel =
        currentJob?.customer?.fullName ||
        currentJob?.customer?.name ||
        currentJob?.recipientName ||
        'Customer';
      const addressLabel =
        currentJob?.locationAddress || currentJob?.serviceAddress || 'Job Location';

      jobMarkerRef.current = new mapboxgl.Marker({ element: el })
        .setLngLat(destinationCoords)
        .setPopup(
          new mapboxgl.Popup({ offset: 20 }).setDOMContent(jobPopupContent(customerLabel, addressLabel))
        )
        .addTo(map);
    }

    // Draw/Update dashed route line between Technician and Job
    const sourceId = 'tech-job-route';
    const hasBothPoints = myLocation && destinationCoords;

    const geojsonData: any = {
      type: 'FeatureCollection',
      features: hasBothPoints
        ? [
            {
              type: 'Feature',
              geometry: {
                type: 'LineString',
                coordinates: [
                  [myLocation.lng, myLocation.lat],
                  [destinationCoords[0], destinationCoords[1]],
                ],
              },
              properties: {},
            },
          ]
        : [],
    };

    const existingSource = map.getSource(sourceId) as mapboxgl.GeoJSONSource;
    if (existingSource) {
      existingSource.setData(geojsonData);
    } else if (map.isStyleLoaded()) {
      map.addSource(sourceId, { type: 'geojson', data: geojsonData });
      map.addLayer({
        id: sourceId,
        type: 'line',
        source: sourceId,
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': '#10b981',
          'line-width': 3,
          'line-dasharray': [2, 2],
        },
      });
    }
  }, [currentJob, destinationCoords, myLocation, isLoaded, map]);

  // Center on My Location
  const handleCenterMyLocation = () => {
    requestImmediateLocation();
    if (myLocation && map) {
      map.flyTo({
        center: [myLocation.lng, myLocation.lat],
        zoom: 15,
        duration: 900,
      });
    }
  };

  // Fit Both Technician and Job on Map
  const handleFitBothLocations = () => {
    if (!map) return;
    const bounds = new mapboxgl.LngLatBounds();
    let pointsAdded = 0;

    if (myLocation) {
      bounds.extend([myLocation.lng, myLocation.lat]);
      pointsAdded++;
    }
    if (destinationCoords) {
      bounds.extend(destinationCoords);
      pointsAdded++;
    }

    if (pointsAdded > 0) {
      map.fitBounds(bounds, { padding: 70, maxZoom: 15, duration: 900 });
    }
  };

  // Status Action Progression (Strictly adhering to valid backend enum)
  const handleStatusAction = (nextStatus: string) => {
    if (!currentJob) return;
    updateStatusMutation.mutate(
      { id: currentJob.id, status: nextStatus },
      {
        onSuccess: () => {
          toast.success(`Status changed: ${STAGES[nextStatus as keyof typeof STAGES]?.label ?? nextStatus}`);
          refetch();
        },
        onError: (err: any) => {
          toast.error(err?.response?.data?.message || 'Could not change the status. Try again.');
        },
      }
    );
  };

  // End Payment Completion (Requires entering positive amount)
  const handleCompletePayment = (data: {
    paymentMethod: 'CASH' | 'POS' | 'E_TRANSFER';
    amountCents: number;
    receiptFile: File | null;
  }) => {
    if (!currentJob) return;

    const formData = new FormData();
    formData.append('status', 'COMPLETED');
    formData.append('paymentMethod', data.paymentMethod);
    formData.append('amountCents', String(data.amountCents));
    if (data.paymentMethod === 'CASH') {
      formData.append('cashAmountCents', String(data.amountCents));
    }
    if (data.receiptFile) {
      formData.append('receipt', data.receiptFile);
    }

    updateStatusMutation.mutate(
      { id: currentJob.id, formData },
      {
        onSuccess: () => {
          toast.success('Job completed. You can find it in History.');
          setIsPaymentModalOpen(false);
          refetch();
        },
        onError: (err: any) => {
          toast.error(err?.response?.data?.message || 'Could not complete the job. Try again.');
        },
      }
    );
  };

  // Switch selected job and update query parameter
  const handleSelectJob = (jobId: string) => {
    setSelectedJobId(jobId);
    setSearchParams({ jobId });
    const target = activeJobs.find((j) => j.id === jobId);
    if (target) {
      const lat = target.latitude ?? target.serviceLatitude;
      const lng = target.longitude ?? target.serviceLongitude;
      if (lat && lng && map && isLoaded) {
        map.flyTo({ center: [Number(lng), Number(lat)], zoom: 15, duration: 900 });
      }
    }
  };

  // Determine current progression stage
  const currentStage: 'PENDING' | 'ACCEPTED' | 'EN_ROUTE' | 'ON_SCENE' = (() => {
    if (!currentJob) return 'PENDING';
    const disp = currentJob.dispositionNotes;
    const st = currentJob.status;
    if (
      disp === 'ON_SCENE' ||
      disp === 'ARRIVED' ||
      st === 'ON_SCENE' ||
      st === 'ARRIVED' ||
      st === 'IN_PROGRESS'
    ) {
      return 'ON_SCENE';
    }
    if (disp === 'EN_ROUTE' || st === 'EN_ROUTE') {
      return 'EN_ROUTE';
    }
    if (disp === 'ACCEPTED' || st === 'ACCEPTED' || st === 'ASSIGNED') {
      return 'ACCEPTED';
    }
    return 'PENDING';
  })();

  const customerName =
    currentJob?.customer?.fullName ||
    currentJob?.customer?.name ||
    currentJob?.recipientName ||
    'Customer';
  const customerPhone = currentJob?.customer?.phone || currentJob?.recipientPhone;
  const addressText =
    currentJob?.locationAddress || currentJob?.serviceAddress || 'No address recorded';

  const nextStep = {
    PENDING: { label: 'Accept job', run: () => handleStatusAction('ACCEPTED') },
    ACCEPTED: { label: 'I am on my way', run: () => handleStatusAction('EN_ROUTE') },
    EN_ROUTE: { label: 'I have arrived', run: () => handleStatusAction('ON_SCENE') },
    ON_SCENE: { label: 'Complete job', run: () => setIsPaymentModalOpen(true) },
  }[currentStage];

  const jobCode = (job: any) => job.jobCode || job.jobNumber || job.id.slice(0, 6);

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <PageHeader
        title="Live map"
        className="max-sm:flex-row max-sm:items-center"
        actions={
          <Button size="lg" onClick={() => navigate('/technician')}>
            <ArrowLeft className="size-4" />
            My jobs
          </Button>
        }
      />

      {activeJobs.length > 1 && (
        <Select
          aria-label="Job on the map"
          value={selectedJobId || currentJob?.id || ''}
          onChange={(e) => handleSelectJob(e.target.value)}
        >
          {activeJobs.map((j) => (
            <option key={j.id} value={j.id}>
              {jobCode(j)}: {STAGES[j.status as keyof typeof STAGES]?.label ?? 'In progress'}
            </option>
          ))}
        </Select>
      )}

      {gpsError && (!myLocation || gpsError.toLowerCase().includes('denied') || gpsError.toLowerCase().includes('permission')) && (
        <p role="alert" className="text-sm text-red-700">
          {gpsError} You can still change the status yourself.
        </p>
      )}

      <div className="overflow-clip rounded-xl border border-slate-200 bg-white">
        {/* The map container stays in the page while jobs load, so the map can start. */}
        <div
          className={
            isFullScreen ? 'fixed inset-0 z-50 flex flex-col bg-white' : 'relative h-[420px] w-full overflow-hidden bg-slate-100'
          }
        >
          <div ref={containerRef} className="w-full h-full" style={{ minHeight: '420px' }} />

          {isLoading && (
            <p role="status" className="absolute inset-0 z-20 flex items-center justify-center bg-white/80 text-sm text-slate-700">
              Loading your jobs…
            </p>
          )}

          <div className="absolute left-3 top-3 z-10 flex flex-col gap-2">
            <Button
              size="icon"
              className="size-11"
              onClick={() => setIsFullScreen((prev) => !prev)}
              aria-label={isFullScreen ? 'Leave full screen' : 'Full screen map'}
              title={isFullScreen ? 'Leave full screen' : 'Full screen map'}
            >
              {isFullScreen ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
            </Button>
            <Button
              size="icon"
              className="size-11"
              onClick={handleCenterMyLocation}
              aria-label="Show my location"
              title="Show my location"
            >
              <LocateFixed className="size-4" />
            </Button>
            <Button
              size="icon"
              className="size-11"
              onClick={handleFitBothLocations}
              aria-label="Show me and the job"
              title="Show me and the job"
            >
              <Navigation className="size-4" />
            </Button>
          </div>

          {isFullScreen && currentJob && (
            <div className="absolute inset-x-3 bottom-3 z-10 mx-auto max-w-xl space-y-3 rounded-xl border border-slate-200 bg-white p-4 text-sm">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="font-semibold tabular-nums text-slate-900">{jobCode(currentJob)}</span>
                  <StatusDot {...STAGES[currentStage]} />
                </div>
                <p className="mt-1 break-words font-semibold text-slate-900">{addressText}</p>
                <p className="text-slate-700">{customerName}</p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button size="lg" onClick={() => setIsDetailModalOpen(true)}>
                  Details
                </Button>
                <Button size="lg" onClick={() => setIsFullScreen(false)}>
                  Smaller map
                </Button>
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-slate-200 px-4 py-3 text-sm text-slate-700 sm:px-5">
          <StatusDot status={isTracking ? 'ACTIVE' : 'INACTIVE'} label={isTracking ? 'Location on' : 'Location off'} />
          <span>
            {isGeocoding
              ? 'Finding the address…'
              : distanceToJobMeters !== null
              ? `${
                  distanceToJobMeters > 1000
                    ? `${(distanceToJobMeters / 1000).toFixed(2)} km`
                    : `${distanceToJobMeters} m`
                } to the job`
              : 'Waiting for your location'}
          </span>
        </div>

        {currentJob ? (
          <div className="space-y-4 border-t border-slate-200 p-4 text-sm leading-5 text-slate-700 sm:px-5">
            <div className="flex items-center justify-between gap-3">
              <span className="font-semibold tabular-nums text-slate-900">{jobCode(currentJob)}</span>
              <StatusDot {...STAGES[currentStage]} />
            </div>
            <div>
              <p className="break-words text-base font-semibold leading-6 text-slate-900">{addressText}</p>
              <p className="mt-2 font-semibold text-slate-900">{customerName}</p>
              {currentJob.serviceType && <p>{currentJob.serviceType}</p>}
            </div>
            {customerPhone && (
              <a href={`tel:${customerPhone}`} className="btn-secondary btn-lg w-full tabular-nums">
                Call {customerPhone}
              </a>
            )}
            <label className="flex min-h-11 cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                checked={autoStatusEnabled}
                onChange={(e) => setAutoStatusEnabled(e.target.checked)}
                className="size-5 shrink-0"
              />
              Change my status by itself when I set off and when I arrive
            </label>
            <div className="space-y-2">
              <Button
                variant="primary"
                size="lg"
                className="min-h-12 w-full text-base"
                disabled={isUpdatingStatus}
                onClick={nextStep.run}
              >
                {nextStep.label}
              </Button>
              <Button size="lg" className="w-full" onClick={() => setIsDetailModalOpen(true)}>
                Details
              </Button>
            </div>
          </div>
        ) : (
          <p className="border-t border-slate-200 px-4 py-8 text-center text-sm text-slate-600">
            You have no jobs right now.
          </p>
        )}
      </div>

      {currentJob && (
        <TechnicianJobDetailModal
          isOpen={isDetailModalOpen}
          job={currentJob}
          currencySymbol={currencySymbol}
          onClose={() => setIsDetailModalOpen(false)}
          onOpenPaymentModal={() => {
            setIsPaymentModalOpen(true);
          }}
        />
      )}

      {currentJob && (
        <TechnicianPaymentModal
          isOpen={isPaymentModalOpen}
          job={currentJob}
          currencySymbol={currencySymbol}
          isSubmitting={updateStatusMutation.isPending}
          onClose={() => setIsPaymentModalOpen(false)}
          onComplete={handleCompletePayment}
        />
      )}
    </div>
  );
};

export default TechnicianLiveTrackPage;
