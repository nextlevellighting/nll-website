'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useCart } from './CartProvider';

export default function AddToCart({ product }) {
  const { addItem } = useCart();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  if (product.status === 'coming_soon') {
    return (
      <Link href="/contact" className="btn btn-primary">
        Coming soon — ask about it
      </Link>
    );
  }

  return (
    <div className="add-to-cart">
      <label className="qty">
        Qty
        <input
          type="number"
          min="1"
          max="99"
          value={qty}
          onChange={(e) => setQty(Math.max(1, parseInt(e.target.value || '1', 10)))}
        />
      </label>
      <button
        className="btn btn-primary"
        onClick={() => {
          addItem(product, qty);
          setAdded(true);
        }}
      >
        Add to cart
      </button>
      {added && (
        <Link href="/cart" className="btn btn-outline">
          View cart →
        </Link>
      )}
    </div>
  );
}
