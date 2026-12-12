'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useCart } from './CartProvider';
import { activeVariants, formatPrice, variantPrice } from '@/lib/products';

export default function ProductView({ product }) {
  const { addItem } = useCart();
  const variants = activeVariants(product);
  const [selectedId, setSelectedId] = useState(variants[0]?.id || null);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  const variant = variants.find((v) => v.id === selectedId) || null;
  const comingSoon = product.status === 'coming_soon';
  const price = variantPrice(product, variant);
  const image = (variant && variant.image_url) || product.image_url;
  const specs = (product.specs || '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <div className="product-detail">
      <div className="detail-image">
        {image ? <img src={image} alt={product.name} /> : <div className="image-placeholder">Photo coming</div>}
      </div>
      <div>
        <span className="category">{product.category}</span>
        <h1>{product.name}</h1>
        <div className="detail-price">{comingSoon ? 'Coming soon' : formatPrice(price)}</div>
        <p className="pre">{product.description}</p>
        {specs.length > 0 && (
          <ul className="specs">
            {specs.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        )}

        {variants.length > 0 && (
          <div className="options">
            <div className="options-label">
              Option: <span className="options-picked">{variant ? variant.name : ''}</span>
            </div>
            <div className="option-list">
              {variants.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  className={v.id === selectedId ? 'option active' : 'option'}
                  onClick={() => {
                    setSelectedId(v.id);
                    setAdded(false);
                  }}
                >
                  <span className="option-name">{v.name}</span>
                  {!comingSoon && <span className="option-price">{formatPrice(variantPrice(product, v))}</span>}
                </button>
              ))}
            </div>
          </div>
        )}

        {comingSoon ? (
          <Link href="/contact" className="btn btn-primary">
            Coming soon — ask about it
          </Link>
        ) : (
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
                addItem(product, qty, variant);
                setAdded(true);
              }}
            >
              Add to cart — {formatPrice(price * qty)}
            </button>
            {added && (
              <Link href="/cart" className="btn btn-outline">
                View cart →
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
