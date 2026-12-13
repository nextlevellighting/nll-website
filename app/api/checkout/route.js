import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

// Creates a Stripe Checkout page for the items in the cart.
// Prices always come from the database, never from the browser.
export async function POST(request) {
  const stripeKey = process.env.STRIPE_SECRET_KEY;
  const supabase = getSupabaseAdmin();
  if (!stripeKey || !supabase) {
    return NextResponse.json(
      { error: 'Online checkout is not set up yet. Please use the quote form for now.' },
      { status: 503 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Bad request' }, { status: 400 });
  }

  const wanted = (Array.isArray(body.items) ? body.items : [])
    .map((i) => ({
      product_id: String(i.product_id || i.id || ''),
      variant_id: i.variant_id ? String(i.variant_id) : null,
      accessory_ids: (Array.isArray(i.accessory_ids) ? i.accessory_ids : []).map(String).slice(0, 20),
      qty: Math.min(99, Math.max(0, parseInt(i.qty, 10) || 0)),
    }))
    .filter((i) => i.qty > 0 && i.product_id);
  if (wanted.length === 0) {
    return NextResponse.json({ error: 'Your cart is empty.' }, { status: 400 });
  }

  const { data: products, error } = await supabase
    .from('products')
    .select('id, name, price_cents, status, image_url')
    .in('id', wanted.map((i) => i.product_id));
  if (error) {
    return NextResponse.json({ error: 'Could not load products.' }, { status: 500 });
  }

  // Options for these products (empty if the options table isn't set up)
  const { data: variantRows } = await supabase
    .from('product_variants')
    .select('id, product_id, name, price_cents, image_url, active')
    .in('product_id', wanted.map((i) => i.product_id));
  const variants = variantRows || [];

  // Accessories for these products (empty if that table isn't set up)
  const { data: accRows } = await supabase
    .from('product_accessories')
    .select('*')
    .in('product_id', wanted.map((i) => i.product_id));
  const accessoryList = accRows || [];

  const unavailable = NextResponse.json(
    { error: 'One of the items in your cart is no longer available. Please remove it and try again.' },
    { status: 400 }
  );

  const lines = [];
  for (const w of wanted) {
    const p = (products || []).find((x) => x.id === w.product_id);
    if (!p || p.status !== 'active') return unavailable;

    // Accessories must belong to this product and be for sale
    const accs = [];
    for (const id of [...new Set(w.accessory_ids)]) {
      const a = accessoryList.find((x) => x.id === id && x.product_id === p.id && x.active);
      // An option-specific accessory only goes with that option
      if (!a || (a.variant_id && a.variant_id !== w.variant_id)) return unavailable;
      accs.push(a);
    }
    const accTotal = accs.reduce((sum, a) => sum + Math.max(0, a.price_cents), 0);
    const accLabel = accs.length ? ` (+ ${accs.map((a) => a.name).join(', ')})` : '';
    const options = variants.filter((v) => v.product_id === p.id && v.active);

    if (options.length > 0) {
      // Product has options: the customer must have picked one of them
      const v = options.find((x) => x.id === w.variant_id);
      if (!v) return unavailable;
      // Options left blank use the product's main price
      const price = v.price_cents > 0 ? v.price_cents : p.price_cents;
      if (price <= 0) return unavailable;
      lines.push({
        id: p.id,
        variant_id: v.id,
        accessory_ids: accs.map((a) => a.id),
        name: `${p.name} — ${v.name}${accLabel}`,
        price_cents: price + accTotal,
        image_url: v.image_url || p.image_url,
        qty: w.qty,
      });
    } else {
      if (w.variant_id || p.price_cents <= 0) return unavailable;
      lines.push({
        ...p,
        variant_id: null,
        accessory_ids: accs.map((a) => a.id),
        name: p.name + accLabel,
        price_cents: p.price_cents + accTotal,
        qty: w.qty,
      });
    }
  }

  const origin = request.headers.get('origin') || new URL(request.url).origin;
  const params = new URLSearchParams();
  params.append('mode', 'payment');
  params.append('success_url', `${origin}/checkout/success?session_id={CHECKOUT_SESSION_ID}`);
  params.append('cancel_url', `${origin}/cart`);
  params.append('shipping_address_collection[allowed_countries][0]', 'US');
  params.append('phone_number_collection[enabled]', 'true');

  const shippingCents = parseInt(process.env.SHIPPING_CENTS || '0', 10) || 0;
  params.append('shipping_options[0][shipping_rate_data][type]', 'fixed_amount');
  params.append('shipping_options[0][shipping_rate_data][display_name]', shippingCents > 0 ? 'Standard shipping' : 'Free shipping');
  params.append('shipping_options[0][shipping_rate_data][fixed_amount][amount]', String(shippingCents));
  params.append('shipping_options[0][shipping_rate_data][fixed_amount][currency]', 'usd');

  lines.forEach((l, n) => {
    params.append(`line_items[${n}][quantity]`, String(l.qty));
    params.append(`line_items[${n}][price_data][currency]`, 'usd');
    params.append(`line_items[${n}][price_data][unit_amount]`, String(l.price_cents));
    params.append(`line_items[${n}][price_data][product_data][name]`, l.name);
    if (l.image_url && l.image_url.startsWith('https://')) {
      params.append(`line_items[${n}][price_data][product_data][images][0]`, l.image_url);
    }
  });

  const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${stripeKey}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params.toString(),
  });
  const session = await stripeRes.json();
  if (!stripeRes.ok) {
    console.error('Stripe error:', session?.error?.message);
    return NextResponse.json({ error: 'Could not start checkout. Please try again.' }, { status: 500 });
  }

  const total = lines.reduce((s, l) => s + l.price_cents * l.qty, 0) + shippingCents;
  await supabase.from('orders').insert({
    stripe_session_id: session.id,
    status: 'pending',
    items: lines.map((l) => ({
      id: l.id,
      variant_id: l.variant_id,
      accessory_ids: l.accessory_ids,
      name: l.name,
      qty: l.qty,
      price_cents: l.price_cents,
    })),
    total_cents: total,
  });

  return NextResponse.json({ url: session.url });
}
