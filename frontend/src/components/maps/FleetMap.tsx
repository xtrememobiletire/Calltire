import React, { useEffect, useRef } from 'react';
import { useMapbox, DARK_MAP_STYLE, DEFAULT_MAP_STYLE } from '../../hooks/useMapbox';
import { addMapMarker } from './MapMarker';
import { createFleetPopupHtml } from './MapPopup';
import type { MapFleet } from '../../services/mapService';
import MapFrame from './MapFrame';

interface FleetMapProps {
  fleets: MapFleet[];
  selectedFleetId?: string | null;
  onSelectFleet?: (fleet: MapFleet) => void;
  className?: string;
  height?: string;
}

export const FleetMap: React.FC<FleetMapProps> = ({
  fleets,
  selectedFleetId,
  onSelectFleet,
  className = '',
  height = '500px',
}) => {
  const { containerRef, map, isLoaded, fitBounds, flyTo, setStyle, error } = useMapbox();
  const markersRef = useRef<mapboxgl.Marker[]>([]);
  const [isDarkMode, setIsDarkMode] = React.useState(false);

  useEffect(() => {
    if (!map || !isLoaded) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    const validFleets = fleets.filter((f) => typeof f.latitude === 'number' && typeof f.longitude === 'number' && !isNaN(f.latitude) && !isNaN(f.longitude));
    const coordsList: [number, number][] = [];

    validFleets.forEach((fleet) => {
      const coords: [number, number] = [fleet.longitude, fleet.latitude];
      coordsList.push(coords);

      const isSelected = selectedFleetId === fleet.id;
      const color =
        fleet.status === 'APPROVED' ? '#2563eb' : fleet.status === 'PENDING' ? '#d97706' : '#dc2626';

      const popupHtml = createFleetPopupHtml(fleet);

      const marker = addMapMarker(
        map,
        coords,
        popupHtml,
        {
          type: 'fleet',
          color: isSelected ? '#0f172a' : color,
        },
        () => onSelectFleet?.(fleet)
      );

      markersRef.current.push(marker);

      if (isSelected) {
        marker.togglePopup();
      }
    });

    if (coordsList.length > 0 && !selectedFleetId) {
      fitBounds(coordsList, 50);
    }
  }, [map, isLoaded, fleets, onSelectFleet]);

  useEffect(() => {
    if (!selectedFleetId || !map) return;
    const target = fleets.find((f) => f.id === selectedFleetId);
    if (target && target.latitude && target.longitude) {
      flyTo([target.longitude, target.latitude], 14);
    }
  }, [selectedFleetId, fleets, map, flyTo]);

  const toggleTheme = () => {
    const next = !isDarkMode;
    setIsDarkMode(next);
    setStyle(next ? DARK_MAP_STYLE : DEFAULT_MAP_STYLE);
  };

  const handleFitAll = () => {
    const coords = fleets
      .filter((f) => f.latitude && f.longitude)
      .map((f) => [f.longitude, f.latitude] as [number, number]);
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

export default FleetMap;
