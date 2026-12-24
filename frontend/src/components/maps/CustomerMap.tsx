import React, { useEffect, useRef } from 'react';
import { useMapbox, DARK_MAP_STYLE, DEFAULT_MAP_STYLE } from '../../hooks/useMapbox';
import { addMapMarker } from './MapMarker';
import { createCustomerPopupHtml } from './MapPopup';
import type { MapCustomer } from '../../services/mapService';
import MapFrame from './MapFrame';

interface CustomerMapProps {
  customers: MapCustomer[];
  selectedCustomerId?: string | null;
  onSelectCustomer?: (customer: MapCustomer) => void;
  className?: string;
  height?: string;
}

export const CustomerMap: React.FC<CustomerMapProps> = ({
  customers,
  selectedCustomerId,
  onSelectCustomer,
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

    const validCustomers = customers.filter((c) => typeof c.latitude === 'number' && typeof c.longitude === 'number' && !isNaN(c.latitude) && !isNaN(c.longitude));
    const coordsList: [number, number][] = [];

    validCustomers.forEach((cust) => {
      const coords: [number, number] = [cust.longitude, cust.latitude];
      coordsList.push(coords);

      const isSelected = selectedCustomerId === cust.id;
      const popupHtml = createCustomerPopupHtml(cust);

      const marker = addMapMarker(
        map,
        coords,
        popupHtml,
        {
          type: 'customer',
          color: isSelected ? '#0f172a' : '#059669',
        },
        () => onSelectCustomer?.(cust)
      );

      markersRef.current.push(marker);

      if (isSelected) {
        marker.togglePopup();
      }
    });

    if (coordsList.length > 0 && !selectedCustomerId) {
      fitBounds(coordsList, 50);
    }
  }, [map, isLoaded, customers, onSelectCustomer]);

  useEffect(() => {
    if (!selectedCustomerId || !map) return;
    const target = customers.find((c) => c.id === selectedCustomerId);
    if (target && target.latitude && target.longitude) {
      flyTo([target.longitude, target.latitude], 14);
    }
  }, [selectedCustomerId, customers, map, flyTo]);

  const toggleTheme = () => {
    const next = !isDarkMode;
    setIsDarkMode(next);
    setStyle(next ? DARK_MAP_STYLE : DEFAULT_MAP_STYLE);
  };

  const handleFitAll = () => {
    const coords = customers
      .filter((c) => c.latitude && c.longitude)
      .map((c) => [c.longitude, c.latitude] as [number, number]);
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

export default CustomerMap;
