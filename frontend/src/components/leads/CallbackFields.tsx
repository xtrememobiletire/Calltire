import { useId, useMemo } from 'react';
import { formatDualPktAndCustomerTime, resolveLeadTimezone, zonedWallTimeToUtc } from '../../utils/date';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Select from '../ui/Select';
import { CALLBACK_TIMEZONES, callbackIn, weekdayOf, type CallbackSlot } from './leadDisplay';

interface CallbackFieldsProps {
  lead: any;
  slot: CallbackSlot;
  onSlotChange: (slot: CallbackSlot) => void;
  timezone: string;
  onTimezoneChange: (timezone: string) => void;
  /** Lets the caller overwrite the weekday that follows from the date. */
  canEditDay?: boolean;
}

const PRESETS = [
  { hours: 2, label: 'In 2 hours' },
  { hours: 24, label: 'In 24 hours' },
  { hours: 48, label: 'In 2 days' },
];

const LABEL = 'mb-1 block text-[13px] font-medium text-slate-700';

/** When to call back, on the customer's clock, with the same moment in Pakistan shift time. */
export default function CallbackFields({
  lead,
  slot,
  onSlotChange,
  timezone,
  onTimezoneChange,
  canEditDay = false,
}: CallbackFieldsProps) {
  const id = useId();
  const { date, day, time } = slot;

  const preview = useMemo(() => {
    if (!lead || !date || !time) return null;
    const timeParts = time.match(/(\d{1,2}):(\d{2})/);
    if (!timeParts) return null;
    let hour = parseInt(timeParts[1], 10);
    const minute = parseInt(timeParts[2], 10);
    if (/pm/i.test(time) && hour < 12) hour += 12;
    if (/am/i.test(time) && hour === 12) hour = 0;
    const tz = timezone || resolveLeadTimezone(lead);
    return formatDualPktAndCustomerTime(zonedWallTimeToUtc(date, hour, minute, tz), tz);
  }, [date, time, timezone, lead]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {PRESETS.map(({ hours, label }) => (
          <Button
            key={hours}
            size="sm"
            className="max-sm:min-h-11"
            onClick={() => onSlotChange(callbackIn(hours, timezone || resolveLeadTimezone(lead)))}
          >
            {label}
          </Button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor={`${id}-date`} className={LABEL}>
            Date
          </label>
          <Input
            id={`${id}-date`}
            type="date"
            value={date}
            onChange={(e) => onSlotChange({ ...slot, date: e.target.value, day: e.target.value ? weekdayOf(e.target.value) : day })}
          />
        </div>
        <div>
          <label htmlFor={`${id}-time`} className={LABEL}>
            Time
          </label>
          <Input
            id={`${id}-time`}
            type="time"
            value={time}
            onChange={(e) => onSlotChange({ ...slot, time: e.target.value })}
          />
        </div>
        <div>
          <label htmlFor={`${id}-day`} className={LABEL}>
            Day
          </label>
          <Input
            id={`${id}-day`}
            value={day}
            readOnly={!canEditDay}
            placeholder="Follows the date"
            onChange={(e) => onSlotChange({ ...slot, day: e.target.value })}
          />
        </div>
        <div>
          <label htmlFor={`${id}-timezone`} className={LABEL}>
            Timezone
          </label>
          <Select id={`${id}-timezone`} value={timezone} onChange={(e) => onTimezoneChange(e.target.value)}>
            {CALLBACK_TIMEZONES.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {preview && (
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-[13px] leading-5">
          <dt className="text-slate-500">Customer&apos;s time</dt>
          <dd className="font-medium tabular-nums text-slate-900">{preview.customerLabel}</dd>
          <dt className="text-slate-500">Pakistan time</dt>
          <dd className="tabular-nums text-slate-700">{preview.pktLabel}</dd>
        </dl>
      )}
    </div>
  );
}
