import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(url && anonKey);

let browserClient = null;

// Public client: safe in the browser. What it can do is limited by the
// security rules in supabase/schema.sql.
export function getSupabase() {
  if (!isSupabaseConfigured) return null;
  if (typeof window === 'undefined') {
    return createClient(url, anonKey, { auth: { persistSession: false } });
  }
  if (!browserClient) browserClient = createClient(url, anonKey);
  return browserClient;
}

// Server-only client with full access. Never import this in a "use client" file.
export function getSupabaseAdmin() {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, { auth: { persistSession: false } });
}
