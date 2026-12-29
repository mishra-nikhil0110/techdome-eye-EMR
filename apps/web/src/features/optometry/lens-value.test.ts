import { formatLens, parseLens, stepLens } from './lens-value';

describe('lens values', () => {
  it.each([
    ['-2.00', -2],
    ['+1.5', 1.5],
    ['plano', 0],
    ['', null],
    ['35', 35],
  ])('reads "%s"', (text, value) => {
    expect(parseLens(text, 'power')).toEqual({ isValid: true, value });
  });

  it.each(['-0.7', '-', 'abc', '1e2'])('refuses "%s"', (text) => {
    expect(parseLens(text, 'power').isValid).toBe(false);
  });

  it('steps by a quarter dioptre and by one degree', () => {
    expect(stepLens('-0.25', 'power', 1)).toBe('Plano');
    expect(stepLens('', 'power', -1)).toBe('-0.25');
    expect(stepLens('179', 'axis', 1)).toBe('180');
    expect(formatLens(3.5, 'power')).toBe('+3.50');
  });
});
