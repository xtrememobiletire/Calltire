import { useState, useEffect, useRef } from 'react';
import { Search, Loader2, X } from 'lucide-react';
import { MAPBOX_TOKEN } from '../../constants/mapboxConfig';
import { resolveTimezoneFromCoords } from '../../utils/date';
import { cn } from '../../utils/cn';
import Button from '../ui/Button';
import Input from '../ui/Input';

export interface GeocodeLocation {
  address: string;
  latitude: number;
  longitude: number;
  timezone: string;
}

interface AddressAutocompleteInputProps {
  value: string;
  onChange: (val: string) => void;
  onSelectLocation?: (loc: GeocodeLocation) => void;
  countryCode?: string;
  placeholder?: string;
  className?: string;
  required?: boolean;
  autoFocus?: boolean;
}

interface SuggestionItem {
  id: string;
  place_name: string;
  center: [number, number]; // [lng, lat]
}

export default function AddressAutocompleteInput({
  value,
  onChange,
  onSelectLocation,
  countryCode = 'CA',
  placeholder = 'Street, intersection or postal code',
  className = '',
  required = false,
  autoFocus = false,
}: AddressAutocompleteInputProps) {
  const [suggestions, setSuggestions] = useState<SuggestionItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchSuggestions = async (query: string) => {
    if (!query || query.trim().length < 3) {
      setSuggestions([]);
      setIsOpen(false);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const rawCc = (countryCode || 'CA').toLowerCase();
      const cc = rawCc === 'uk' ? 'gb' : rawCc;
      const token = MAPBOX_TOKEN;
      const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query.trim())}.json?access_token=${token}&country=${cc}&limit=5`;
      const res = await fetch(url);
      const data = await res.json();

      if (data && Array.isArray(data.features)) {
        const list: SuggestionItem[] = data.features.map((f: any) => ({
          id: f.id,
          place_name: f.place_name,
          center: f.center,
        }));
        setSuggestions(list);
        setIsOpen(list.length > 0);
      } else {
        setSuggestions([]);
        setIsOpen(false);
      }
    } catch {
      setSuggestions([]);
      setIsOpen(false);
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (text: string) => {
    onChange(text);

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      fetchSuggestions(text);
    }, 280);
  };

  const handleSelect = (item: SuggestionItem) => {
    onChange(item.place_name);
    setIsOpen(false);
    setSuggestions([]);

    if (onSelectLocation && item.center && item.center.length === 2) {
      const longitude = item.center[0];
      const latitude = item.center[1];
      const timezone = resolveTimezoneFromCoords(latitude, longitude, countryCode);
      onSelectLocation({
        address: item.place_name,
        longitude,
        latitude,
        timezone,
      });
    }
  };

  const handleClear = () => {
    onChange('');
    setSuggestions([]);
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
      <Input
        type="text"
        aria-label="Address"
        value={value}
        onChange={(e) => handleInputChange(e.target.value)}
        onFocus={() => {
          if (suggestions.length > 0) setIsOpen(true);
        }}
        placeholder={placeholder}
        required={required}
        autoFocus={autoFocus}
        className={cn('pl-9 pr-10', className)}
      />
      <div className="absolute inset-y-0 right-1 flex items-center">
        {isLoading ? (
          <Loader2 className="mr-2 size-4 animate-spin text-slate-500" />
        ) : (
          value && (
            <Button variant="ghost" size="icon" onClick={handleClear} aria-label="Clear address" title="Clear address">
              <X className="size-4" />
            </Button>
          )
        )}
      </div>

      {isOpen && suggestions.length > 0 && (
        <ul className="absolute inset-x-0 top-full z-50 mt-1 max-h-60 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-300 bg-white shadow-lg">
          {suggestions.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => handleSelect(s)}
                className="min-h-11 w-full cursor-pointer px-3 py-2 text-left text-[13px] leading-5 text-slate-900 transition-colors hover:bg-slate-50 focus-visible:bg-slate-100 focus-visible:outline-none"
              >
                {s.place_name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
