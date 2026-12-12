import ProductCard from '@/components/ProductCard';
import { getProducts } from '@/lib/products';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Shop' };

export default async function ProductsPage() {
  const products = await getProducts();

  return (
    <>
      <section className="page-header">
        <div className="container">
          <h1>Shop</h1>
          <p>Rock lights, mounts and controllers.</p>
        </div>
      </section>
      <section className="section">
        <div className="container">
          {products.length === 0 ? (
            <p className="muted">No products yet — check back soon.</p>
          ) : (
            <div className="product-grid">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
