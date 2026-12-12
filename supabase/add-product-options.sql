-- Adds product options (versions) — e.g. "4-pod kit", "8-pod kit", "White", "RGB".
-- Paste into Supabase → SQL Editor → New query → Run. Safe to run more than once.

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  name text not null,
  price_cents integer not null default 0,
  image_url text default '',
  sort_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists product_variants_product_id_idx on public.product_variants(product_id);

alter table public.product_variants enable row level security;

grant select on public.product_variants to anon, authenticated;
grant insert, update, delete on public.product_variants to authenticated;
grant all on public.product_variants to service_role;

-- Anyone can see options that are turned on; only admins can change them
drop policy if exists "public read variants" on public.product_variants;
create policy "public read variants" on public.product_variants
  for select using (active or public.is_admin());

drop policy if exists "admin write variants" on public.product_variants;
create policy "admin write variants" on public.product_variants
  for all using (public.is_admin()) with check (public.is_admin());
