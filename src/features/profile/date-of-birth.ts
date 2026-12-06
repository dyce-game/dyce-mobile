/**
 * Turning the three boxes of the date-of-birth field (day, month, year) into the `YYYY-MM-DD` the server wants, and
 * saying what is wrong when it can't be. Pure, so it is tested without a screen. The server checks the same things
 * again (birthDateSchema in @dyce/shared): this is only so the person hears about a typo before the request.
 */
export type DobParts = { day: string; month: string; year: string };

export const EMPTY_DOB: DobParts = { day: '', month: '', year: '' };

export type DobResult =
  | { ok: true; date: string }
  | {
      ok: false;
      reason: 'empty' | 'incomplete' | 'impossible' | 'future' | 'old';
      message: string;
    };

const pad = (n: number, width: number) => String(n).padStart(width, '0');

/** Today in UTC as `YYYY-MM-DD` (the server's day). */
export function todayUtc(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function dateOfBirthFrom(parts: DobParts, now: Date = new Date()): DobResult {
  const day = parts.day.trim();
  const month = parts.month.trim();
  const year = parts.year.trim();
  if (!day && !month && !year) {
    return { ok: false, reason: 'empty', message: 'Enter the day, month and year you were born.' };
  }
  if (!/^\d{1,2}$/.test(day) || !/^\d{1,2}$/.test(month) || !/^\d{4}$/.test(year)) {
    return {
      ok: false,
      reason: 'incomplete',
      message: 'Enter a two-digit day and month, and a four-digit year.',
    };
  }
  const [d, m, y] = [Number(day), Number(month), Number(year)];
  if (y < 1900) {
    return { ok: false, reason: 'old', message: 'Check the year: it needs to be 1900 or later.' };
  }
  const real = new Date(Date.UTC(y, m - 1, d));
  if (
    m < 1 ||
    m > 12 ||
    d < 1 ||
    real.getUTCFullYear() !== y ||
    real.getUTCMonth() !== m - 1 ||
    real.getUTCDate() !== d
  ) {
    return {
      ok: false,
      reason: 'impossible',
      message: "That date doesn't exist. Check the day and month.",
    };
  }
  const date = `${pad(y, 4)}-${pad(m, 2)}-${pad(d, 2)}`;
  if (date > todayUtc(now)) {
    return { ok: false, reason: 'future', message: "A date of birth can't be in the future." };
  }
  return { ok: true, date };
}

/** Keeps only digits and the length a box can hold. */
export function digits(text: string, max: number): string {
  return text.replace(/\D/g, '').slice(0, max);
}

// ---- the native date pickers (iOS and Android) work in JavaScript dates; the server wants `YYYY-MM-DD` -------------

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

/** The day a native picker hands back, as `YYYY-MM-DD` in the person's own calendar (not shifted by the time zone). */
export function isoFromLocalDate(date: Date): string {
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1, 2)}-${pad(date.getDate(), 2)}`;
}

/** `YYYY-MM-DD` as a local date at noon, so a native picker shows that exact day whatever the time zone. */
export function localDateFromIso(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

/** "15 February 1994": how the field shows the chosen date. */
export function formatBirthDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  return `${d} ${MONTHS[m - 1] ?? ''} ${y}`;
}

/** The earliest date a picker offers (the server refuses anything before 1900). */
export const PICKER_MIN_DATE = new Date(1900, 0, 1, 12);

/** The latest date a picker offers: today. */
export function pickerMaxDate(now: Date = new Date()): Date {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
}

/** Where a picker opens when nothing is chosen yet: twenty years ago, so the year is a short scroll away. */
export function pickerStartDate(now: Date = new Date()): Date {
  return new Date(now.getFullYear() - 20, now.getMonth(), Math.min(now.getDate(), 28), 12);
}
