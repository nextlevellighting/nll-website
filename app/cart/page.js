'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useCart } from '@/components/CartProvider';
import { formatPrice } from '@/lib/products';

export default function CartPage() {
  const { items, setQty, subtotal, loaded } = useCart();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function checkout() {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: items.map((i) => ({
            product_id: i.product_id || i.id,
            variant_id: i.variant_id || null,
            accessory_ids: i.accessory_ids || [],
            qty: i.qty,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error || 'Checkout failed');
      window.location.href = data.url;
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  }

  return (
    <>
      <section className="page-header">
        <div className="container">
          <h1>Your cart</h1>
        </div>
      </section>
      <section className="section">
        <div className="container">
          {!loaded ? null : items.length === 0 ? (
            <p>
              Your cart is empty. <Link href="/products" style={{ color: 'var(--accent-dark)' }}>Go shopping →</Link>
            </p>
          ) : (
            <>
              <div style={{ overflowX: 'auto' }}>
                <table className="cart-table">
                  <thead>
                    <tr>
                      <th></th>
                      <th>Product</th>
                      <th>Price</th>
                      <th>Qty</th>
                      <th>Total</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((i) => (
                      <tr key={i.id}>
                        <td>
                          {i.image_url ? (
                            <img className="cart-thumb" src={i.image_url} alt="" />
                          ) : (
                            <div className="cart-thumb" />
                          )}
                        </td>
                        <td>
                          <Link href={`/products/${i.slug}`}>{i.name}</Link>
                        </td>
                        <td>{formatPrice(i.price_cents)}</td>
                        <td>
                          <input
                            type="number"
                            min="0"
                            value={i.qty}
                            onChange={(e) => setQty(i.id, parseInt(e.target.value || '0', 10))}
                          />
                        </td>
                        <td>{formatPrice(i.price_cents * i.qty)}</td>
                        <td>
                          <button className="btn btn-small btn-outline" onClick={() => setQty(i.id, 0)}>
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="cart-summary">
                <div>
                  <div className="muted small">Subtotal (shipping and tax at checkout)</div>
                  <div className="price">{formatPrice(subtotal)}</div>
                </div>
                <button className="btn btn-primary" onClick={checkout} disabled={loading}>
                  {loading ? 'Loading checkout…' : 'Checkout'}
                </button>
              </div>
              {error && (
                <div className="alert alert-error" style={{ marginTop: 16 }}>
                  {error}
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </>
  );
}
