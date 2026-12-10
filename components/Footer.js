import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div>
          <strong>Next Level Lighting</strong>
          <p className="muted">Rock lights, mounts and controllers for trucks and off-road rigs.</p>
        </div>
        <nav className="footer-links">
          <Link href="/products">Shop</Link>
          <Link href="/about">About</Link>
          <Link href="/contact">Contact</Link>
        </nav>
      </div>
      <div className="container muted small">
        © {new Date().getFullYear()} Next Level Lighting &amp; Wiring LLC. All rights reserved.
      </div>
    </footer>
  );
}
