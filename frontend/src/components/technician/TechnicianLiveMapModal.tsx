// frontend/src/components/technician/TechnicianLiveMapModal.tsx
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { X, Maximize2, Minimize2 } from 'lucide-react';
import { useMapbox } from '../../hooks/useMapbox';
import { MAPBOX_TOKEN } from '../../constants/mapboxConfig';
import { mapService } from '../../services/mapService';
import { getNavigationUrl } from '../../utils/navigation';
import { TechnicianJobDetailModal } from './TechnicianJobDetailModal';
import Button from '../ui/Button';
import Dialog from '../ui/Dialog';
import StatusDot from '../ui/StatusDot';
import { cn } from '../../utils/cn';
import CopyButton from './CopyButton';
import { STAGES, jobPopupContent } from './technicianJob';

interface TechnicianLiveMapModalProps {
  isOpen: boolean;
  onClose: () => void;
  job: any | null;
  currencySymbol?: string;
  onOpenPaymentModal: (job: any) => void;
  onStatusUpdate: (jobId: string, status: string) => void;
  onAccept?: (jobId: string) => void;
  onDecline?: (job: any) => void;
  myLocation?: { lat: number; lng: number; heading?: number | null; speed?: number | null } | null;
  distanceToJobMeters?: number | null;
  displacementMeters?: number | null;
  isTracking?: boolean;
  gpsError?: string | null;
  requestImmediateLocation?: () => void;
}

// Calculate straight-line geodesic displacement (shortest path magnitude in physics)
const calculateDisplacementMeters = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
  const R = 6371e3; // Earth radius in meters
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const formatDisplacement = (meters: number | null): string => {
  if (meters === null || isNaN(meters)) return '';
  if (meters >= 1000) {
    const km = (meters / 1000).toFixed(1);
    const mi = (meters / 1609.34).toFixed(1);
    return `${km} km (${mi} mi)`;
  }
  return `${Math.round(meters)} m`;
};

const MAP_NOTE = 'absolute left-3 z-10 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[13px] leading-5 text-slate-900';

