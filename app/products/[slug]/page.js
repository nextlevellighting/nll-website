import Link from 'next/link';
import { notFound } from 'next/navigation';
import AddToCart from '@/components/AddToCart';
import { formatPrice, getProductBySlug } from '@/lib/products';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: 'Product not found' };
  return { title: product.name, description: product.short_description };
}

export default async function ProductPage({ params }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const specs = (product.specs || '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
  const comingSoon = product.status === 'coming_soon';

  return (
    <section className="section">
      <div className="container">
        <p className="small muted" style={{ marginBottom: 24 }}>
          <Link href="/products">← Back to shop</Link>
        </p>
        <div className="product-detail">
          <div className="detail-image">
            {product.image_url ? (
              <img src={product.image_url} alt={product.name} />
            ) : (
              <div className="image-placeholder">Photo coming</div>
            )}
          </div>
          <div>
            <span className="category">{product.category}</span>
            <h1>{product.name}</h1>
            <div className="detail-price">
              {comingSoon ? 'Coming soon' : formatPrice(product.price_cents)}
            </div>
            <p className="pre">{product.description}</p>
            {specs.length > 0 && (
              <ul className="specs">
                {specs.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            )}
            <AddToCart product={product} />
          </div>
        </div>
      </div>
    </section>
  );
}
