import React, { useEffect, useRef } from 'react';
import { useMapbox, DARK_MAP_STYLE, DEFAULT_MAP_STYLE } from '../../hooks/useMapbox';
import { addMapMarker } from './MapMarker';
import { createJobPopupHtml } from './MapPopup';
import type { MapJob } from '../../services/mapService';
import MapFrame from './MapFrame';

interface JobMapProps {
  jobs: MapJob[];
  selectedJobId?: string | null;
  onSelectJob?: (job: MapJob) => void;
  className?: string;
  height?: string;
}

export const JobMap: React.FC<JobMapProps> = ({
  jobs,
  selectedJobId,
  onSelectJob,
  className = '',
  height = '500px',
}) => {
  const { containerRef, map, isLoaded, fitBounds, flyTo, setStyle, error } = useMapbox();
  const markersRef = useRef<mapboxgl.Marker[]>([]);
  const [isDarkMode, setIsDarkMode] = React.useState(false);

  // Render markers when map is loaded or jobs update
  useEffect(() => {
    if (!map || !isLoaded) return;

    // Clear existing markers
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    const validJobs = jobs.filter((j) => typeof j.serviceLatitude === 'number' && typeof j.serviceLongitude === 'number' && !isNaN(j.serviceLatitude) && !isNaN(j.serviceLongitude));
    const coordsList: [number, number][] = [];

    validJobs.forEach((job) => {
      const coords: [number, number] = [job.serviceLongitude, job.serviceLatitude];
      coordsList.push(coords);

      const isSelected = selectedJobId === job.id;
      const isUrgent = job.urgency === 'URGENT';
      const color =
        job.status === 'COMPLETED'
          ? '#94a3b8'
          : ['ASSIGNED', 'EN_ROUTE', 'ON_SCENE', 'ARRIVED', 'IN_PROGRESS'].includes(job.status)
          ? '#2563eb'
          : '#f59e0b';

      const popupHtml = createJobPopupHtml(job);

      const marker = addMapMarker(
        map,
        coords,
        popupHtml,
        {
          type: 'job',
          color: isSelected ? '#0f172a' : color,
          isUrgent: isUrgent && job.status !== 'COMPLETED',
        },
        () => onSelectJob?.(job)
      );

      markersRef.current.push(marker);

      if (isSelected) {
        marker.togglePopup();
      }
    });

    if (coordsList.length > 0 && !selectedJobId) {
      fitBounds(coordsList, 50);
    }
  }, [map, isLoaded, jobs, onSelectJob]);

  // Focus selected job
  useEffect(() => {
    if (!selectedJobId || !map) return;
    const target = jobs.find((j) => j.id === selectedJobId);
    if (target && target.serviceLatitude && target.serviceLongitude) {
      flyTo([target.serviceLongitude, target.serviceLatitude], 15);
    }
  }, [selectedJobId, jobs, map, flyTo]);

  const toggleTheme = () => {
    const next = !isDarkMode;
    setIsDarkMode(next);
    setStyle(next ? DARK_MAP_STYLE : DEFAULT_MAP_STYLE);
  };

  const handleFitAll = () => {
    const coords = jobs
      .filter((j) => j.serviceLatitude && j.serviceLongitude)
      .map((j) => [j.serviceLongitude, j.serviceLatitude] as [number, number]);
    if (coords.length > 0) fitBounds(coords, 50);
  };

  return (
    <MapFrame
      containerRef={containerRef}
      error={error}
      isDark={isDarkMode}
      onToggleDark={toggleTheme}
      onShowAll={handleFitAll}
      className={className}
      height={height}
    />
  );
};

export default JobMap;
