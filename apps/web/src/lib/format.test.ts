import { formatDate, formatTime, formatWait, minutesBetween } from './format';

describe('formatting', () => {
  it('shows hospital time', () => {
    expect(formatTime('2026-12-04T04:00:00.000Z')).toBe('09:30');
    expect(formatDate('2026-12-04')).toBe('4 Dec 2026');
  });

  it('describes waiting time', () => {
    expect(minutesBetween('2026-12-04T04:00:00Z', '2026-12-04T05:05:59Z')).toBe(65);
    expect(formatWait(5)).toBe('5 min');
    expect(formatWait(65)).toBe('1 h 5 min');
    expect(formatWait(2 * 24 * 60 + 185)).toBe('2 d 3 h');
  });
});
