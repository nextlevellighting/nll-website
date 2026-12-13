'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useCart } from './CartProvider';
import OptionDropdown from './OptionDropdown';
import {
  activeAccessories,
  activeVariants,
  formatPrice,
  priceLabel,
  productImages,
  variantPrice,
} from '@/lib/products';

export default function ProductView({ product }) {
  const { addItem } = useCart();
  const variants = activeVariants(product);
  const allAccessories = activeAccessories(product);
  const photos = productImages(product);

  // Products with options start with nothing picked ("Select Panel Type")
  const [selectedId, setSelectedId] = useState(null);
  const [chosenAcc, setChosenAcc] = useState([]); // accessory ids
  const [photoIndex, setPhotoIndex] = useState(0);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  const variant = variants.find((v) => v.id === selectedId) || null;
  const hasOptions = variants.length > 0;
  const needsPick = hasOptions && !variant;
  // Accessories offered with every option, plus the ones tied to a given option
  const accessoriesFor = (v) => allAccessories.filter((a) => !a.variant_id || (v && a.variant_id === v.id));
  const accessories = hasOptions ? accessoriesFor(variant) : allAccessories;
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
        <div className="detail-price">
          {comingSoon ? 'Coming soon' : needsPick ? priceLabel(product) : formatPrice(unitPrice)}
        </div>
        {!comingSoon && !hasOptions && pickedAcc.length > 0 && (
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

        {hasOptions && !comingSoon && (
          <div className="options">
            <div className="options-label">{product.option_label || 'Option'}</div>
            <OptionDropdown
              product={product}
              variants={variants}
              accessoriesFor={accessoriesFor}
              placeholder={product.option_label ? `Select ${product.option_label}` : 'Select an option'}
              value={{ variantId: selectedId, accessoryId: chosenAcc[0] || null }}
              onChange={({ variantId, accessoryId }) => {
                setSelectedId(variantId);
                setChosenAcc(accessoryId ? [accessoryId] : []);
                setPhotoIndex(0);
                setAdded(false);
              }}
            />
          </div>
        )}

        {/* Products without options can still offer add-ons as checkboxes */}
        {!hasOptions && !comingSoon && accessories.length > 0 && (
          <div className="accessories">
            <div className="options-label">
              Add-ons{' '}
              {pickedAcc.length > 0 && <span className="options-picked">({pickedAcc.length} added)</span>}
            </div>
            <div className="acc-list">
              {accessories.map((a) => (
                <label key={a.id} className="acc-row">
                  <input type="checkbox" checked={chosenAcc.includes(a.id)} onChange={() => toggleAcc(a.id)} />
                  <span className="acc-name">{a.name}</span>
                  <span className="acc-price">+{formatPrice(a.price_cents)}</span>
                </label>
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
              disabled={needsPick}
              onClick={() => {
                addItem(product, qty, variant, pickedAcc);
                setAdded(true);
              }}
            >
              {needsPick
                ? product.option_label
                  ? `Select ${product.option_label.toLowerCase()}`
                  : 'Select an option'
                : `Add to cart — ${formatPrice(unitPrice * qty)}`}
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
