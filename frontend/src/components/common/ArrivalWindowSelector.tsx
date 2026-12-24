import React, { useState, useEffect } from 'react';
import {
  getDefaultTimezoneForCountry,
  getTodayInTz,
  getCurrentHourInTz,
  zonedWallTimeToUtc,
  formatTimeInTz,
  formatDate,
  PKT_TIMEZONE,
} from '../../utils/date';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Select from '../ui/Select';
import ChoiceButton from './ChoiceButton';

export interface ArrivalWindowData {
  arrivalWindowStart?: string; // ISO string
  arrivalWindowEnd?: string;   // ISO string
  estimatedArrivalMinutes?: number;
  appointmentDate?: string;    // ISO string
  displayLabel?: string;
  mode?: 'ETA' | 'WINDOW';
}

interface ArrivalWindowSelectorProps {
  value?: ArrivalWindowData;
  onChange: (data: ArrivalWindowData) => void;
  className?: string;
  onModeChange?: (mode: 'ETA' | 'WINDOW') => void;
  timezone?: string;
  countryCode?: string;
  showPktWindow?: boolean;
  hideModeToggle?: boolean;
  hidePresets?: boolean;
  hideSummaryStrip?: boolean;
}

const ETA_PRESETS = [
  { label: 'ASAP, 20 min', minutes: 20 },
  { label: '30 min', minutes: 30 },
  { label: '45 min', minutes: 45 },
  { label: '1 hour', minutes: 60 },
  { label: '90 min', minutes: 90 },
  { label: '2 hours', minutes: 120 },
];

const RANGE_PRESETS = [
  { id: '1HR', label: 'Next hour' },
  { id: '2HR', label: 'Next 2 hours' },
  { id: 'MORNING', label: 'Morning, 8 to 12' },
  { id: 'AFTERNOON', label: 'Afternoon, 12 to 5' },
  { id: 'EVENING', label: 'Evening, 5 to 9' },
] as const;

type DayHalf = 'AM' | 'PM';

interface TimeFieldProps {
  label: string;
  hour: number;
  minute: string;
  half: DayHalf;
  onChange: (hour: number, minute: string, half: DayHalf) => void;
}

function TimeField({ label, hour, minute, half, onChange }: TimeFieldProps) {
  return (
    <div role="group" aria-label={label}>
      <p className="mb-1.5 text-xs font-medium text-slate-700">{label}</p>
      <div className="flex items-center gap-1.5">
        <Select
          aria-label={`${label}, hour`}
          value={hour}
          onChange={(e) => onChange(Number(e.target.value), minute, half)}
          className="w-17 tabular-nums"
        >
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((h) => (
            <option key={h} value={h}>
              {h}
            </option>
          ))}
        </Select>
        <span className="text-slate-500">:</span>
        <Select
          aria-label={`${label}, minutes`}
          value={minute}
          onChange={(e) => onChange(hour, e.target.value, half)}
          className="w-17 tabular-nums"
        >
          {['00', '15', '30', '45'].map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </Select>
        {(['AM', 'PM'] as const).map((option) => (
          <ChoiceButton key={option} selected={half === option} onClick={() => onChange(hour, minute, option)}>
            {option}
          </ChoiceButton>
        ))}
      </div>
    </div>
  );
}

