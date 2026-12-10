'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useCart } from './CartProvider';

const LINKS = [
  { href: '/products', label: 'Shop' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Get a Quote' },
];

export default function Header() {
  const { count } = useCart();
  const [open, setOpen] = useState(false);

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link href="/" className="logo" onClick={() => setOpen(false)}>
          <img src="/logo.png" alt="Next Level Lighting" />
        </Link>

        <button className="menu-toggle" onClick={() => setOpen(!open)} aria-label="Menu">
          ☰
        </button>

        <nav className={open ? 'nav open' : 'nav'}>
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)}>
              {l.label}
            </Link>
          ))}
          <Link href="/cart" className="cart-link" onClick={() => setOpen(false)}>
            Cart{count > 0 ? <span className="cart-count">{count}</span> : null}
          </Link>
        </nav>
      </div>
    </header>
  );
}
