import { hasDiscount, money, unitPrice } from '../api/format';

export default function Price({
  price,
  priceAfterDiscount,
}: {
  price: number;
  priceAfterDiscount?: number;
}) {
  const product = { price, priceAfterDiscount };
  return (
    <span className="price">
      <strong>{money(unitPrice(product))}</strong>
      {hasDiscount(product) && <s className="muted">{money(price)}</s>}
    </span>
  );
}
