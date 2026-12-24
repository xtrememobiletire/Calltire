import mapboxgl from 'mapbox-gl';

export type MarkerType = 'job' | 'fleet' | 'customer' | 'driver';

export interface CreateMarkerOptions {
  type: MarkerType;
  color?: string;
  label?: string;
  /** Draws a red ring, for urgent jobs. */
  isUrgent?: boolean;
}

const COLORS: Record<MarkerType, string> = {
  job: '#f59e0b',
  fleet: '#2563eb',
  customer: '#059669',
  driver: '#0f172a',
};

export function createCustomMarkerElement({ type, color, label, isUrgent }: CreateMarkerOptions): HTMLElement {
  const el = document.createElement('div');
  el.className = 'mapbox-custom-marker';
  el.style.cursor = 'pointer';

  // Mapbox positions the outer element with its own transform, so all styling goes on the dot inside.
  const dot = document.createElement('div');
  Object.assign(dot.style, {
    width: label ? '28px' : '20px',
    height: label ? '28px' : '20px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: '50%',
    border: '3px solid white',
    backgroundColor: color ?? COLORS[type],
    boxShadow: `0 0 0 ${isUrgent ? '3px #dc2626' : '1px rgba(15,23,42,0.35)'}`,
    color: 'white',
    fontSize: '12px',
    fontWeight: '600',
  });
  if (label) dot.innerText = label.slice(0, 3);
  el.append(dot);

  return el;
}

/** Adds a marker with a popup. htmlContent must already be escaped. */
export function addMapMarker(
  map: mapboxgl.Map,
  coords: [number, number],
  htmlContent: string,
  markerOptions: CreateMarkerOptions,
  onClick?: () => void
): mapboxgl.Marker {
  const el = createCustomMarkerElement(markerOptions);
  if (onClick) {
    el.addEventListener('click', onClick);
  }

  const popup = new mapboxgl.Popup({ offset: 16, closeButton: true, maxWidth: '320px' }).setHTML(htmlContent);
  return new mapboxgl.Marker(el).setLngLat(coords).setPopup(popup).addTo(map);
}
