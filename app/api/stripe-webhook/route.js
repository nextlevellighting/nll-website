import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// Stripe calls this when a payment finishes, so the order is marked paid.
function verifyStripeSignature(payload, header, secret) {
  if (!header || !secret) return false;
  const parts = Object.fromEntries(
    header.split(',').map((kv) => {
      const i = kv.indexOf('=');
      return [kv.slice(0, i), kv.slice(i + 1)];
    })
  );
  const signatures = header
    .split(',')
    .filter((kv) => kv.startsWith('v1='))
    .map((kv) => kv.slice(3));
  const timestamp = parts.t;
  if (!timestamp || signatures.length === 0) return false;

  // Reject events older than 5 minutes
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return false;

  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${timestamp}.${payload}`, 'utf8')
    .digest('hex');
  return signatures.some((sig) => {
    const a = Buffer.from(sig, 'hex');
    const b = Buffer.from(expected, 'hex');
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  });
}

export async function POST(request) {
  const payload = await request.text();
  const ok = verifyStripeSignature(
    payload,
    request.headers.get('stripe-signature'),
    process.env.STRIPE_WEBHOOK_SECRET
  );
  if (!ok) return NextResponse.json({ error: 'Bad signature' }, { status: 400 });

  const event = JSON.parse(payload);
  const supabase = getSupabaseAdmin();
  if (!supabase) return NextResponse.json({ error: 'Not configured' }, { status: 500 });

  if (event.type === 'checkout.session.completed') {
    const s = event.data.object;
    const shipping = s.collected_information?.shipping_details || s.shipping_details || null;
    await supabase
      .from('orders')
      .update({
        status: s.payment_status === 'paid' ? 'paid' : 'pending',
        email: (s.customer_details?.email || '').toLowerCase(),
        customer_name: s.customer_details?.name || shipping?.name || '',
        shipping: shipping
          ? { ...shipping, phone: s.customer_details?.phone || '' }
          : null,
        total_cents: s.amount_total ?? undefined,
      })
      .eq('stripe_session_id', s.id);

    // Signed-in customer with no saved address yet: save this one to their account
    const { data: order } = await supabase.from('orders').select('user_id').eq('stripe_session_id', s.id).maybeSingle();
    if (order?.user_id && shipping?.address) {
      const { data: prof } = await supabase.from('profiles').select('*').eq('id', order.user_id).maybeSingle();
      if (prof && !prof.address_line1) {
        const a = shipping.address;
        await supabase
          .from('profiles')
          .update({
            full_name: prof.full_name || shipping.name || s.customer_details?.name || '',
            phone: prof.phone || s.customer_details?.phone || '',
            address_line1: a.line1 || '',
            address_line2: a.line2 || '',
            city: a.city || '',
            state: a.state || '',
            postal_code: a.postal_code || '',
          })
          .eq('id', order.user_id);
      }
    }
  }

  if (event.type === 'checkout.session.expired') {
    await supabase
      .from('orders')
      .update({ status: 'cancelled' })
      .eq('stripe_session_id', event.data.object.id)
      .eq('status', 'pending');
  }

  return NextResponse.json({ received: true });
}
