import { Link } from 'react-router-dom';
import type { Product } from '../api/types';
import Price from './Price';
import ProductImage from './ProductImage';

export default function ProductCard({ product }: { product: Product }) {
  return (
    <li className="card">
      <Link to={`/product/${product._id}`} className="card-link">
        <ProductImage className="card-img" src={product.imageCover} alt="" />
        <div className="card-body">
          <h3>{product.title}</h3>
          <Price price={product.price} priceAfterDiscount={product.priceAfterDiscount} />
          <div className="muted small">
            {product.ratingsQuantity > 0 && (
              <span>
                ★ {product.ratingsAverage.toFixed(1)} ({product.ratingsQuantity}) ·{' '}
              </span>
            )}
            {product.quantity > 0 ? `${product.quantity} in stock` : 'Out of stock'}
          </div>
        </div>
      </Link>
    </li>
  );
}
