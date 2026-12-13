'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useAuth } from './AuthProvider';
import { useCart } from './CartProvider';

const LINKS = [
  { href: '/products', label: 'Shop' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Get a Quote' },
];

export default function Header() {
  const { count } = useCart();
  const { user, isAdmin, ready } = useAuth();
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
          {ready && isAdmin && (
            <Link href="/admin" onClick={() => setOpen(false)}>
              Admin
            </Link>
          )}
          {ready && (
            <Link href={user ? '/account' : '/login'} className="account-link" onClick={() => setOpen(false)}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21c0-4 4-6 8-6s8 2 8 6" />
              </svg>
              {user ? 'My account' : 'Sign in'}
            </Link>
          )}
          <Link href="/cart" className="cart-link" onClick={() => setOpen(false)}>
            Cart{count > 0 ? <span className="cart-count">{count}</span> : null}
          </Link>
        </nav>
      </div>
    </header>
  );
}
