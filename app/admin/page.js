'use client';

import { useEffect, useState } from 'react';
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';
import { formatPrice, priceLabel, productImages, queryProducts } from '@/lib/products';
import { CARRIERS, trackingLink } from '@/lib/tracking';

const EMPTY_PRODUCT = {
  option_label: '',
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
        {['products', 'orders', 'quotes', 'deals'].map((t) => (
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
      {tab === 'deals' && <DealsAdmin />}
    </>
  );
}

/* ================= PRODUCTS ================= */

const money = (cents) => (cents > 0 ? (cents / 100).toFixed(2) : '');
const toCents = (text) => Math.round(parseFloat(text || '0') * 100) || 0;
const bySort = (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0);

function ProductsAdmin() {
  const [products, setProducts] = useState([]);
  const [editing, setEditing] = useState(null);

  async function load() {
    const { data } = await queryProducts((q) => q.order('sort_order'));
    setProducts(data || []);
  }
  useEffect(() => {
    load();
  }, []);

  // Hide / Show without opening the editor. Hidden products keep everything;
  // they just disappear from the shop. "Show" puts them back as For sale.
  async function toggleHidden(p) {
    const status = p.status === 'hidden' ? 'active' : 'hidden';
    setProducts((prev) => prev.map((x) => (x.id === p.id ? { ...x, status } : x)));
    const { error } = await getSupabase().from('products').update({ status }).eq('id', p.id);
    if (error) {
      window.alert('Could not change it: ' + error.message);
      load();
    }
  }

  function startEdit(p) {
    setEditing({
      ...p,
      price: (p.price_cents / 100).toFixed(2),
      images: productImages(p),
      variants: (p.product_variants || []).slice().sort(bySort).map((v) => ({ ...v, key: v.id, price: money(v.price_cents) })),
      accessories: (p.product_accessories || [])
        .slice()
        .sort(bySort)
        .map((a) => ({ ...a, variantKey: a.variant_id || null, price: money(a.price_cents) })),
    });
  }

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
        <button
          className="btn btn-primary"
          onClick={() => setEditing({ ...EMPTY_PRODUCT, images: [], variants: [], accessories: [], sort_order: products.length + 1 })}
        >
          + Add product
        </button>
      </p>
      <div className="admin-list">
        {products.map((p) => {
          const thumb = productImages(p)[0];
          const nOpt = (p.product_variants || []).length;
          const nAcc = (p.product_accessories || []).length;
          return (
            <div key={p.id} className={p.status === 'hidden' ? 'admin-item faded' : 'admin-item'}>
              <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                {thumb ? <img className="cart-thumb" src={thumb} alt="" /> : <div className="cart-thumb" />}
                <div>
                  <strong>{p.name}</strong>
                  {p.status === 'hidden' && <span className="status-pill status-pending" style={{ marginLeft: 8 }}>Hidden</span>}
                  <div className="muted small">
                    {p.status === 'coming_soon' ? 'Coming soon' : priceLabel(p)} · {p.status}
                    {nOpt > 0 ? ` · ${nOpt} options` : ''}
                    {nAcc > 0 ? ` · ${nAcc} accessories` : ''}
                  </div>
                </div>
              </div>
              <div className="row-actions">
                <button className="btn btn-small btn-outline" onClick={() => startEdit(p)}>
                  Edit
                </button>
                <button
                  className={p.status === 'hidden' ? 'btn btn-small btn-primary' : 'btn btn-small btn-outline'}
                  onClick={() => toggleHidden(p)}
                  title={p.status === 'hidden' ? 'Put it back in the shop' : 'Take it out of the shop'}
                >
                  {p.status === 'hidden' ? 'Show' : 'Hide'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

// A box you can drag photos onto, or click to choose them
function PhotoDrop({ onFiles, multiple = true, compact = false, children }) {
  const [over, setOver] = useState(false);
  function take(list) {
    const files = Array.from(list || []).filter((f) => f.type && f.type.startsWith('image/'));
    if (files.length) onFiles(multiple ? files : files.slice(0, 1));
  }
  return (
    <label
      className={`photo-drop${compact ? ' compact' : ''}${over ? ' over' : ''}`}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        take(e.dataTransfer?.files);
      }}
    >
      {children}
      <input
        type="file"
        accept="image/*"
        multiple={multiple}
        style={{ display: 'none' }}
        onChange={(e) => {
          take(e.target.files);
          e.target.value = '';
        }}
      />
    </label>
  );
}

function ProductForm({ initial, onDone }) {
  const [p, setP] = useState(initial);
  const [images, setImages] = useState(initial.images || []);
  const [variants, setVariants] = useState(initial.variants || []);
  const [accessories, setAccessories] = useState(initial.accessories || []);
  const [removedVariantIds, setRemovedVariantIds] = useState([]);
  const [removedAccIds, setRemovedAccIds] = useState([]);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(0);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const isNew = !p.id;

  function update(field) {
    return (e) => {
      const value = e.target.value;
      setP((prev) => {
        const next = { ...prev, [field]: value };
        if (field === 'name' && !prev.id) next.slug = slugify(value);
        return next;
      });
    };
  }

  // Uploads photos to storage and returns their web addresses
  async function uploadFiles(files) {
    const supabase = getSupabase();
    const urls = [];
    setUploading((n) => n + files.length);
    setError('');
    for (const file of files) {
      const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
      const path = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${slugify(p.name || 'product')}.${ext}`;
      const { error: upErr } = await supabase.storage.from('product-images').upload(path, file);
      if (upErr) {
        setError('Photo upload failed: ' + upErr.message);
      } else {
        urls.push(supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl);
      }
      setUploading((n) => n - 1);
    }
    if (urls.length) setMsg('Photos uploaded. Click Save to keep them.');
    return urls;
  }

  async function addPhotos(files) {
    const urls = await uploadFiles(files);
    setImages((prev) => [...prev, ...urls]);
  }

  function moveImage(index, dir) {
    setImages((prev) => {
      const next = prev.slice();
      const [item] = next.splice(index, 1);
      next.splice(index + dir, 0, item);
      return next;
    });
  }

  // Generic helpers for the option and accessory lists
  const listOps = (setList, setRemoved) => ({
    update: (index, field, value) => setList((prev) => prev.map((x, i) => (i === index ? { ...x, [field]: value } : x))),
    move: (index, dir) =>
      setList((prev) => {
        const next = prev.slice();
        const [item] = next.splice(index, 1);
        next.splice(index + dir, 0, item);
        return next;
      }),
    remove: (index) =>
      setList((prev) => {
        const item = prev[index];
        if (item?.id) setRemoved((r) => [...r, item.id]);
        return prev.filter((_, i) => i !== index);
      }),
  });
  const vOps = listOps(setVariants, setRemovedVariantIds);
  const aOps = listOps(setAccessories, setRemovedAccIds);

  function addVariant() {
    const key = `new-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setVariants((prev) => [...prev, { key, name: '', price: '', image_url: '', active: true }]);
  }

  // Removing an option also removes the accessories tied to it
  function removeVariant(index) {
    const v = variants[index];
    setAccessories((prev) => {
      const gone = prev.filter((a) => a.variantKey === v.key && a.id).map((a) => a.id);
      if (gone.length) setRemovedAccIds((r) => [...r, ...gone]);
      return prev.filter((a) => a.variantKey !== v.key);
    });
    vOps.remove(index);
  }

  function addAccessory(variantKey) {
    setAccessories((prev) => [...prev, { name: '', price: '', active: true, variantKey }]);
  }

  // One accessory row; j is its position in the full accessories list
  function accessoryRow(a, j) {
    const group = accessories.filter((x) => x.variantKey === a.variantKey);
    const pos = group.indexOf(a);
    const moveWithinGroup = (dir) => {
      const other = group[pos + dir];
      if (!other) return;
      const k = accessories.indexOf(other);
      setAccessories((prev) => {
        const next = prev.slice();
        [next[j], next[k]] = [next[k], next[j]];
        return next;
      });
    };
    return (
      <div key={a.id || `acc-${j}`} className="acc-admin-row">
        <input placeholder="Accessory name, e.g. Wiring harness" value={a.name} onChange={(e) => aOps.update(j, 'name', e.target.value)} />
        <div className="plus-price">
          <span>+$</span>
          <input type="number" step="0.01" min="0" placeholder="0.00" value={a.price} onChange={(e) => aOps.update(j, 'price', e.target.value)} />
        </div>
        <label className="variant-check">
          <input type="checkbox" checked={a.active !== false} onChange={(e) => aOps.update(j, 'active', e.target.checked)} />
          For sale
        </label>
        <div className="row-actions">
          <button type="button" className="btn btn-small btn-outline" disabled={pos === 0} onClick={() => moveWithinGroup(-1)} aria-label="Move up">↑</button>
          <button type="button" className="btn btn-small btn-outline" disabled={pos === group.length - 1} onClick={() => moveWithinGroup(1)} aria-label="Move down">↓</button>
          <button type="button" className="btn btn-small btn-danger" onClick={() => aOps.remove(j)}>Remove</button>
        </div>
      </div>
    );
  }

  // Saves a list of rows (options or accessories). New rows get their id
  // stored right away, so pressing Save again never makes duplicates.
  // Returns { err, ids } where ids[i] is the saved id of list[i] (or null if skipped)
  async function saveRows(table, list, setList, removedIds, setRemoved, toRow, label) {
    const supabase = getSupabase();
    const ids = list.map(() => null);
    if (removedIds.length > 0) {
      const { error: delErr } = await supabase.from(table).delete().in('id', removedIds);
      if (delErr) return { err: `Removing ${label}s failed: ${delErr.message}`, ids };
      setRemoved([]);
    }
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      if (!(item.name || '').trim()) continue;
      const row = toRow(item, i);
      if (row === null) continue;
      if (row instanceof Error) return { err: row.message, ids };
      if (item.id) {
        const { error: upErr } = await supabase.from(table).update(row).eq('id', item.id);
        if (upErr) return { err: `Saving ${label} "${item.name}" failed: ${upErr.message}`, ids };
        ids[i] = item.id;
      } else {
        const { data, error: insErr } = await supabase.from(table).insert(row).select('id').single();
        if (insErr) return { err: `Saving ${label} "${item.name}" failed: ${insErr.message}`, ids };
        ids[i] = data.id;
        setList((prev) => prev.map((x) => (x === item ? { ...x, id: data.id } : x)));
      }
    }
    return { err: null, ids };
  }

  async function save(e) {
    e.preventDefault();
    if (uploading > 0) {
      setError('Wait for photos to finish uploading, then Save.');
      return;
    }
    setBusy(true);
    setMsg('');
    setError('');
    const row = {
      name: p.name,
      slug: p.slug || slugify(p.name),
      category: p.category,
      short_description: p.short_description,
      description: p.description,
      specs: p.specs,
      price_cents: toCents(p.price),
      image_url: images[0] || '',
      images,
      option_label: (p.option_label || '').trim(),
      status: p.status,
      sort_order: parseInt(p.sort_order, 10) || 0,
    };
    const supabase = getSupabase();
    let productId = p.id;
    const result = productId
      ? await supabase.from('products').update(row).eq('id', productId)
      : await supabase.from('products').insert(row).select('id').single();
    if (result.error) {
      setBusy(false);
      if (result.error.code === '23505') {
        setError(`Another product already uses the web address "${row.slug}". Change the Web address box and Save again.`);
      } else if (/option_label/.test(result.error.message)) {
        setError('The dropdown text needs a quick database update first: run add-dropdown-label.sql in Supabase, then Save again.');
      } else if (/images/.test(result.error.message)) {
        setError('Photos need a quick database update first: run add-accessories-and-photos.sql in Supabase, then Save again.');
      } else {
        setError('Save failed: ' + result.error.message);
      }
      return;
    }
    if (!productId) {
      productId = result.data.id;
      // From here on this form edits the product that now exists
      setP((prev) => ({ ...prev, id: productId }));
    }

    const { err: variantErr, ids: variantIds } = await saveRows(
      'product_variants',
      variants,
      setVariants,
      removedVariantIds,
      setRemovedVariantIds,
      (v, i) => ({
        product_id: productId,
        name: v.name.trim(),
        price_cents: toCents(v.price),
        image_url: v.image_url || '',
        active: v.active !== false,
        sort_order: i + 1,
      }),
      'option'
    );
    if (variantErr) {
      setBusy(false);
      setError(variantErr + ' (The product itself was saved.)');
      return;
    }
    // Map each option (by its key) to its saved id, so accessories can point to it
    const keyToId = {};
    variants.forEach((v, i) => {
      keyToId[v.key] = variantIds[i] || v.id || null;
    });

    const { err: accErr } = await saveRows(
      'product_accessories',
      accessories,
      setAccessories,
      removedAccIds,
      setRemovedAccIds,
      (a, i) => {
        const variantId = a.variantKey ? keyToId[a.variantKey] : null;
        if (a.variantKey && !variantId) {
          return new Error(`Accessory "${a.name}" belongs to an option with no name. Name that option, then Save.`);
        }
        return {
          product_id: productId,
          variant_id: variantId,
          name: a.name.trim(),
          price_cents: toCents(a.price),
          active: a.active !== false,
          sort_order: i + 1,
        };
      },
      'accessory'
    );
    setBusy(false);
    if (accErr) {
      setError(accErr + ' (The product and options were saved.)');
      return;
    }
    onDone();
  }

  async function remove() {
    if (!window.confirm(`Delete "${p.name}" for good? (Tip: set it to Hidden instead to keep it.)`)) return;
    setBusy(true);
    const { error: delErr } = await getSupabase().from('products').delete().eq('id', p.id);
    setBusy(false);
    if (delErr) {
      setError('Delete failed: ' + delErr.message);
      return;
    }
    onDone();
  }

  return (
    <div className="admin-panel">
      <h2>{isNew ? 'New product' : `Edit: ${p.name || initial.name}`}</h2>
      <form className="form" onSubmit={save} style={{ maxWidth: 820 }}>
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

        {/* ---------- Photos ---------- */}
        <div className="admin-section">
          <div className="options-label">Photos</div>
          <PhotoDrop onFiles={addPhotos}>
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 16V4" />
              <path d="M7 9l5-5 5 5" />
              <path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
            </svg>
            <strong>{uploading > 0 ? `Uploading ${uploading}…` : 'Drag photos here'}</strong>
            <span className="muted small">or click to choose files · the first photo is the main photo</span>
          </PhotoDrop>
          {images.length > 0 && (
            <div className="photo-grid">
              {images.map((src, i) => (
                <div key={src} className="photo-tile">
                  <img src={src} alt="" />
                  {i === 0 && <span className="main-badge">Main photo</span>}
                  <button type="button" className="tile-x" aria-label="Remove photo" onClick={() => setImages((prev) => prev.filter((_, j) => j !== i))}>
                    ×
                  </button>
                  <div className="tile-move">
                    <button type="button" aria-label="Move left" disabled={i === 0} onClick={() => moveImage(i, -1)}>
                      ←
                    </button>
                    <button type="button" aria-label="Move right" disabled={i === images.length - 1} onClick={() => moveImage(i, 1)}>
                      →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ---------- Options (each with its own accessories) ---------- */}
        <div className="variants">
          <div className="options-label">Options (versions)</div>
          <label style={{ maxWidth: 420 }}>
            What customers choose (dropdown text)
            <input
              value={p.option_label || ''}
              onChange={update('option_label')}
              placeholder="e.g. Panel Type"
            />
            <span className="muted small" style={{ fontWeight: 500 }}>
              The dropdown shows &ldquo;Select {p.option_label || 'an option'}&rdquo; until they pick one.
            </span>
          </label>
          <p className="muted small" style={{ margin: 0 }}>
            Add options if this product comes in different versions, like 4-pod / 8-pod or white / RGB.
            Leave an option&apos;s price blank to use the main price. Use <strong>+ Add accessory</strong> under an
            option for add-ons that only go with that option.
          </p>
          {variants.map((v, i) => (
            <div key={v.key} className="variant-block">
              <div className="variant-row">
                <input placeholder="Option name, e.g. 8-pod kit" value={v.name} onChange={(e) => vOps.update(i, 'name', e.target.value)} />
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder={p.price ? `${p.price} (main)` : 'Price (optional)'}
                  value={v.price}
                  onChange={(e) => vOps.update(i, 'price', e.target.value)}
                />
                <label className="variant-check">
                  <input type="checkbox" checked={v.active !== false} onChange={(e) => vOps.update(i, 'active', e.target.checked)} />
                  For sale
                </label>
                <PhotoDrop
                  compact
                  multiple={false}
                  onFiles={async (files) => {
                    const [url] = await uploadFiles(files);
                    if (url) vOps.update(i, 'image_url', url);
                  }}
                >
                  {v.image_url ? <img src={v.image_url} alt="" /> : <span>Drop photo</span>}
                </PhotoDrop>
                <div className="row-actions">
                  <button type="button" className="btn btn-small btn-outline" disabled={i === 0} onClick={() => vOps.move(i, -1)} aria-label="Move up">↑</button>
                  <button type="button" className="btn btn-small btn-outline" disabled={i === variants.length - 1} onClick={() => vOps.move(i, 1)} aria-label="Move down">↓</button>
                  <button type="button" className="btn btn-small btn-danger" onClick={() => removeVariant(i)}>Remove</button>
                </div>
              </div>
              <div className="variant-accs">
                {accessories.map((a, j) => (a.variantKey === v.key ? accessoryRow(a, j) : null))}
                <button type="button" className="btn btn-small btn-outline add-acc-btn" onClick={() => addAccessory(v.key)}>
                  + Add accessory{v.name ? ` to ${v.name}` : ''}
                </button>
              </div>
            </div>
          ))}
          <div>
            <button type="button" className="btn btn-small btn-outline" onClick={addVariant}>
              + Add option
            </button>
          </div>
        </div>

        {/* ---------- Accessories for every option ---------- */}
        <div className="variants accessories-admin">
          <div className="options-label">{variants.length > 0 ? 'Accessories for every option' : 'Accessories (add-ons)'}</div>
          <p className="muted small" style={{ margin: 0 }}>
            Listed as add-ons right under the options on the product page. Each one adds its price on top of
            {variants.length > 0 ? ' whichever option the customer picked.' : ' the product price.'}
          </p>
          {accessories.map((a, j) => (!a.variantKey ? accessoryRow(a, j) : null))}
          <div>
            <button type="button" className="btn btn-small btn-outline" onClick={() => addAccessory(null)}>
              + Add accessory
            </button>
          </div>
        </div>
        {error && <div className="alert alert-error">{error}</div>}
        {msg && !error && <div className="alert alert-success">{msg}</div>}
        <div className="row-actions">
          <button className="btn btn-primary" disabled={busy || uploading > 0}>
            {busy ? 'Saving…' : 'Save'}
          </button>
          <button type="button" className="btn btn-outline" onClick={onDone}>
            {isNew ? 'Cancel' : 'Close'}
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
              <div style={{ flex: 1, minWidth: 260 }}>
                <strong>{o.customer_name || o.email || 'Unknown customer'}</strong>{' '}
                <span className="muted small">
                  #{o.id.slice(0, 8).toUpperCase()} · {new Date(o.created_at).toLocaleString()}
                </span>
                {o.user_id && <span className="status-pill status-shipped" style={{ marginLeft: 8 }}>Account</span>}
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
                {o.status !== 'pending' && o.status !== 'cancelled' && <TrackingEditor order={o} onSaved={load} />}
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

// Carrier + tracking number for one order. Saving also marks it Shipped.
function TrackingEditor({ order, onSaved }) {
  const [carrier, setCarrier] = useState(order.tracking_carrier || 'usps');
  const [number, setNumber] = useState(order.tracking_number || '');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const link = trackingLink(order.tracking_carrier, order.tracking_number);

  async function save() {
    setBusy(true);
    setMsg('');
    const changes = { tracking_carrier: carrier, tracking_number: number.trim() };
    if (number.trim() && order.status === 'paid') {
      changes.status = 'shipped';
      changes.shipped_at = new Date().toISOString();
    }
    const { error } = await getSupabase().from('orders').update(changes).eq('id', order.id);
    setBusy(false);
    if (error) {
      setMsg(/tracking/.test(error.message) ? 'Run add-customer-accounts.sql in Supabase first.' : 'Save failed: ' + error.message);
      return;
    }
    onSaved();
  }

  return (
    <div className="tracking-editor">
      <select value={carrier} onChange={(e) => setCarrier(e.target.value)} aria-label="Carrier" style={{ width: 'auto' }}>
        {CARRIERS.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
      <input value={number} onChange={(e) => setNumber(e.target.value)} placeholder="Tracking number" aria-label="Tracking number" />
      <button type="button" className="btn btn-small btn-primary" onClick={save} disabled={busy}>
        {busy ? 'Saving…' : order.tracking_number ? 'Update tracking' : 'Add tracking'}
      </button>
      {link && (
        <a href={link} target="_blank" rel="noopener noreferrer" className="small" style={{ color: 'var(--accent-dark)' }}>
          Check it →
        </a>
      )}
      {msg && <span className="small" style={{ color: '#9b1c1c' }}>{msg}</span>}
    </div>
  );
}

/* ================= DEALS ================= */

function DealsAdmin() {
  const [deals, setDeals] = useState(null);
  const [error, setError] = useState('');

  async function load() {
    const { data, error: err } = await getSupabase().from('deals').select('*').order('sort_order').order('created_at');
    if (err) setError(/deals/.test(err.message) ? 'Run add-customer-accounts.sql in Supabase to turn on deals.' : err.message);
    setDeals(data || []);
  }
  useEffect(() => {
    load();
  }, []);

  async function add() {
    const { error: err } = await getSupabase()
      .from('deals')
      .insert({ title: 'New deal', body: '', code: '', active: false, sort_order: (deals?.length || 0) + 1 });
    if (err) setError(err.message);
    load();
  }

  return (
    <>
      <p className="muted small">
        Deals show on signed-in customers&apos; <strong>My account</strong> page. Turn one on when it&apos;s ready.
      </p>
      {error && <div className="alert alert-error" style={{ marginBottom: 12 }}>{error}</div>}
      <p>
        <button className="btn btn-primary" onClick={add}>+ Add deal</button>
      </p>
      <div className="admin-list">
        {(deals || []).map((d) => (
          <DealEditor key={d.id} deal={d} onChanged={load} />
        ))}
        {deals && deals.length === 0 && !error && <p className="muted">No deals yet.</p>}
      </div>
    </>
  );
}

function DealEditor({ deal, onChanged }) {
  const [d, setD] = useState(deal);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const set = (field) => (e) => setD({ ...d, [field]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  async function save() {
    setBusy(true);
    const { error } = await getSupabase()
      .from('deals')
      .update({ title: d.title, body: d.body, code: d.code.trim(), active: d.active })
      .eq('id', d.id);
    setBusy(false);
    setMsg(error ? 'Save failed: ' + error.message : 'Saved.');
    if (!error) onChanged();
  }

  async function remove() {
    if (!window.confirm(`Delete the deal "${d.title}"?`)) return;
    await getSupabase().from('deals').delete().eq('id', d.id);
    onChanged();
  }

  return (
    <div className={d.active ? 'admin-item' : 'admin-item faded'} style={{ alignItems: 'start' }}>
      <div className="form" style={{ flex: 1, maxWidth: 'none', gap: 10 }}>
        <div className="form-row">
          <label>
            Title
            <input value={d.title} onChange={set('title')} placeholder="e.g. 10% off rock light kits" />
          </label>
          <label>
            Code (optional)
            <input value={d.code} onChange={set('code')} placeholder="e.g. TRAIL10" />
          </label>
        </div>
        <label>
          Details
          <textarea value={d.body} onChange={set('body')} style={{ minHeight: 70 }} placeholder="What the deal is and when it ends" />
        </label>
        <label className="variant-check">
          <input type="checkbox" checked={d.active} onChange={set('active')} />
          Show to customers
        </label>
      </div>
      <div className="row-actions" style={{ flexDirection: 'column' }}>
        <button className="btn btn-small btn-primary" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        <button className="btn btn-small btn-danger" onClick={remove}>Delete</button>
        {msg && <span className="small muted">{msg}</span>}
      </div>
    </div>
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
