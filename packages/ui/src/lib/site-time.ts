export const SITE_TIMEZONE = 'Asia/Qatar';

/** Qatar keeps a fixed UTC+03:00 offset with no daylight saving. */
export const SITE_UTC_OFFSET_MINUTES = 180;

const pad = (value: number) => String(value).padStart(2, '0');

/**
 * Converts a `datetime-local` control value into the exact instant it
 * represents in Qatar local time.
 */
export function siteLocalToIso(value: string): string {
  if (!value) return '';
  const offset = `${SITE_UTC_OFFSET_MINUTES >= 0 ? '+' : '-'}${pad(
    Math.floor(Math.abs(SITE_UTC_OFFSET_MINUTES) / 60),
  )}:${pad(Math.abs(SITE_UTC_OFFSET_MINUTES) % 60)}`;
  const date = new Date(`${value}:00.000${offset}`);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString();
}

/** Converts an instant into the value a `datetime-local` control expects. */
export function isoToSiteLocal(iso?: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const shifted = new Date(
    date.getTime() + SITE_UTC_OFFSET_MINUTES * 60 * 1000,
  );
  return shifted.toISOString().slice(0, 16);
}

/** Converts a selected Qatar calendar date to its inclusive end-of-day instant. */
export function siteDateToEndOfDayIso(value: string): string {
  if (!value) return '';
  const offset = `${SITE_UTC_OFFSET_MINUTES >= 0 ? '+' : '-'}${pad(
    Math.floor(Math.abs(SITE_UTC_OFFSET_MINUTES) / 60),
  )}:${pad(Math.abs(SITE_UTC_OFFSET_MINUTES) % 60)}`;
  const date = new Date(`${value}T23:59:59.999${offset}`);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString();
}

/** Converts a stored instant to its calendar date in Qatar. */
export function isoToSiteDate(iso?: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const shifted = new Date(
    date.getTime() + SITE_UTC_OFFSET_MINUTES * 60 * 1000,
  );
  return shifted.toISOString().slice(0, 10);
}

/** Renders an instant in Qatar local time for tables and detail panels. */
export function formatSiteDateTime(iso?: string | null): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-GB', {
    timeZone: SITE_TIMEZONE,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

/** Renders only the calendar part of an instant in Qatar local time. */
export function formatSiteDate(iso?: string | null): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-GB', {
    timeZone: SITE_TIMEZONE,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}
