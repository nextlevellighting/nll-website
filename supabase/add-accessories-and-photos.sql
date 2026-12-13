-- Adds accessories (add-ons) and multiple photos per product.
-- Paste into Supabase → SQL Editor → New query → Run. Safe to run more than once.

-- Multiple photos per product (the first one is the main photo)
alter table public.products add column if not exists images text[] not null default '{}';

-- Copy any existing single photo into the new list
update public.products
set images = array[image_url]
where coalesce(image_url, '') <> '' and cardinality(images) = 0;

-- Accessories: extras a customer can add on top of the product/option price
create table if not exists public.product_accessories (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  name text not null,
  price_cents integer not null default 0,
  sort_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Which option an accessory belongs to (empty = offered with every option)
alter table public.product_accessories
  add column if not exists variant_id uuid references public.product_variants(id) on delete cascade;

create index if not exists product_accessories_product_id_idx on public.product_accessories(product_id);

alter table public.product_accessories enable row level security;

grant select on public.product_accessories to anon, authenticated;
grant insert, update, delete on public.product_accessories to authenticated;
grant all on public.product_accessories to service_role;

drop policy if exists "public read accessories" on public.product_accessories;
create policy "public read accessories" on public.product_accessories
  for select using (active or public.is_admin());

drop policy if exists "admin write accessories" on public.product_accessories;
create policy "admin write accessories" on public.product_accessories
  for all using (public.is_admin()) with check (public.is_admin());