export const TechnicianLiveMapModal: React.FC<TechnicianLiveMapModalProps> = ({
  isOpen,
  onClose,
  job,
  currencySymbol = '$',
  onOpenPaymentModal,
  onStatusUpdate,
  onAccept,
  onDecline,
  myLocation,
  distanceToJobMeters,
  displacementMeters: propDisplacementMeters,
  isTracking: _isTracking = false,
  gpsError,
  requestImmediateLocation: _requestImmediateLocation,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [destinationCoords, setDestinationCoords] = useState<[number, number] | null>(null);
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [roadRouteCoords, setRoadRouteCoords] = useState<[number, number][] | null>(null);
  const [roadDistanceMeters, setRoadDistanceMeters] = useState<number | null>(null);
  const [roadDurationSeconds, setRoadDurationSeconds] = useState<number | null>(null);

  const techMarkerRef = useRef<mapboxgl.Marker | null>(null);
  const jobMarkerRef = useRef<mapboxgl.Marker | null>(null);
  const displacementMarkerRef = useRef<mapboxgl.Marker | null>(null);
  const hasAutoFittedRef = useRef<string | null>(null);
  const lastFetchedRouteOriginRef = useRef<[number, number] | null>(null);

  // Initialize Mapbox map instance without default system controls
  const { containerRef, map, isLoaded } = useMapbox({
    center: [-79.3832, 43.6532],
    zoom: 13,
    enabled: isOpen,
    showControls: false,
  });

  // Shortest path displacement calculation (Euclidean/geodesic straight-line vector in physics)
  const computedDisplacementMeters = useMemo(() => {
    if (typeof propDisplacementMeters === 'number' && !isNaN(propDisplacementMeters)) {
      return propDisplacementMeters;
    }
    if (typeof distanceToJobMeters === 'number' && !isNaN(distanceToJobMeters)) {
      return distanceToJobMeters;
    }
    if (!myLocation || !destinationCoords) return null;
    return calculateDisplacementMeters(
      myLocation.lat,
      myLocation.lng,
      destinationCoords[1],
      destinationCoords[0]
    );
  }, [propDisplacementMeters, distanceToJobMeters, myLocation, destinationCoords]);

  // Fetch actual driving road route from Mapbox Directions API (following streets, not in the air)
  useEffect(() => {
    if (!myLocation || !destinationCoords || !MAPBOX_TOKEN) {
      setRoadRouteCoords(null);
      return;
    }

    const startLng = myLocation.lng;
    const startLat = myLocation.lat;
    const destLng = destinationCoords[0];
    const destLat = destinationCoords[1];

    // Throttle: if origin moved < 35 meters and we already have route coords, don't re-query
    if (lastFetchedRouteOriginRef.current && roadRouteCoords && roadRouteCoords.length > 0) {
      const movedMeters = calculateDisplacementMeters(
        lastFetchedRouteOriginRef.current[1],
        lastFetchedRouteOriginRef.current[0],
        startLat,
        startLng
      );
      if (movedMeters < 35) {
        return;
      }
    }

    const abortController = new AbortController();

    const dirUrl = `https://api.mapbox.com/directions/v5/mapbox/driving/${startLng},${startLat};${destLng},${destLat}?geometries=geojson&overview=full&access_token=${MAPBOX_TOKEN}`;

    fetch(dirUrl, { signal: abortController.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`Directions error: ${res.status}`);
        return res.json();
      })
      .then((data) => {
        const route = data?.routes?.[0];
        if (route?.geometry?.coordinates && route.geometry.coordinates.length > 1) {
          lastFetchedRouteOriginRef.current = [startLng, startLat];
          setRoadRouteCoords(route.geometry.coordinates as [number, number][]);
          setRoadDistanceMeters(typeof route.distance === 'number' ? route.distance : null);
          setRoadDurationSeconds(typeof route.duration === 'number' ? route.duration : null);
        }
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          console.warn('[TechnicianLiveMapModal] Failed to fetch driving route:', err);
        }
      });

    return () => {
      abortController.abort();
    };
  }, [myLocation?.lat, myLocation?.lng, destinationCoords?.[0], destinationCoords?.[1]]);

  // Resolve Destination Coordinates (From job coords or geocoding fallback)
  useEffect(() => {
    if (!isOpen || !job) {
      return;
    }

    const rawLat = job.latitude ?? job.serviceLatitude;
    const rawLng = job.longitude ?? job.serviceLongitude;

    if (
      rawLat !== null &&
      rawLat !== undefined &&
      rawLng !== null &&
      rawLng !== undefined &&
      !isNaN(Number(rawLat)) &&
      !isNaN(Number(rawLng)) &&
      (Number(rawLat) !== 0 || Number(rawLng) !== 0)
    ) {
      setDestinationCoords([Number(rawLng), Number(rawLat)]);
      return;
    }

    const address = job.locationAddress || job.serviceAddress;
    if (address) {
      setIsGeocoding(true);
      let isMounted = true;
      mapService
        .geocode(address, job.countryCode)
        .then((res) => {
          if (isMounted && res && res.latitude && res.longitude) {
            setDestinationCoords([res.longitude, res.latitude]);
          }
        })
        .catch((err) => {
          console.warn('[TechnicianLiveMapModal] Geocode fallback error:', err);
        })
        .finally(() => {
          if (isMounted) setIsGeocoding(false);
        });

      return () => {
        isMounted = false;
      };
    }
  }, [
    isOpen,
    job?.id,
    job?.latitude,
    job?.longitude,
    job?.serviceLatitude,
    job?.serviceLongitude,
    job?.locationAddress,
    job?.serviceAddress,
    job?.countryCode,
  ]);

  // Fit Both Points & Road Route
  const handleFitBounds = useCallback(() => {
    if (!map) return;
    const bounds = new mapboxgl.LngLatBounds();
    let hasCoords = false;

    if (roadRouteCoords && roadRouteCoords.length > 1) {
      roadRouteCoords.forEach((pt) => bounds.extend(pt));
      hasCoords = true;
    } else {
      if (myLocation) {
        bounds.extend([myLocation.lng, myLocation.lat]);
        hasCoords = true;
      }
      if (destinationCoords) {
        bounds.extend(destinationCoords);
        hasCoords = true;
      }
    }

    if (hasCoords) {
      map.fitBounds(bounds, { padding: 45, maxZoom: 15, duration: 600 });
    }
  }, [map, roadRouteCoords, myLocation, destinationCoords]);

  // Smoothly resize map canvas when toggling expanded mode, opening, or during modal transitions
  useEffect(() => {
    if (!map || !isLoaded) return;

    // Immediate resize
    map.resize();

    // Multi-interval resize during and after the 300ms CSS transition to eliminate any canvas blank gap
    const delays = [50, 100, 150, 200, 250, 300, 350, 420, 550];
    const timers = delays.map((ms) =>
      setTimeout(() => {
        if (map) {
          map.resize();
        }
      }, ms)
    );

    // After expansion animation completes, re-fit bounds to optimize view for the new aspect ratio
    const fitTimer = setTimeout(() => {
      if (map) {
        map.resize();
        handleFitBounds();
      }
    }, 320);

    return () => {
      timers.forEach(clearTimeout);
      clearTimeout(fitTimer);
    };
  }, [isExpanded, isOpen, isLoaded, map, handleFitBounds]);

  // Center/Fly to destination on initial load
  useEffect(() => {
    if (!map || !isLoaded || !destinationCoords) return;
    map.flyTo({
      center: destinationCoords,
      zoom: 14,
      essential: true,
      duration: 1000,
    });
  }, [destinationCoords, map, isLoaded]);

  // Update Technician Live Marker
  useEffect(() => {
    if (!map || !isLoaded || !myLocation) return;

    if (!techMarkerRef.current) {
      const el = document.createElement('div');
      el.className = 'tech-live-marker';
      el.innerHTML = `
        <div style="position: relative; display: flex; align-items: center; justify-content: center;">
          <div style="position: absolute; width: 34px; height: 34px; background: rgba(16, 185, 129, 0.4); border-radius: 9999px; animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>
          <div style="width: 18px; height: 18px; background: #10b981; border: 3px solid #ffffff; border-radius: 9999px; box-shadow: 0 2px 6px rgba(0,0,0,0.35);"></div>
        </div>
      `;

      techMarkerRef.current = new mapboxgl.Marker({ element: el })
        .setLngLat([myLocation.lng, myLocation.lat])
        .setPopup(new mapboxgl.Popup({ offset: 16 }).setHTML('<strong>My Location</strong>'))
        .addTo(map);
    } else {
      techMarkerRef.current.setLngLat([myLocation.lng, myLocation.lat]);
    }
  }, [myLocation, isLoaded, map]);

  // Update Job Destination Marker & Highlighted Shortest Displacement Path
  useEffect(() => {
    if (!map || !isLoaded) return;

    if (jobMarkerRef.current) {
      jobMarkerRef.current.remove();
      jobMarkerRef.current = null;
    }

    if (destinationCoords) {
      const el = document.createElement('div');
      el.innerHTML = `
        <div style="background: #ef4444; color: white; padding: 5px 10px; border-radius: 999px; font-weight: 700; font-size: 12px; border: 2px solid white; box-shadow: 0 4px 10px rgba(0,0,0,0.3); display: flex; align-items: center; gap: 4px; cursor: pointer;">
          <span></span>
        </div>
      `;
      el.querySelector('span')!.textContent = `#${job?.jobCode || job?.jobNumber || 'JOB'}`;

      const customerLabel = job?.customer?.fullName || job?.customer?.name || job?.recipientName || 'Customer';
      const addressLabel = job?.locationAddress || job?.serviceAddress || 'Job Location';

      jobMarkerRef.current = new mapboxgl.Marker({ element: el })
        .setLngLat(destinationCoords)
        .setPopup(
          new mapboxgl.Popup({ offset: 20 }).setDOMContent(jobPopupContent(customerLabel, addressLabel))
        )
        .addTo(map);
    }

    // Draw / Highlight Shortest Driving Way (Following roads/streets, NOT in the air)
    const sourceId = 'modal-tech-job-route';
    const casingLayerId = 'modal-tech-job-route-casing';
    const coreLayerId = 'modal-tech-job-route-core';
    const dashLayerId = 'modal-tech-job-route-dash';
    const hasBothPoints = myLocation && destinationCoords;

    // Use actual road network coordinates from Mapbox Directions API
    const routeCoords: [number, number][] =
      roadRouteCoords && roadRouteCoords.length > 1
        ? roadRouteCoords
        : hasBothPoints
        ? [
            [myLocation.lng, myLocation.lat],
            [destinationCoords[0], destinationCoords[1]],
          ]
        : [];

    const geojsonData: any = {
      type: 'FeatureCollection',
      features: routeCoords.length > 0
        ? [
            {
              type: 'Feature',
              geometry: {
                type: 'LineString',
                coordinates: routeCoords,
              },
              properties: {
                title: 'Shortest Driving Route',
                roadDistance: roadDistanceMeters
                  ? `${(roadDistanceMeters / 1000).toFixed(1)} km`
                  : formatDisplacement(computedDisplacementMeters),
              },
            },
          ]
        : [],
    };

    const applyLayers = () => {
      const existingSource = map.getSource(sourceId) as mapboxgl.GeoJSONSource;
      if (existingSource) {
        existingSource.setData(geojsonData);
      } else {
        map.addSource(sourceId, { type: 'geojson', data: geojsonData });
      }

      // Layer 1: High-visibility glowing aura casing
      if (!map.getLayer(casingLayerId)) {
        map.addLayer({
          id: casingLayerId,
          type: 'line',
          source: sourceId,
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': '#2563eb',
            'line-width': 8,
            'line-opacity': 0.4,
            'line-blur': 2,
          },
        });
      }

      // Layer 2: Core solid shortest road path line
      if (!map.getLayer(coreLayerId)) {
        map.addLayer({
          id: coreLayerId,
          type: 'line',
          source: sourceId,
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': '#1d4ed8',
            'line-width': 4,
            'line-opacity': 0.95,
          },
        });
      }

      // Layer 3: Contrasting bright animated/directional dash accent
      if (!map.getLayer(dashLayerId)) {
        map.addLayer({
          id: dashLayerId,
          type: 'line',
          source: sourceId,
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': '#93c5fd',
            'line-width': 2,
            'line-dasharray': [2, 3],
          },
        });
      }
    };

    if (map.isStyleLoaded()) {
      applyLayers();
    } else {
      map.once('style.load', applyLayers);
    }

    // Update midpoint route badge marker directly on the road
    if (displacementMarkerRef.current) {
      displacementMarkerRef.current.remove();
      displacementMarkerRef.current = null;
    }

    if (routeCoords.length > 0) {
      const midIndex = Math.floor(routeCoords.length / 2);
      const [midLng, midLat] = routeCoords[midIndex];

      const displayText = roadDistanceMeters
        ? `${(roadDistanceMeters / 1000).toFixed(1)} km (~${Math.max(1, Math.round((roadDurationSeconds || 0) / 60))} min)`
        : formatDisplacement(computedDisplacementMeters);

      const midEl = document.createElement('div');
      midEl.className = 'road-route-marker';
      midEl.innerHTML = `
        <div style="background: #0f172a; color: #ffffff; padding: 3px 8px; border-radius: 6px; font-weight: 600; font-size: 12px; white-space: nowrap; pointer-events: none;">
          ${displayText}
        </div>
      `;

      displacementMarkerRef.current = new mapboxgl.Marker({ element: midEl })
        .setLngLat([midLng, midLat])
        .addTo(map);
    }

    return () => {
      if (displacementMarkerRef.current) {
        displacementMarkerRef.current.remove();
        displacementMarkerRef.current = null;
      }
    };
  }, [
    job,
    destinationCoords,
    myLocation,
    roadRouteCoords,
    roadDistanceMeters,
    roadDurationSeconds,
    computedDisplacementMeters,
    isLoaded,
    map,
  ]);

  // Auto-fit bounds on initial load so both driver and job with road route are visible
  useEffect(() => {
    if (!map || !isLoaded || !myLocation || !destinationCoords) return;
    const fitKey = `${job?.id}_${destinationCoords[0].toFixed(4)}_${destinationCoords[1].toFixed(4)}`;
    if (hasAutoFittedRef.current === fitKey) return;
    hasAutoFittedRef.current = fitKey;

    const bounds = new mapboxgl.LngLatBounds();
    if (roadRouteCoords && roadRouteCoords.length > 1) {
      roadRouteCoords.forEach((pt) => bounds.extend(pt));
    } else {
      bounds.extend([myLocation.lng, myLocation.lat]);
      bounds.extend(destinationCoords);
    }
    map.fitBounds(bounds, { padding: 45, maxZoom: 15, duration: 1000 });
  }, [map, isLoaded, myLocation, destinationCoords, roadRouteCoords, job?.id]);

  // Determine Current Stage
  const currentStage: 'PENDING' | 'ACCEPTED' | 'EN_ROUTE' | 'ON_SCENE' = useMemo(() => {
    if (!job) return 'PENDING';
    const disp = job.dispositionNotes;
    const st = job.status;
    if (disp === 'ON_SCENE' || disp === 'ARRIVED' || st === 'ON_SCENE' || st === 'ARRIVED' || st === 'IN_PROGRESS') {
      return 'ON_SCENE';
    }
    if (disp === 'EN_ROUTE' || st === 'EN_ROUTE') {
      return 'EN_ROUTE';
    }
    if (disp === 'ACCEPTED' || st === 'ACCEPTED' || st === 'ASSIGNED') {
      return 'ACCEPTED';
    }
    return 'PENDING';
  }, [job]);

  if (!isOpen || !job) return null;

  const customerName = job.customer?.fullName || job.customer?.name || job.recipientName || 'Customer';
  const customerPhone = job.customer?.phone || job.recipientPhone;
  const addressText = job.locationAddress || job.serviceAddress || 'No address recorded';
  const navUrl = getNavigationUrl({
    latitude: job.serviceLatitude ?? job.latitude,
    longitude: job.serviceLongitude ?? job.longitude,
    address: addressText,
  });

  const nextStep = {
    PENDING: {
      label: 'Accept job',
      run: () => {
        onClose();
        onAccept?.(job.id);
      },
    },
    ACCEPTED: { label: 'I am on my way', run: () => onStatusUpdate(job.id, 'EN_ROUTE') },
    EN_ROUTE: { label: 'I have arrived', run: () => onStatusUpdate(job.id, 'ON_SCENE') },
    ON_SCENE: { label: 'Complete job', run: () => onOpenPaymentModal(job) },
  }[currentStage];
  const canDecline = currentStage === 'PENDING' && Boolean(onDecline);

  return (
    <>
      <Dialog
        placement="fill"
        aria-label={`Map for job ${job.jobCode || job.jobNumber}`}
        onClose={onClose}
        onTransitionEnd={() => {
          if (map) {
            map.resize();
          }
        }}
        className={`transition-all duration-300 ${
          isExpanded 
            ? 'h-full sm:h-[95vh] sm:max-w-5xl' 
            : 'h-full sm:h-auto sm:max-h-[90vh] sm:max-w-2xl'
        }`}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 py-2 pl-4 pr-2">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3">
            <h2 className="text-base font-semibold leading-6 tabular-nums">{job.jobCode || job.jobNumber}</h2>
            <StatusDot {...STAGES[currentStage]} />
          </div>
          <div className="flex shrink-0 items-center">
            <Button
              variant="ghost"
              size="icon"
              className="size-11"
              onClick={() => setIsExpanded(!isExpanded)}
              aria-label={isExpanded ? 'Smaller map' : 'Larger map'}
              title={isExpanded ? 'Smaller map' : 'Larger map'}
            >
              {isExpanded ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
            </Button>
            <Button variant="ghost" size="icon" className="size-11" onClick={onClose} aria-label="Close map" title="Close map">
              <X className="size-5" />
            </Button>
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          <div
            className={cn(
              'relative w-full shrink-0 overflow-hidden bg-slate-100',
              isExpanded ? 'h-[60dvh]' : 'h-[42dvh] sm:h-[280px]'
            )}
          >
            <div ref={containerRef} className="absolute inset-0 w-full h-full" />

            {!isGeocoding && (roadDistanceMeters !== null || computedDisplacementMeters !== null) && (
              <p className={cn(MAP_NOTE, 'top-3 font-semibold tabular-nums')}>
                {roadDistanceMeters !== null
                  ? `${(roadDistanceMeters / 1000).toFixed(1)} km`
                  : formatDisplacement(computedDisplacementMeters)}
                {roadDurationSeconds !== null && `, about ${Math.max(1, Math.round(roadDurationSeconds / 60))} min drive`}
              </p>
            )}

            {isGeocoding && (
              <p role="status" className={cn(MAP_NOTE, 'top-3')}>
                Finding the address…
              </p>
            )}

            {gpsError && (!myLocation || gpsError.toLowerCase().includes('denied') || gpsError.toLowerCase().includes('permission')) && (
              <p role="alert" className={cn(MAP_NOTE, 'bottom-3 right-3 text-red-700')}>
                {gpsError}
              </p>
            )}
          </div>

          <div className="flex-1 space-y-3 p-4 text-sm leading-5 text-slate-700 sm:px-5">
            <div className="flex items-start justify-between gap-3">
              <p className="min-w-0 break-words text-base font-semibold leading-6 text-slate-900">{addressText}</p>
              {(job.locationAddress || job.serviceAddress) && <CopyButton text={addressText} what="Address" />}
            </div>
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="break-words font-semibold text-slate-900">{customerName}</p>
                <p className="tabular-nums">{customerPhone || 'No phone number recorded'}</p>
              </div>
              {customerPhone && <CopyButton text={customerPhone} what="Phone number" />}
            </div>
          </div>
        </div>

        <div className="shrink-0 space-y-2 border-t border-slate-200 p-4">
          <Button variant="primary" size="lg" className="min-h-12 w-full text-base" onClick={nextStep.run}>
            {nextStep.label}
          </Button>
          <div className={cn('grid gap-2', canDecline ? 'grid-cols-3' : 'grid-cols-2')}>
            {canDecline && (
              <Button
                size="lg"
                className="px-2 sm:px-2"
                onClick={() => {
                  onClose();
                  onDecline?.(job);
                }}
              >
                Decline
              </Button>
            )}
            <a href={navUrl} target="_blank" rel="noreferrer" className="btn-secondary btn-lg px-2 sm:px-2">
              Directions
            </a>
            <Button size="lg" className="px-2 sm:px-2" onClick={() => setIsDetailModalOpen(true)}>
              Details
            </Button>
          </div>
          <p className="text-xs text-slate-600">
            With location on, your status changes by itself when you set off and when you arrive.
          </p>
        </div>
      </Dialog>

      {isDetailModalOpen && (
        <TechnicianJobDetailModal
          isOpen={true}
          job={job}
          onClose={() => setIsDetailModalOpen(false)}
          onOpenPaymentModal={() => {
            setIsDetailModalOpen(false);
            onOpenPaymentModal(job);
          }}
          currencySymbol={currencySymbol}
        />
      )}
    </>
  );
};

export default TechnicianLiveMapModal;
