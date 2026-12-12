import Link from 'next/link';
import { notFound } from 'next/navigation';
import ProductView from '@/components/ProductView';
import { getProductBySlug } from '@/lib/products';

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

  return (
    <section className="section">
      <div className="container">
        <p className="small muted" style={{ marginBottom: 24 }}>
          <Link href="/products">← Back to shop</Link>
        </p>
        <ProductView product={product} />
      </div>
    </section>
  );
}
