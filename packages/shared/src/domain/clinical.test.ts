import { correctedIop, formatDioptre, isDioptreStep, isOutOfRange, nearRxFrom } from './clinical';

describe('clinical rules', () => {
  it('works out the near prescription', () => {
    const near = nearRxFrom({ sph: -2, cyl: -0.5, axis: 180, add: 2 });
    expect(near).toEqual({ sph: 0, cyl: -0.5, axis: 180 });
    expect(formatDioptre(near.sph ?? 1)).toBe('Plano');
    expect(nearRxFrom({ sph: 1.5, cyl: -0.75, axis: 90, add: 2 })).toEqual({
      sph: 3.5,
      cyl: -0.75,
      axis: 90,
    });
  });

  it('leaves near empty until distance and add are known', () => {
    expect(nearRxFrom({ sph: -2, cyl: -0.5, axis: 180, add: null }).sph).toBeNull();
  });

  it.each([
    [18, 585, 16],
    [22, 505, 24],
    [16, 544, 16.1],
    [18, null, null],
  ])('corrects IOP %s with CCT %s', (iop, cct, expected) => {
    expect(correctedIop(iop, cct)).toBe(expected);
  });

  it('flags values outside the clinical limits', () => {
    expect(isOutOfRange('sph', 35)).toBe(true);
    expect(isOutOfRange('sph', -30)).toBe(false);
    expect(isOutOfRange('axis', 181)).toBe(true);
    expect(isOutOfRange('cct', null)).toBe(false);
  });

  it('formats and steps dioptres', () => {
    expect(formatDioptre(3.5)).toBe('+3.50');
    expect(formatDioptre(-0.75)).toBe('-0.75');
    expect(isDioptreStep(-0.7)).toBe(false);
    expect(isDioptreStep(-0.75)).toBe(true);
  });
});
