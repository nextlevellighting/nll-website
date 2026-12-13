'use client';

import { useEffect, useState } from 'react';
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';
import { formatPrice, priceLabel } from '@/lib/products';

const EMPTY_PRODUCT = {
  name: '',
  slug: '',
  category: '',
  short_description: '',
  description: '',
  specs: '',
  price: '',
  image_url: '',
  status: 'active',
  sort_order: 0,
};

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export default function AdminPage() {
  const [session, setSession] = useState(null);
  const [isAdmin, setIsAdmin] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setChecking(false);
      return;
    }
    const supabase = getSupabase();
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setChecking(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) {
      setIsAdmin(null);
      return;
    }
    getSupabase()
      .from('admins')
      .select('user_id')
      .eq('user_id', session.user.id)
      .maybeSingle()
      .then(({ data }) => setIsAdmin(Boolean(data)));
  }, [session]);

  let content;
  if (!isSupabaseConfigured) {
    content = <p>Supabase is not connected yet. Add the Supabase keys in Vercel first.</p>;
  } else if (checking) {
    content = <p>Loading…</p>;
  } else if (!session) {
    content = <Login />;
  } else if (isAdmin === null) {
    content = <p>Checking access…</p>;
  } else if (!isAdmin) {
    content = (
      <div>
        <p>This account ({session.user.email}) is not an admin.</p>
        <button className="btn btn-outline" onClick={() => getSupabase().auth.signOut()}>
          Sign out
        </button>
      </div>
    );
  } else {
    content = <Dashboard email={session.user.email} />;
  }

  return (
    <section className="section">
      <div className="container">
        <h1>Admin</h1>
        {content}
      </div>
    </section>
  );
}

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const { error } = await getSupabase().auth.signInWithPassword({ email, password });
    if (error) setError(error.message);
    setBusy(false);
  }

  return (
    <form className="form" onSubmit={submit} style={{ maxWidth: 400 }}>
      <label>
        Email
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <label>
        Password
        <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      </label>
      {error && <div className="alert alert-error">{error}</div>}
      <div>
        <button className="btn btn-primary" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </div>
    </form>
  );
}

function Dashboard({ email }) {
  const [tab, setTab] = useState('products');
  return (
    <>
      <div className="admin-tabs">
        {['products', 'orders', 'quotes'].map((t) => (
          <button key={t} className={tab === t ? 'btn btn-small active' : 'btn btn-small'} onClick={() => setTab(t)}>
            {t[0].toUpperCase() + t.slice(1)}
          </button>
        ))}
        <span style={{ flex: 1 }} />
        <span className="muted small" style={{ alignSelf: 'center' }}>{email}</span>
        <button className="btn btn-small btn-outline" onClick={() => getSupabase().auth.signOut()}>
          Sign out
        </button>
      </div>
      {tab === 'products' && <ProductsAdmin />}
      {tab === 'orders' && <OrdersAdmin />}
      {tab === 'quotes' && <QuotesAdmin />}
    </>
  );
}

/* ================= PRODUCTS ================= */

