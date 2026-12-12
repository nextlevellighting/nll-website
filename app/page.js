import Link from 'next/link';
import ProductCard from '@/components/ProductCard';
import { getProducts } from '@/lib/products';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const products = await getProducts();
  const featured = products.slice(0, 3);

  return (
    <>
      <section className="hero">
        <div className="container">
          <h1>
            Take your rig to the <span>next level.</span>
          </h1>
          <p>
            Rock lights, no-drill magnetic mounts and lighting controllers built for trucks, Jeeps
            and off-road rigs.
          </p>
          <div className="hero-actions">
            <Link href="/products" className="btn btn-primary">
              Shop lights
            </Link>
            <Link href="/contact" className="btn btn-outline">
              Get a quote
            </Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container features">
          <div className="feature">
            <h3>Built tough</h3>
            <p className="muted">Fully potted lights that shrug off mud, water and road grime.</p>
          </div>
          <div className="feature">
            <h3>No-drill install</h3>
            <p className="muted">Our magnetic mounts stick to steel — no holes in your frame.</p>
          </div>
          <div className="feature">
            <h3>Wired right</h3>
            <p className="muted">
              Clean, plug-and-play wiring and controllers so your install looks factory.
            </p>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <h2>Featured products</h2>
          <div className="product-grid">
            {featured.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
          <p className="center" style={{ marginTop: 32 }}>
            <Link href="/products" className="btn btn-outline">
              See all products
            </Link>
          </p>
        </div>
      </section>
    </>
  );
}
