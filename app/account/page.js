'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { getSupabase } from '@/lib/supabase';
import { formatPrice } from '@/lib/products';
import { carrierName, trackingLink } from '@/lib/tracking';

const STATUS = {
  pending: { label: 'Processing', cls: 'status-pending' },
  paid: { label: 'Order received — preparing to ship', cls: 'status-paid' },
  shipped: { label: 'Shipped', cls: 'status-shipped' },
  cancelled: { label: 'Cancelled', cls: 'status-cancelled' },
};

const PROFILE_FIELDS = ['full_name', 'phone', 'address_line1', 'address_line2', 'city', 'state', 'postal_code'];

export default function AccountPage() {
  const { user, ready, signOut } = useAuth();
  const [orders, setOrders] = useState(null);
  const [deals, setDeals] = useState([]);
  const [profile, setProfile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState('');

  // Not signed in → send to sign in, then back here
  useEffect(() => {
    if (ready && !user) window.location.replace('/login?next=/account');
  }, [ready, user]);

  useEffect(() => {
    if (!user) return;
    const supabase = getSupabase();
    // Only this customer's orders: placed while signed in, or as a guest with the same email
    // (asked for explicitly, so an admin viewing their own account doesn't see every order)
    Promise.all([
      supabase.from('orders').select('*').eq('user_id', user.id),
      supabase.from('orders').select('*').eq('email', (user.email || '').toLowerCase()),
    ]).then(([mine, byEmail]) => {
      const all = new Map();
      [...(mine.data || []), ...(byEmail.data || [])].forEach((o) => all.set(o.id, o));
      setOrders(
        [...all.values()]
          .filter((o) => o.status !== 'pending')
          .sort((x, y) => new Date(y.created_at) - new Date(x.created_at))
      );
    });
    supabase
      .from('deals')
      .select('*')
      .eq('active', true)
      .order('sort_order')
      .then(({ data }) => setDeals(data || []));
    supabase
      .from('profiles')
      .select(PROFILE_FIELDS.join(', '))
      .eq('id', user.id)
      .maybeSingle()
      .then(({ data }) => {
        const blank = Object.fromEntries(PROFILE_FIELDS.map((f) => [f, '']));
        setProfile({ ...blank, ...(data || {}) });
      });
  }, [user]);

  async function saveProfile(e) {
    e.preventDefault();
    setSaving(true);
    setSaved('');
    const changes = Object.fromEntries(PROFILE_FIELDS.map((f) => [f, (profile[f] || '').trim()]));
    const { error } = await getSupabase().from('profiles').update(changes).eq('id', user.id);
    setSaving(false);
    setSaved(error ? 'Could not save: ' + error.message : 'Saved.');
  }

  const field = (name) => ({
    value: profile?.[name] || '',
    onChange: (e) => setProfile((p) => ({ ...p, [name]: e.target.value })),
  });

  if (!ready || !user) {
    return (
      <section className="section">
        <div className="container"><p className="muted">Loading…</p></div>
      </section>
    );
  }

  return (
    <>
      <section className="page-header">
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'end', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <h1>My account</h1>
            <p>{profile?.full_name ? `${profile.full_name} · ` : ''}{user.email}</p>
          </div>
          <button className="btn btn-outline" style={{ color: '#fff' }} onClick={() => signOut().then(() => window.location.assign('/'))}>
            Sign out
          </button>
        </div>
      </section>

      <section className="section">
        <div className="container account-grid">
          {/* ---------- Orders ---------- */}
          <div className="card">
            <h2>My orders</h2>
            {orders === null ? (
              <p className="muted">Loading…</p>
            ) : orders.length === 0 ? (
              <p className="muted">
                No orders yet. <Link href="/products" style={{ color: 'var(--accent-dark)' }}>Start shopping →</Link>
              </p>
            ) : (
              <div style={{ display: 'grid', gap: 14 }}>
                {orders.map((o) => {
                  const st = STATUS[o.status] || STATUS.pending;
                  const link = trackingLink(o.tracking_carrier, o.tracking_number);
                  return (
                    <div key={o.id} className="order-card">
                      <div className="order-top">
                        <div>
                          <strong>Order #{o.id.slice(0, 8).toUpperCase()}</strong>{' '}
                          <span className="muted small">{new Date(o.created_at).toLocaleDateString()}</span>
                        </div>
                        <span className={`status-pill ${st.cls}`}>{st.label}</span>
                      </div>
                      <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>
                        {(o.items || []).map((i, n) => (
                          <li key={n}>
                            {i.qty} × {i.name}
                          </li>
                        ))}
                      </ul>
                      {o.tracking_number && (
                        <div className="small">
                          <strong>Tracking:</strong> {carrierName(o.tracking_carrier)} {o.tracking_number}{' '}
                          {link && (
                            <a href={link} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent-dark)', fontWeight: 700 }}>
                              Track package →
                            </a>
                          )}
                        </div>
                      )}
                      <div className="price">{formatPrice(o.total_cents)}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div style={{ display: 'grid', gap: 28 }}>
            {/* ---------- Deals ---------- */}
            <div className="card">
              <h2>Special deals</h2>
              {deals.length === 0 ? (
                <p className="muted small" style={{ margin: 0 }}>No deals right now — check back soon.</p>
              ) : (
                <div style={{ display: 'grid', gap: 12 }}>
                  {deals.map((d) => (
                    <div key={d.id} className="deal">
                      <strong>{d.title}</strong>
                      {d.body && <span className="small pre">{d.body}</span>}
                      {d.code && <span className="deal-code">{d.code}</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* ---------- Personal info ---------- */}
            <div className="card">
              <h2>My info</h2>
              <p className="muted small">Used to fill in checkout for you next time.</p>
              {!profile ? (
                <p className="muted">Loading…</p>
              ) : (
                <form className="form" onSubmit={saveProfile} style={{ maxWidth: 'none' }}>
                  <label>
                    Full name
                    <input autoComplete="name" {...field('full_name')} />
                  </label>
                  <label>
                    Phone
                    <input type="tel" autoComplete="tel" {...field('phone')} />
                  </label>
                  <label>
                    Address
                    <input autoComplete="address-line1" {...field('address_line1')} />
                  </label>
                  <label>
                    Apt, suite, etc. (optional)
                    <input autoComplete="address-line2" {...field('address_line2')} />
                  </label>
                  <div className="form-row">
                    <label>
                      City
                      <input autoComplete="address-level2" {...field('city')} />
                    </label>
                    <label>
                      State
                      <input autoComplete="address-level1" {...field('state')} />
                    </label>
                  </div>
                  <label>
                    ZIP
                    <input autoComplete="postal-code" {...field('postal_code')} />
                  </label>
                  {saved && <div className={saved === 'Saved.' ? 'alert alert-success' : 'alert alert-error'}>{saved}</div>}
                  <button className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save my info'}</button>
                  <p className="muted small" style={{ margin: 0 }}>
                    To change your password, sign out and use &ldquo;Forgot your password?&rdquo; on the{' '}
                    <Link href="/login" style={{ color: 'var(--accent-dark)' }}>sign-in page</Link>.
                  </p>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
