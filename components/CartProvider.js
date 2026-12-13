'use client';

import { createContext, useContext, useEffect, useState } from 'react';

const CartContext = createContext(null);
const STORAGE_KEY = 'nll-cart';

export function CartProvider({ children }) {
  const [items, setItems] = useState([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      if (Array.isArray(saved)) setItems(saved);
    } catch {}
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {}
  }, [items, loaded]);

  // variant and accessories are optional — pass what the customer picked
  function addItem(product, qty = 1, variant = null, accessories = []) {
    const accIds = accessories.map((a) => a.id).sort();
    const key = [variant ? variant.id : product.id, ...accIds].join('+');
    const base = variant && variant.price_cents > 0 ? variant.price_cents : product.price_cents;
    const accTotal = accessories.reduce((sum, a) => sum + a.price_cents, 0);
    let name = variant ? `${product.name} — ${variant.name}` : product.name;
    if (accessories.length) name += ` (+ ${accessories.map((a) => a.name).join(', ')})`;
    const photo = (variant && variant.image_url) || (product.images && product.images[0]) || product.image_url;
    setItems((prev) => {
      const existing = prev.find((i) => i.id === key);
      if (existing) {
        return prev.map((i) => (i.id === key ? { ...i, qty: i.qty + qty } : i));
      }
      return [
        ...prev,
        {
          id: key,
          product_id: product.id,
          variant_id: variant ? variant.id : null,
          accessory_ids: accIds,
          slug: product.slug,
          name,
          price_cents: base + accTotal,
          image_url: photo,
          qty,
        },
      ];
    });
  }

  function setQty(id, qty) {
    setItems((prev) =>
      qty <= 0 ? prev.filter((i) => i.id !== id) : prev.map((i) => (i.id === id ? { ...i, qty } : i))
    );
  }

  function clear() {
    setItems([]);
  }

  const count = items.reduce((sum, i) => sum + i.qty, 0);
  const subtotal = items.reduce((sum, i) => sum + i.qty * i.price_cents, 0);

  return (
    <CartContext.Provider value={{ items, addItem, setQty, clear, count, subtotal, loaded }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