export const ArrivalWindowSelector: React.FC<ArrivalWindowSelectorProps> = ({
  value,
  onChange,
  className = '',
  onModeChange,
  timezone,
  countryCode,
  showPktWindow = false,
  hideModeToggle = false,
  hidePresets = false,
  hideSummaryStrip = false,
}) => {
  const activeTz = timezone || getDefaultTimezoneForCountry(countryCode);
  const todayStr = getTodayInTz(activeTz);
  const [windowDate, setWindowDate] = useState<string>(todayStr);

  useEffect(() => {
    setWindowDate(getTodayInTz(activeTz));
  }, [activeTz]);

  const [mode, setMode] = useState<'ETA' | 'WINDOW'>(
    value?.mode || (value?.arrivalWindowStart && !value?.estimatedArrivalMinutes ? 'WINDOW' : 'ETA')
  );
  const [selectedEta, setSelectedEta] = useState<number>(value?.estimatedArrivalMinutes || 30);

  useEffect(() => {
    if (value?.mode && value.mode !== mode) {
      setMode(value.mode);
    }
  }, [value?.mode]);

  const currentHour = getCurrentHourInTz(activeTz);
  const nextHour = (currentHour + 1) % 24;
  const afterNext = (currentHour + 2) % 24;

  const [startHour, setStartHour] = useState<number>(nextHour % 12 === 0 ? 12 : nextHour % 12);
  const [startMinute, setStartMinute] = useState<string>('00');
  const [startAmPm, setStartAmPm] = useState<'AM' | 'PM'>(nextHour >= 12 ? 'PM' : 'AM');

  const [endHour, setEndHour] = useState<number>(afterNext % 12 === 0 ? 12 : afterNext % 12);
  const [endMinute, setEndMinute] = useState<string>('00');
  const [endAmPm, setEndAmPm] = useState<'AM' | 'PM'>(afterNext >= 12 ? 'PM' : 'AM');

  // Synchronize state when incoming value has a specified window/appointment date
  useEffect(() => {
    const rawTarget = value?.arrivalWindowStart || value?.appointmentDate;
    if (!rawTarget) return;
    const d = new Date(rawTarget);
    if (isNaN(d.getTime())) return;

    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: activeTz,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: 'numeric',
        minute: '2-digit',
        hour12: false,
      }).formatToParts(d);

      const y = parts.find((p) => p.type === 'year')?.value;
      const m = parts.find((p) => p.type === 'month')?.value;
      const day = parts.find((p) => p.type === 'day')?.value;
      const h24 = Number(parts.find((p) => p.type === 'hour')?.value ?? 0) % 24;
      const min = parts.find((p) => p.type === 'minute')?.value ?? '00';

      if (y && m && day) {
        setWindowDate(`${y}-${m}-${day}`);
      }

      const sAmpm: 'AM' | 'PM' = h24 >= 12 ? 'PM' : 'AM';
      const sH = h24 % 12 === 0 ? 12 : h24 % 12;
      setStartHour(sH);
      setStartMinute(min);
      setStartAmPm(sAmpm);

      if (value?.arrivalWindowEnd) {
        const endD = new Date(value.arrivalWindowEnd);
        if (!isNaN(endD.getTime())) {
          const endParts = new Intl.DateTimeFormat('en-US', {
            timeZone: activeTz,
            hour: 'numeric',
            minute: '2-digit',
            hour12: false,
          }).formatToParts(endD);
          const eh24 = Number(endParts.find((p) => p.type === 'hour')?.value ?? 0) % 24;
          const emin = endParts.find((p) => p.type === 'minute')?.value ?? '00';
          const eAmpm: 'AM' | 'PM' = eh24 >= 12 ? 'PM' : 'AM';
          const eH = eh24 % 12 === 0 ? 12 : eh24 % 12;
          setEndHour(eH);
          setEndMinute(emin);
          setEndAmPm(eAmpm);
        }
      }
    } catch {}
  }, [value?.arrivalWindowStart, value?.appointmentDate, value?.arrivalWindowEnd, activeTz]);

  // Helper to convert 12h + AM/PM to 24h
  const to24Hour = (hour: number, ampm: 'AM' | 'PM') => {
    if (ampm === 'AM') {
      return hour === 12 ? 0 : hour;
    }
    return hour === 12 ? 12 : hour + 12;
  };

  // Sync state when ETA changes
  const handleEtaSelect = (minutes: number) => {
    setSelectedEta(minutes);
    const arrivalTime = new Date(Date.now() + minutes * 60000);
    const windowEnd = new Date(arrivalTime.getTime() + 30 * 60000); // 30m buffer

    onChange({
      estimatedArrivalMinutes: minutes,
      appointmentDate: arrivalTime.toISOString(),
      arrivalWindowStart: arrivalTime.toISOString(),
      arrivalWindowEnd: windowEnd.toISOString(),
      displayLabel: `ETA ~${minutes}m (${formatTimeInTz(arrivalTime, activeTz)})`,
      mode: 'ETA',
    });
    if (onModeChange) onModeChange('ETA');
  };

  // Sync state when Scheduled Window changes
  const updateWindowTimes = (
    dateStr: string,
    sH: number,
    sM: string,
    sAmpm: 'AM' | 'PM',
    eH: number,
    eM: string,
    eAmpm: 'AM' | 'PM'
  ) => {
    try {
      const sHour24 = to24Hour(sH, sAmpm);
      const startDate = zonedWallTimeToUtc(dateStr, sHour24, parseInt(sM, 10), activeTz);

      const eHour24 = to24Hour(eH, eAmpm);
      const endDate = zonedWallTimeToUtc(dateStr, eHour24, parseInt(eM, 10), activeTz);

      // If end time is before or equal to start time, push end time to +1 hr
      const finalEndDate = endDate <= startDate ? new Date(startDate.getTime() + 60 * 60000) : endDate;
      const tzShort = activeTz.split('/')[1]?.replace(/_/g, ' ') || activeTz;
      const label = `${sH}:${sM} ${sAmpm} – ${eH}:${eM} ${eAmpm} (${tzShort})`;

      onChange({
        arrivalWindowStart: startDate.toISOString(),
        arrivalWindowEnd: finalEndDate.toISOString(),
        appointmentDate: startDate.toISOString(),
        estimatedArrivalMinutes: undefined,
        displayLabel: `${dateStr === todayStr ? 'Today' : dateStr} (${label})`,
        mode: 'WINDOW',
      });
      if (onModeChange) onModeChange('WINDOW');
    } catch {
      // Fallback
    }
  };

  // Handle Quick Range presets
  const applyPresetRange = (preset: '1HR' | '2HR' | 'MORNING' | 'AFTERNOON' | 'EVENING') => {
    let sH = 9, sM = '00', sAmpm: 'AM' | 'PM' = 'AM';
    let eH = 10, eM = '00', eAmpm: 'AM' | 'PM' = 'AM';

    if (preset === '1HR') {
      const currentHour = getCurrentHourInTz(activeTz);
      const nextHour = (currentHour + 1) % 24;
      const afterNext = (currentHour + 2) % 24;

      sAmpm = nextHour >= 12 ? 'PM' : 'AM';
      sH = nextHour % 12 === 0 ? 12 : nextHour % 12;

      eAmpm = afterNext >= 12 ? 'PM' : 'AM';
      eH = afterNext % 12 === 0 ? 12 : afterNext % 12;
    } else if (preset === '2HR') {
      const currentHour = getCurrentHourInTz(activeTz);
      const nextHour = (currentHour + 1) % 24;
      const afterTwo = (currentHour + 3) % 24;

      sAmpm = nextHour >= 12 ? 'PM' : 'AM';
      sH = nextHour % 12 === 0 ? 12 : nextHour % 12;

      eAmpm = afterTwo >= 12 ? 'PM' : 'AM';
      eH = afterTwo % 12 === 0 ? 12 : afterTwo % 12;
    } else if (preset === 'MORNING') {
      sH = 8; sM = '00'; sAmpm = 'AM';
      eH = 12; eM = '00'; eAmpm = 'PM';
    } else if (preset === 'AFTERNOON') {
      sH = 12; sM = '00'; sAmpm = 'PM';
      eH = 5; eM = '00'; eAmpm = 'PM';
    } else if (preset === 'EVENING') {
      sH = 5; sM = '00'; sAmpm = 'PM';
      eH = 9; eM = '00'; eAmpm = 'PM';
    }

    setStartHour(sH);
    setStartMinute(sM);
    setStartAmPm(sAmpm);
    setEndHour(eH);
    setEndMinute(eM);
    setEndAmPm(eAmpm);

    updateWindowTimes(windowDate, sH, sM, sAmpm, eH, eM, eAmpm);
  };

  // Initial setup: ensure arrivalWindowStart, arrivalWindowEnd, and displayLabel are always populated
  useEffect(() => {
    if (!value?.arrivalWindowStart) {
      if (mode === 'WINDOW') {
        updateWindowTimes(windowDate, startHour, startMinute, startAmPm, endHour, endMinute, endAmPm);
      } else {
        handleEtaSelect(value?.estimatedArrivalMinutes || selectedEta || 30);
      }
    }
  }, [activeTz, mode]);

  const promisedAt = value?.arrivalWindowStart || value?.appointmentDate;

  const promisedIn = (tz: string) =>
    `${formatDate(promisedAt, tz)}${value?.arrivalWindowEnd ? ` – ${formatTimeInTz(value.arrivalWindowEnd, tz)}` : ''}`;

  return (
    <div className={`space-y-4 ${className}`}>
      {!hideModeToggle && (
        <div role="group" aria-label="How to set the arrival time" className="grid grid-cols-2 gap-2">
          <ChoiceButton
            selected={mode === 'ETA'}
            onClick={() => {
              setMode('ETA');
              handleEtaSelect(selectedEta);
            }}
          >
            Time from now
          </ChoiceButton>
          <ChoiceButton
            selected={mode === 'WINDOW'}
            onClick={() => {
              setMode('WINDOW');
              updateWindowTimes(windowDate, startHour, startMinute, startAmPm, endHour, endMinute, endAmPm);
            }}
          >
            Time window
          </ChoiceButton>
        </div>
      )}

      {mode === 'ETA' && (
        <div className="@container">
          <div role="group" aria-label="Arrive within" className="grid grid-cols-3 gap-2 @min-[36rem]:grid-cols-6">
            {ETA_PRESETS.map((preset) => (
              <ChoiceButton
                key={preset.minutes}
                selected={selectedEta === preset.minutes}
                onClick={() => handleEtaSelect(preset.minutes)}
                className="whitespace-normal px-1.5"
              >
                {preset.label}
              </ChoiceButton>
            ))}
          </div>
        </div>
      )}

      {mode === 'WINDOW' && (
        <div className="space-y-4">
          {!hidePresets && (
            <div className="flex flex-wrap gap-2">
              {RANGE_PRESETS.map((preset) => (
                <Button
                  key={preset.id}
                  size="sm"
                  onClick={() => applyPresetRange(preset.id)}
                  className="min-h-11 sm:min-h-8"
                >
                  {preset.label}
                </Button>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-x-6 gap-y-4">
            <label className="block w-full sm:w-44">
              <span className="mb-1.5 block text-xs font-medium text-slate-700">Date</span>
              <Input
                type="date"
                value={windowDate}
                min={todayStr}
                onChange={(e) => {
                  const d = e.target.value;
                  setWindowDate(d);
                  updateWindowTimes(d, startHour, startMinute, startAmPm, endHour, endMinute, endAmPm);
                }}
              />
            </label>
            <TimeField
              label="Arrive after"
              hour={startHour}
              minute={startMinute}
              half={startAmPm}
              onChange={(h, m, half) => {
                setStartHour(h);
                setStartMinute(m);
                setStartAmPm(half);
                updateWindowTimes(windowDate, h, m, half, endHour, endMinute, endAmPm);
              }}
            />
            <TimeField
              label="Arrive before"
              hour={endHour}
              minute={endMinute}
              half={endAmPm}
              onChange={(h, m, half) => {
                setEndHour(h);
                setEndMinute(m);
                setEndAmPm(half);
                updateWindowTimes(windowDate, startHour, startMinute, startAmPm, h, m, half);
              }}
            />
          </div>
        </div>
      )}

      {hideSummaryStrip
        ? mode === 'ETA' && (
            <p className="text-xs text-slate-500">Promised arrival: {value?.displayLabel || `~${selectedEta}m`}</p>
          )
        : promisedAt && (
            <dl className="flex flex-wrap gap-x-8 gap-y-2 text-[13px] leading-5">
              <div>
                <dt className="text-xs text-slate-500">Promised arrival, customer's time</dt>
                <dd className="font-medium tabular-nums text-slate-900">{promisedIn(activeTz)}</dd>
              </div>
              {showPktWindow && (
                <div>
                  <dt className="text-xs text-slate-500">Pakistan time</dt>
                  <dd className="tabular-nums text-slate-700">{promisedIn(PKT_TIMEZONE)}</dd>
                </div>
              )}
            </dl>
          )}
    </div>
  );
};
