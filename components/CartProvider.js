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

  // variant is optional — pass the chosen option for products that have them
  function addItem(product, qty = 1, variant = null) {
    const key = variant ? variant.id : product.id;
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
          slug: product.slug,
          name: variant ? `${product.name} — ${variant.name}` : product.name,
          price_cents: variant && variant.price_cents > 0 ? variant.price_cents : product.price_cents,
          image_url: (variant && variant.image_url) || product.image_url,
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
