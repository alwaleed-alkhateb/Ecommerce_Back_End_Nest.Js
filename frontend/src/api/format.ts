const formatter = new Intl.NumberFormat('en-EG', {
  style: 'currency',
  currency: 'EGP',
  maximumFractionDigits: 2,
});

export const money = (amount: number): string => formatter.format(amount);

interface Priced {
  price: number;
  priceAfterDiscount?: number;
}

// Mirrors the backend: a priceAfterDiscount above 0 is the price actually charged.
export const unitPrice = (p: Priced): number =>
  p.priceAfterDiscount && p.priceAfterDiscount > 0 ? p.priceAfterDiscount : p.price;

export const hasDiscount = (p: Priced): boolean => unitPrice(p) < p.price;