function ProductsAdmin() {
  const [products, setProducts] = useState([]);
  const [editing, setEditing] = useState(null);

  async function load() {
    const supabase = getSupabase();
    let res = await supabase.from('products').select('*, product_variants(*)').order('sort_order');
    if (res.error) res = await supabase.from('products').select('*').order('sort_order');
    setProducts(res.data || []);
  }
  useEffect(() => {
    load();
  }, []);

  if (editing) {
    return (
      <ProductForm
        initial={editing}
        onDone={() => {
          setEditing(null);
          load();
        }}
      />
    );
  }

  return (
    <>
      <p>
        <button className="btn btn-primary" onClick={() => setEditing({ ...EMPTY_PRODUCT, sort_order: products.length + 1 })}>
          + Add product
        </button>
      </p>
      <div className="admin-list">
        {products.map((p) => (
          <div key={p.id} className={p.status === 'hidden' ? 'admin-item faded' : 'admin-item'}>
            <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
              {p.image_url ? <img className="cart-thumb" src={p.image_url} alt="" /> : <div className="cart-thumb" />}
              <div>
                <strong>{p.name}</strong>
                <div className="muted small">
                  {p.status === 'coming_soon' ? 'Coming soon' : priceLabel(p)} · {p.status}
                  {(p.product_variants || []).length > 0 ? ` · ${p.product_variants.length} options` : ''}
                </div>
              </div>
            </div>
            <div className="row-actions">
              <button
                className="btn btn-small btn-outline"
                onClick={() =>
                  setEditing({
                    ...p,
                    price: (p.price_cents / 100).toFixed(2),
                    variants: (p.product_variants || [])
                      .slice()
                      .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
                      .map((v) => ({ ...v, price: v.price_cents > 0 ? (v.price_cents / 100).toFixed(2) : '' })),
                  })
                }
              >
                Edit
              </button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

function ProductForm({ initial, onDone }) {
  const [p, setP] = useState(initial);
  const [variants, setVariants] = useState(initial.variants || []);
  const [removedVariantIds, setRemovedVariantIds] = useState([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const isNew = !initial.id;

  function update(field) {
    return (e) => {
      const value = e.target.value;
      setP((prev) => {
        const next = { ...prev, [field]: value };
        if (field === 'name' && isNew) next.slug = slugify(value);
        return next;
      });
    };
  }

  // Uploads a photo and passes its web address to onUrl
  async function upload(file, onUrl) {
    if (!file) return;
    setBusy(true);
    setMsg('Uploading photo…');
    const ext = file.name.split('.').pop();
    const path = `${Date.now()}-${slugify(p.name || 'product')}.${ext}`;
    const supabase = getSupabase();
    const { error } = await supabase.storage.from('product-images').upload(path, file);
    if (error) {
      setMsg('Upload failed: ' + error.message);
    } else {
      const { data } = supabase.storage.from('product-images').getPublicUrl(path);
      onUrl(data.publicUrl);
      setMsg('Photo uploaded. Click Save to keep it.');
    }
    setBusy(false);
  }

  function uploadPhoto(e) {
    upload(e.target.files?.[0], (url) => setP((prev) => ({ ...prev, image_url: url })));
  }

  function updateVariant(index, field, value) {
    setVariants((prev) => prev.map((v, i) => (i === index ? { ...v, [field]: value } : v)));
  }

  function addVariant() {
    setVariants((prev) => [...prev, { name: '', price: '', image_url: '', active: true }]);
  }

  function moveVariant(index, dir) {
    setVariants((prev) => {
      const next = prev.slice();
      const [item] = next.splice(index, 1);
      next.splice(index + dir, 0, item);
      return next;
    });
  }

  function removeVariant(index) {
    const v = variants[index];
    if (v.id) setRemovedVariantIds((prev) => [...prev, v.id]);
    setVariants((prev) => prev.filter((_, i) => i !== index));
  }

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setMsg('');
    const row = {
      name: p.name,
      slug: p.slug || slugify(p.name),
      category: p.category,
      short_description: p.short_description,
      description: p.description,
      specs: p.specs,
      price_cents: Math.round(parseFloat(p.price || '0') * 100) || 0,
      image_url: p.image_url,
      status: p.status,
      sort_order: parseInt(p.sort_order, 10) || 0,
    };
    const supabase = getSupabase();
    let productId = p.id;
    if (isNew) {
      const { data, error } = await supabase.from('products').insert(row).select('id').single();
      if (error) {
        setBusy(false);
        setMsg('Save failed: ' + error.message);
        return;
      }
      productId = data.id;
    } else {
      const { error } = await supabase.from('products').update(row).eq('id', p.id);
      if (error) {
        setBusy(false);
        setMsg('Save failed: ' + error.message);
        return;
      }
    }

    // Save options
    if (removedVariantIds.length > 0) {
      const { error } = await supabase.from('product_variants').delete().in('id', removedVariantIds);
      if (error) {
        setBusy(false);
        setMsg('Removing options failed: ' + error.message);
        return;
      }
    }
    for (let i = 0; i < variants.length; i++) {
      const v = variants[i];
      if (!v.name.trim()) continue;
      const vrow = {
        product_id: productId,
        name: v.name.trim(),
        price_cents: Math.round(parseFloat(v.price || '0') * 100) || 0,
        image_url: v.image_url || '',
        active: v.active !== false,
        sort_order: i + 1,
      };
      const { error } = v.id
        ? await supabase.from('product_variants').update(vrow).eq('id', v.id)
        : await supabase.from('product_variants').insert(vrow);
      if (error) {
        setBusy(false);
        setMsg('Saving option "' + v.name + '" failed: ' + error.message);
        return;
      }
    }
    setBusy(false);
    onDone();
  }

  async function remove() {
    if (!window.confirm(`Delete "${p.name}" for good? (Tip: set it to Hidden instead to keep it.)`)) return;
    setBusy(true);
    const { error } = await getSupabase().from('products').delete().eq('id', p.id);
    setBusy(false);
    if (error) {
      setMsg('Delete failed: ' + error.message);
      return;
    }
    onDone();
  }

  return (
    <div className="admin-panel">
      <h2>{isNew ? 'New product' : `Edit: ${initial.name}`}</h2>
      <form className="form" onSubmit={save} style={{ maxWidth: 760 }}>
        <div className="form-row">
          <label>
            Name *
            <input required value={p.name} onChange={update('name')} />
          </label>
          <label>
            Web address (slug)
            <input value={p.slug} onChange={update('slug')} placeholder="rock-light-kit" />
          </label>
        </div>
        <div className="form-row">
          <label>
            {variants.length > 0 ? 'Main price ($)' : 'Price ($)'}
            <input type="number" step="0.01" min="0" value={p.price} onChange={update('price')} />
            {variants.length > 0 && (
              <span className="muted small" style={{ fontWeight: 500 }}>
                Used for any option with no price of its own
              </span>
            )}
          </label>
          <label>
            Category
            <input value={p.category} onChange={update('category')} placeholder="Rock Lights" />
          </label>
        </div>
        <div className="form-row">
          <label>
            Status
            <select value={p.status} onChange={update('status')}>
              <option value="active">For sale</option>
              <option value="coming_soon">Coming soon</option>
              <option value="hidden">Hidden</option>
            </select>
          </label>
          <label>
            Order on page (1 = first)
            <input type="number" value={p.sort_order} onChange={update('sort_order')} />
          </label>
        </div>
        <label>
          Short description (shows on product cards)
          <input value={p.short_description} onChange={update('short_description')} />
        </label>
        <label>
          Full description
          <textarea value={p.description} onChange={update('description')} />
        </label>
        <label>
          Specs (one per line)
          <textarea value={p.specs} onChange={update('specs')} />
        </label>
        <label>
          Photo
          {p.image_url && <img src={p.image_url} alt="" style={{ maxWidth: 240, borderRadius: 8 }} />}
          <input type="file" accept="image/*" onChange={uploadPhoto} />
        </label>
        <div className="variants">
          <div className="options-label">Options (versions)</div>
          <p className="muted small" style={{ margin: 0 }}>
            Add options if this product comes in different versions, like 4-pod / 8-pod or white / RGB.
            Customers pick one before adding to cart. Leave an option&apos;s price blank to use the main
            price. Leave this list empty if there&apos;s only one version.
          </p>
          {variants.map((v, i) => (
            <div key={v.id || `new-${i}`} className="variant-row">
              <input
                placeholder="Option name, e.g. 8-pod kit"
                value={v.name}
                onChange={(e) => updateVariant(i, 'name', e.target.value)}
              />
              <input
                type="number"
                step="0.01"
                min="0"
                placeholder={p.price ? `${p.price} (main)` : 'Price (optional)'}
                value={v.price}
                onChange={(e) => updateVariant(i, 'price', e.target.value)}
              />
              <label className="variant-check">
                <input
                  type="checkbox"
                  checked={v.active !== false}
                  onChange={(e) => updateVariant(i, 'active', e.target.checked)}
                />
                For sale
              </label>
              <label className="variant-photo">
                {v.image_url ? <img src={v.image_url} alt="" className="cart-thumb" /> : 'Photo'}
                <input
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={(e) => upload(e.target.files?.[0], (url) => updateVariant(i, 'image_url', url))}
                />
              </label>
              <div className="row-actions">
                <button type="button" className="btn btn-small btn-outline" disabled={i === 0} onClick={() => moveVariant(i, -1)}>↑</button>
                <button type="button" className="btn btn-small btn-outline" disabled={i === variants.length - 1} onClick={() => moveVariant(i, 1)}>↓</button>
                <button type="button" className="btn btn-small btn-danger" onClick={() => removeVariant(i)}>Remove</button>
              </div>
            </div>
          ))}
          <div>
            <button type="button" className="btn btn-small btn-outline" onClick={addVariant}>
              + Add option
            </button>
          </div>
        </div>
        {msg && <div className="alert alert-success">{msg}</div>}
        <div className="row-actions">
          <button className="btn btn-primary" disabled={busy}>
            {busy ? 'Working…' : 'Save'}
          </button>
          <button type="button" className="btn btn-outline" onClick={onDone}>
            Cancel
          </button>
          {!isNew && (
            <button type="button" className="btn btn-danger" onClick={remove} disabled={busy}>
              Delete
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

/* ================= ORDERS ================= */

function OrdersAdmin() {
  const [orders, setOrders] = useState([]);
  const [showPending, setShowPending] = useState(false);

  async function load() {
    const { data } = await getSupabase()
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(200);
    setOrders(data || []);
  }
  useEffect(() => {
    load();
  }, []);

  async function setStatus(id, status) {
    await getSupabase().from('orders').update({ status }).eq('id', id);
    load();
  }

  const shown = orders.filter((o) => showPending || (o.status !== 'pending' && o.status !== 'cancelled'));

  return (
    <>
      <label className="small" style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 16 }}>
        <input type="checkbox" style={{ width: 'auto' }} checked={showPending} onChange={(e) => setShowPending(e.target.checked)} />
        Show unfinished checkouts
      </label>
      {shown.length === 0 && <p className="muted">No orders yet.</p>}
      <div className="admin-list">
        {shown.map((o) => {
          const a = o.shipping?.address;
          return (
            <div key={o.id} className="admin-item" style={{ alignItems: 'start' }}>
              <div>
                <strong>{o.customer_name || o.email || 'Unknown customer'}</strong>{' '}
                <span className="muted small">{new Date(o.created_at).toLocaleString()}</span>
                <div className="small">{o.email}{o.shipping?.phone ? ` · ${o.shipping.phone}` : ''}</div>
                <ul className="small" style={{ margin: '8px 0', paddingLeft: 18 }}>
                  {(o.items || []).map((i, n) => (
                    <li key={n}>
                      {i.qty} × {i.name}
                    </li>
                  ))}
                </ul>
                {a && (
                  <div className="small muted">
                    Ship to: {a.line1}
                    {a.line2 ? `, ${a.line2}` : ''}, {a.city}, {a.state} {a.postal_code}
                  </div>
                )}
                <div className="price" style={{ marginTop: 6 }}>{formatPrice(o.total_cents)}</div>
              </div>
              <select value={o.status} onChange={(e) => setStatus(o.id, e.target.value)} style={{ width: 'auto' }}>
                <option value="pending">Pending</option>
                <option value="paid">Paid — needs shipping</option>
                <option value="shipped">Shipped</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          );
        })}
      </div>
    </>
  );
}

/* ================= QUOTES ================= */

function QuotesAdmin() {
  const [quotes, setQuotes] = useState([]);

  async function load() {
    const { data } = await getSupabase()
      .from('quotes')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(200);
    setQuotes(data || []);
  }
  useEffect(() => {
    load();
  }, []);

  async function toggle(q) {
    await getSupabase().from('quotes').update({ handled: !q.handled }).eq('id', q.id);
    load();
  }

  return (
    <div className="admin-list">
      {quotes.length === 0 && <p className="muted">No quote requests yet.</p>}
      {quotes.map((q) => (
        <div key={q.id} className={q.handled ? 'admin-item faded' : 'admin-item'} style={{ alignItems: 'start' }}>
          <div style={{ flex: 1 }}>
            <strong>{q.name}</strong> <span className="muted small">{new Date(q.created_at).toLocaleString()}</span>
            <div className="small">
              <a href={`mailto:${q.email}`} style={{ color: 'var(--accent-dark)' }}>{q.email}</a>
              {q.phone ? ` · ${q.phone}` : ''}
              {q.vehicle ? ` · ${q.vehicle}` : ''}
            </div>
            <p className="pre" style={{ marginTop: 8, marginBottom: 0 }}>{q.message}</p>
          </div>
          <button className="btn btn-small btn-outline" onClick={() => toggle(q)}>
            {q.handled ? 'Mark not done' : 'Mark done'}
          </button>
        </div>
      ))}
    </div>
  );
}
