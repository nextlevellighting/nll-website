import { NextResponse } from 'next/server';
import { getSupabase } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

// Status check: visit /api/health to see whether the site can read products.
// Shows no secrets — only which kind of key is set and any error message.
export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
  const result = {
    supabase_url_set: Boolean(url),
    supabase_url_looks_right: /^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(url),
    public_key_set: Boolean(key),
    public_key_type: key.startsWith('sb_publishable_') ? 'publishable' : key.startsWith('sb_secret_') ? 'SECRET (wrong key!)' : key.startsWith('eyJ') ? 'legacy anon' : key ? 'unknown' : 'missing',
    secret_key_set: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
    stripe_key_set: Boolean(process.env.STRIPE_SECRET_KEY),
    stripe_webhook_set: Boolean(process.env.STRIPE_WEBHOOK_SECRET),
  };
  const supabase = getSupabase();
  if (supabase) {
    const { data, error } = await supabase.from('products').select('slug, status');
    result.products_visible = data ? data.length : null;
    result.error = error ? `${error.code || ''} ${error.message}`.trim() : null;
  }
  return NextResponse.json(result);
}
