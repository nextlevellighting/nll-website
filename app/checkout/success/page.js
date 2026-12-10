'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { useCart } from '@/components/CartProvider';

export default function SuccessPage() {
  const { clear, loaded } = useCart();

  useEffect(() => {
    if (loaded) clear();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded]);

  return (
    <section className="section">
      <div className="container center" style={{ maxWidth: 640 }}>
        <h1>Thanks for your order!</h1>
        <p className="muted">
          Your payment went through. You&apos;ll get a receipt by email, and we&apos;ll let you know
          when your order ships.
        </p>
        <Link href="/products" className="btn btn-primary">
          Keep shopping
        </Link>
      </div>
    </section>
  );
}
