import {
  addDuration,
  ageOn,
  birthDateForAge,
  DEFAULT_REVIEW,
  financialYearOf,
  formatSeriesNumber,
  hospitalDate,
  nextWorkingDay,
  startDateOf,
} from './calendar';

const HOLIDAYS = new Set(['2026-12-25']);

describe('calendar rules', () => {
  it('uses the hospital date, not the server date', () => {
    expect(hospitalDate(new Date('2026-12-03T18:29:59Z'))).toBe('2026-12-03');
    expect(hospitalDate(new Date('2026-12-03T18:30:00Z'))).toBe('2026-12-04');
  });

  it.each([
    [{ value: 6, unit: 'M' }, '2026-06-04'],
    [{ value: 2, unit: 'W' }, '2026-11-20'],
    [{ value: 3, unit: 'D' }, '2026-12-01'],
    [{ value: 1, unit: 'Y' }, '2025-12-04'],
  ] as const)('works out the start date for %o', (duration, expected) => {
    expect(startDateOf('2026-12-04', duration)).toBe(expected);
  });

  it('keeps month arithmetic inside the target month', () => {
    expect(startDateOf('2026-03-31', { value: 1, unit: 'M' })).toBe('2026-02-28');
    expect(startDateOf('2028-02-29', { value: 1, unit: 'Y' })).toBe('2027-02-28');
  });

  it('defaults the review to one week', () => {
    expect(addDuration('2026-12-04', DEFAULT_REVIEW)).toBe('2026-12-11');
  });

  it.each([
    ['2026-12-04', '2026-12-05'],
    ['2026-12-05', '2026-12-07'],
    ['2026-12-24', '2026-12-26'],
  ])('finds the working day after %s', (today, expected) => {
    expect(nextWorkingDay(today, HOLIDAYS)).toBe(expected);
  });

  it('converts between birth date and age', () => {
    expect(ageOn('1968-03-14', '2026-12-04')).toBe(58);
    expect(ageOn('1968-12-05', '2026-12-04')).toBe(57);
    expect(ageOn(birthDateForAge(58, '2026-12-04'), '2026-12-04')).toBe(58);
  });

  it('starts the financial year in April', () => {
    expect(financialYearOf('2026-03-31')).toBe('25-26');
    expect(financialYearOf('2026-04-01')).toBe('26-27');
    expect(financialYearOf('2027-03-31')).toBe('26-27');
    expect(formatSeriesNumber('OP', '26-27', 1)).toBe('OP/26-27/0001');
  });
});
