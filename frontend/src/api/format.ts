// Prices are shown in Saudi riyal, written "SR" (e.g. "SR 1,299.00").
const CURRENCY = 'SR';

const numbers = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const money = (amount: number): string =>
  `${CURRENCY} ${numbers.format(amount)}`;

interface Priced {
  price: number;
  priceAfterDiscount?: number;
}

// Mirrors the backend: a priceAfterDiscount above 0 is the price actually charged.
export const unitPrice = (p: Priced): number =>
  p.priceAfterDiscount && p.priceAfterDiscount > 0 ? p.priceAfterDiscount : p.price;

export const hasDiscount = (p: Priced): boolean => unitPrice(p) < p.price;
