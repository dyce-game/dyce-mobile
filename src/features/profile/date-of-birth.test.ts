import {
  dateOfBirthFrom,
  digits,
  EMPTY_DOB,
  formatBirthDate,
  isoFromLocalDate,
  localDateFromIso,
  PICKER_MIN_DATE,
  pickerMaxDate,
  pickerStartDate,
  todayUtc,
} from './date-of-birth';

const NOW = new Date('2026-06-01T12:00:00Z');
const parts = (day: string, month: string, year: string) => ({ day, month, year });

describe('dateOfBirthFrom', () => {
  it('turns the boxes into the date the server wants', () => {
    expect(dateOfBirthFrom(parts('9', '3', '1994'), NOW)).toEqual({ ok: true, date: '1994-03-09' });
    expect(dateOfBirthFrom(parts('09', '03', '1994'), NOW)).toEqual({
      ok: true,
      date: '1994-03-09',
    });
    expect(dateOfBirthFrom(parts('31', '12', '2000'), NOW)).toEqual({
      ok: true,
      date: '2000-12-31',
    });
  });

  it('accepts a real leap day and refuses a made-up one', () => {
    expect(dateOfBirthFrom(parts('29', '2', '2000'), NOW)).toEqual({
      ok: true,
      date: '2000-02-29',
    });
    expect(dateOfBirthFrom(parts('29', '2', '2001'), NOW)).toMatchObject({
      ok: false,
      reason: 'impossible',
    });
  });

  it('says what is wrong with each kind of mistake', () => {
    expect(dateOfBirthFrom(EMPTY_DOB, NOW)).toMatchObject({ ok: false, reason: 'empty' });
    expect(dateOfBirthFrom(parts('', '3', '1994'), NOW)).toMatchObject({
      ok: false,
      reason: 'incomplete',
    });
    expect(dateOfBirthFrom(parts('9', '3', '94'), NOW)).toMatchObject({
      ok: false,
      reason: 'incomplete',
    });
    expect(dateOfBirthFrom(parts('31', '4', '1994'), NOW)).toMatchObject({
      ok: false,
      reason: 'impossible',
    });
    expect(dateOfBirthFrom(parts('1', '13', '1994'), NOW)).toMatchObject({
      ok: false,
      reason: 'impossible',
    });
    expect(dateOfBirthFrom(parts('0', '5', '1994'), NOW)).toMatchObject({
      ok: false,
      reason: 'impossible',
    });
    expect(dateOfBirthFrom(parts('1', '1', '1899'), NOW)).toMatchObject({
      ok: false,
      reason: 'old',
    });
    expect(dateOfBirthFrom(parts('2', '6', '2026'), NOW)).toMatchObject({
      ok: false,
      reason: 'future',
    });
    expect(dateOfBirthFrom(parts('1', '1', '2999'), NOW)).toMatchObject({
      ok: false,
      reason: 'future',
    });
  });

  it('allows today, which is the edge of "not in the future"', () => {
    expect(dateOfBirthFrom(parts('1', '6', '2026'), NOW)).toEqual({ ok: true, date: '2026-06-01' });
  });

  it('every refusal comes with a sentence to show', () => {
    const r = dateOfBirthFrom(parts('31', '2', '1990'), NOW);
    expect(r.ok === false && r.message.length > 10).toBe(true);
  });
});

describe('digits', () => {
  it('keeps digits only, up to the box length', () => {
    expect(digits('1a2b3', 2)).toBe('12');
    expect(digits('19-94', 4)).toBe('1994');
    expect(digits('', 2)).toBe('');
  });
});

describe('todayUtc', () => {
  it('is the UTC day', () => {
    expect(todayUtc(new Date('2026-12-06T23:59:00Z'))).toBe('2026-12-06');
  });
});

describe('native picker helpers', () => {
  it('turns a picked date into the day it shows, whatever the time zone', () => {
    expect(isoFromLocalDate(new Date(1994, 1, 15, 23, 59))).toBe('1994-02-15');
    expect(isoFromLocalDate(new Date(2000, 0, 1, 0, 0))).toBe('2000-01-01');
    expect(isoFromLocalDate(new Date(1990, 11, 31, 12))).toBe('1990-12-31');
  });

  it('round-trips a date through the picker', () => {
    for (const iso of ['1994-02-15', '2000-02-29', '1900-01-01', '2026-12-31']) {
      expect(isoFromLocalDate(localDateFromIso(iso))).toBe(iso);
    }
  });

  it('formats the chosen date for the field', () => {
    expect(formatBirthDate('1994-02-15')).toBe('15 February 1994');
    expect(formatBirthDate('2001-12-03')).toBe('3 December 2001');
  });

  it('limits the picker to 1900 until today and starts twenty years back', () => {
    const now = new Date(2026, 5, 1, 9);
    expect(isoFromLocalDate(PICKER_MIN_DATE)).toBe('1900-01-01');
    expect(isoFromLocalDate(pickerMaxDate(now))).toBe('2026-06-01');
    expect(isoFromLocalDate(pickerStartDate(now))).toBe('2006-06-01');
    // a 29 February start never lands on a day that does not exist
    expect(isoFromLocalDate(pickerStartDate(new Date(2028, 1, 29)))).toBe('2008-02-28');
  });
});
