'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useCart } from './CartProvider';
import {
  activeAccessories,
  activeVariants,
  formatPrice,
  productImages,
  variantPrice,
} from '@/lib/products';

export default function ProductView({ product }) {
  const { addItem } = useCart();
  const variants = activeVariants(product);
  const allAccessories = activeAccessories(product);
  const photos = productImages(product);

  const [selectedId, setSelectedId] = useState(variants[0]?.id || null);
  const [chosenAcc, setChosenAcc] = useState([]); // accessory ids
  const [accOpen, setAccOpen] = useState(false);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  const variant = variants.find((v) => v.id === selectedId) || null;
  // Accessories offered with every option, plus the ones tied to the chosen option
  const accessories = allAccessories.filter((a) => !a.variant_id || (variant && a.variant_id === variant.id));
  const comingSoon = product.status === 'coming_soon';
  const basePrice = variantPrice(product, variant);
  const pickedAcc = accessories.filter((a) => chosenAcc.includes(a.id));
  const accTotal = pickedAcc.reduce((sum, a) => sum + a.price_cents, 0);
  const unitPrice = basePrice + accTotal;

  // The chosen option's photo shows first; otherwise the product's gallery
  const gallery = variant && variant.image_url ? [variant.image_url, ...photos] : photos;
  const mainPhoto = gallery[Math.min(photoIndex, gallery.length - 1)] || '';

  const specs = (product.specs || '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

  function toggleAcc(id) {
    setAdded(false);
    setChosenAcc((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  return (
    <div className="product-detail">
      <div>
        <div className="detail-image">
          {mainPhoto ? <img src={mainPhoto} alt={product.name} /> : <div className="image-placeholder">Photo coming</div>}
        </div>
        {gallery.length > 1 && (
          <div className="thumbs">
            {gallery.map((src, i) => (
              <button
                key={src + i}
                type="button"
                className={i === photoIndex ? 'thumb active' : 'thumb'}
                onClick={() => setPhotoIndex(i)}
                aria-label={`Photo ${i + 1}`}
              >
                <img src={src} alt="" />
              </button>
            ))}
          </div>
        )}
      </div>
      <div>
        <span className="category">{product.category}</span>
        <h1>{product.name}</h1>
        <div className="detail-price">{comingSoon ? 'Coming soon' : formatPrice(unitPrice)}</div>
        {!comingSoon && pickedAcc.length > 0 && (
          <div className="price-breakdown">
            {variant ? variant.name : product.name} {formatPrice(basePrice)} + {pickedAcc.length}{' '}
            {pickedAcc.length === 1 ? 'accessory' : 'accessories'} {formatPrice(accTotal)}
          </div>
        )}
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
                    setPhotoIndex(0);
                    setAdded(false);
                    // Keep only accessories that also go with the new option
                    setChosenAcc((prev) =>
                      prev.filter((id) => {
                        const a = allAccessories.find((x) => x.id === id);
                        return a && (!a.variant_id || a.variant_id === v.id);
                      })
                    );
                  }}
                >
                  <span className="option-name">{v.name}</span>
                  {!comingSoon && <span className="option-price">{formatPrice(variantPrice(product, v))}</span>}
                </button>
              ))}
            </div>
          </div>
        )}

        {!comingSoon && accessories.length > 0 && (
          <div className="accessories">
            <button
              type="button"
              className={accOpen ? 'acc-toggle open' : 'acc-toggle'}
              onClick={() => setAccOpen(!accOpen)}
              aria-expanded={accOpen}
            >
              {accOpen
                ? '− Hide accessories'
                : pickedAcc.length > 0
                  ? `+ Add Accessories (${pickedAcc.length} added)`
                  : '+ Add Accessories'}
            </button>
            {accOpen && (
              <div className="acc-list">
                {accessories.map((a) => (
                  <label key={a.id} className="acc-row">
                    <input type="checkbox" checked={chosenAcc.includes(a.id)} onChange={() => toggleAcc(a.id)} />
                    <span className="acc-name">{a.name}</span>
                    <span className="acc-price">+{formatPrice(a.price_cents)}</span>
                  </label>
                ))}
              </div>
            )}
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
                addItem(product, qty, variant, pickedAcc);
                setAdded(true);
              }}
            >
              Add to cart — {formatPrice(unitPrice * qty)}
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
