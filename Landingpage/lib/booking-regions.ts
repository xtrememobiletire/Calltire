export type CountryCode = "CA" | "US" | "UK";

interface BookingRegion {
  label: string;
  phonePlaceholder: string;
  addressPlaceholder: string;
  timezones: { label: string; value: string }[];
}

/** Countries the website accepts bookings from. The first time zone is the default. */
export const BOOKING_REGIONS: Record<CountryCode, BookingRegion> = {
  CA: {
    label: "Canada",
    phonePlaceholder: "(905) 000-0000",
    addressPlaceholder: "e.g. 120 Airport Rd, Unit 4, Mississauga, ON or Highway 401 Exit 320",
    timezones: [
      { label: "Eastern (Toronto)", value: "America/Toronto" },
      { label: "Pacific (Vancouver)", value: "America/Vancouver" },
      { label: "Mountain (Edmonton)", value: "America/Edmonton" },
      { label: "Central (Winnipeg)", value: "America/Winnipeg" },
      { label: "Saskatchewan (Regina)", value: "America/Regina" },
      { label: "Atlantic (Halifax)", value: "America/Halifax" },
      { label: "Newfoundland (St. John's)", value: "America/St_Johns" },
    ],
  },
  US: {
    label: "United States",
    phonePlaceholder: "(555) 555-0100",
    addressPlaceholder: "e.g. 1200 Main St, Manassas, VA 20110 or I-95 South, Exit 152",
    timezones: [
      { label: "Eastern (New York)", value: "America/New_York" },
      { label: "Central (Chicago)", value: "America/Chicago" },
      { label: "Mountain (Denver)", value: "America/Denver" },
      { label: "Arizona (Phoenix)", value: "America/Phoenix" },
      { label: "Pacific (Los Angeles)", value: "America/Los_Angeles" },
      { label: "Alaska (Anchorage)", value: "America/Anchorage" },
      { label: "Hawaii (Honolulu)", value: "Pacific/Honolulu" },
    ],
  },
  UK: {
    label: "United Kingdom",
    phonePlaceholder: "07700 900000",
    addressPlaceholder: "e.g. 10 High Street, Slough, SL1 1EL or M25 Junction 15",
    timezones: [{ label: "London (GMT/BST)", value: "Europe/London" }],
  },
};

export const COUNTRY_CODES = Object.keys(BOOKING_REGIONS) as CountryCode[];

/** Match the visitor's time zone, then browser language, to a region. Falls back to Canada. */
export function detectBookingRegion(timeZone: string, language: string): { country: CountryCode; timezone: string } {
  for (const country of COUNTRY_CODES) {
    if (BOOKING_REGIONS[country].timezones.some((tz) => tz.value === timeZone)) {
      return { country, timezone: timeZone };
    }
  }
  const country: CountryCode = /-US$/i.test(language) ? "US" : /-GB$/i.test(language) ? "UK" : "CA";
  return { country, timezone: BOOKING_REGIONS[country].timezones[0].value };
}

/** Parse "01:30 PM" or the 24-hour "13:30" produced by a time input. */
export function parseTime(value: string): { hours: number; minutes: number } | null {
  const match = /^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i.exec(value.trim());
  if (!match) return null;
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const meridiem = match[3]?.toUpperCase();
  if (meridiem === "PM" && hours < 12) hours += 12;
  if (meridiem === "AM" && hours === 12) hours = 0;
  return hours < 24 && minutes < 60 ? { hours, minutes } : null;
}

function zoneOffsetMs(instant: number, timeZone: string): number {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    })
      .formatToParts(instant)
      .map((part) => [part.type, Number(part.value)])
  );
  return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second) - instant;
}

/** Turn a calendar day and wall-clock time in a time zone into the exact instant. */
export function zonedTimeToDate(day: Date, time: { hours: number; minutes: number }, timeZone: string): Date {
  const wallClock = Date.UTC(day.getFullYear(), day.getMonth(), day.getDate(), time.hours, time.minutes);
  const firstGuess = wallClock - zoneOffsetMs(wallClock, timeZone);
  // A second pass corrects days when the clocks change
  return new Date(wallClock - zoneOffsetMs(firstGuess, timeZone));
}
