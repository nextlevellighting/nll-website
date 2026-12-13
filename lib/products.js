import { getSupabase } from './supabase';
import { PLACEHOLDER_PRODUCTS } from './placeholder';

export function formatPrice(cents) {
  return (Number(cents || 0) / 100).toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
  });
}

// Active options for a product, in display order
export function activeVariants(product) {
  return (product?.product_variants || [])
    .filter((v) => v.active)
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
}

// An option's price; options left blank use the product's main price
export function variantPrice(product, variant) {
  return variant && variant.price_cents > 0 ? variant.price_cents : product.price_cents;
}

// "$19.99" or "From $19.99" when options have different prices
export function priceLabel(product) {
  const variants = activeVariants(product);
  if (variants.length === 0) return formatPrice(product.price_cents);
  const prices = variants.map((v) => variantPrice(product, v));
  const min = Math.min(...prices);
  return min === Math.max(...prices) ? formatPrice(min) : `From ${formatPrice(min)}`;
}

// Loads products with their options. If the options table isn't set up yet,
// falls back to products alone so the shop keeps working.
async function queryProducts(build) {
  const supabase = getSupabase();
  let res = await build(supabase.from('products').select('*, product_variants(*)'));
  if (res.error) {
    console.error('Loading products with options failed:', res.error.message);
    res = await build(supabase.from('products').select('*'));
  }
  return res;
}

export async function getProducts() {
  if (!getSupabase()) return PLACEHOLDER_PRODUCTS;
  const { data, error } = await queryProducts((q) =>
    q.neq('status', 'hidden').order('sort_order', { ascending: true })
  );
  if (error) {
    console.error('Error loading products:', error.message);
    return [];
  }
  return data || [];
}

export async function getProductBySlug(slug) {
  if (!getSupabase()) return PLACEHOLDER_PRODUCTS.find((p) => p.slug === slug) || null;
  const { data, error } = await queryProducts((q) =>
    q.eq('slug', slug).neq('status', 'hidden').maybeSingle()
  );
  if (error) {
    console.error('Error loading product:', error.message);
    return null;
  }
  return data;
}
