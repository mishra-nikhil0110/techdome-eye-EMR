import { formatRupees, isRupeeText, parseRupees } from './rupees';

describe('rupees', () => {
  it.each([
    ['16200', 1_620_000],
    ['0.29', 29],
    ['', 0],
    ['.', 0],
    ['-5', 0],
    ['12.345', 0],
  ])('reads %p as %p paise', (text, paise) => {
    expect(parseRupees(text)).toBe(paise);
  });

  it('accepts only amounts with up to two decimals', () => {
    expect(isRupeeText('10.5')).toBe(true);
    expect(isRupeeText('1e3')).toBe(false);
  });

  it('writes paise as rupees', () => {
    expect(formatRupees(1_620_050)).toBe('16200.5');
  });
});
