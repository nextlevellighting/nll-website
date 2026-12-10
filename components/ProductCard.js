import Link from 'next/link';
import { formatPrice } from '@/lib/products';

export default function ProductCard({ product }) {
  const comingSoon = product.status === 'coming_soon';
  return (
    <Link href={`/products/${product.slug}`} className="product-card">
      <div className="product-image">
        {product.image_url ? (
          <img src={product.image_url} alt={product.name} />
        ) : (
          <div className="image-placeholder">Photo coming</div>
        )}
        {comingSoon && <span className="badge">Coming soon</span>}
      </div>
      <div className="product-info">
        <span className="category">{product.category}</span>
        <h3>{product.name}</h3>
        <p className="muted">{product.short_description}</p>
        <span className="price">{comingSoon ? 'Coming soon' : formatPrice(product.price_cents)}</span>
      </div>
    </Link>
  );
}
