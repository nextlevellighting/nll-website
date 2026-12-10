import { getSupabase } from './supabase';
import { PLACEHOLDER_PRODUCTS } from './placeholder';

export function formatPrice(cents) {
  return (Number(cents || 0) / 100).toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
  });
}

export async function getProducts() {
  const supabase = getSupabase();
  if (!supabase) return PLACEHOLDER_PRODUCTS;
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .neq('status', 'hidden')
    .order('sort_order', { ascending: true });
  if (error) {
    console.error('Error loading products:', error.message);
    return [];
  }
  return data || [];
}

export async function getProductBySlug(slug) {
  const supabase = getSupabase();
  if (!supabase) return PLACEHOLDER_PRODUCTS.find((p) => p.slug === slug) || null;
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('slug', slug)
    .neq('status', 'hidden')
    .maybeSingle();
  if (error) {
    console.error('Error loading product:', error.message);
    return null;
  }
  return data;
}
