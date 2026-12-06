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
