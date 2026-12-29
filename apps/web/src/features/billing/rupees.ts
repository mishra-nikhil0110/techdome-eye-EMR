const PAISE_PER_RUPEE = 100;
const RUPEES = /^\d{0,8}(\.\d{0,2})?$/;

export const isRupeeText = (text: string): boolean => RUPEES.test(text);

export function parseRupees(text: string): number {
  const rupees = isRupeeText(text) ? Number(text) : 0;
  return Number.isFinite(rupees) ? Math.round(rupees * PAISE_PER_RUPEE) : 0;
}

export const formatRupees = (amountPaise: number): string => String(amountPaise / PAISE_PER_RUPEE);
