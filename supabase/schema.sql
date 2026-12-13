-- Next Level Lighting website database
-- Paste this whole file into Supabase → SQL Editor → New query → Run.
-- Safe to run more than once.

-- ============ TABLES ============

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  category text default '',
  short_description text default '',
  description text default '',
  specs text default '',               -- one spec per line
  option_label text not null default '', -- dropdown text, e.g. "Panel Type"
  price_cents integer not null default 0,
  image_url text default '',
  status text not null default 'active' check (status in ('active', 'coming_soon', 'hidden')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.quotes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text default '',
  vehicle text default '',
  message text not null,
  handled boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  stripe_session_id text unique,
  status text not null default 'pending',   -- pending, paid, shipped, cancelled
  items jsonb not null default '[]',
  total_cents integer not null default 0,
  email text default '',
  customer_name text default '',
  shipping jsonb,
  created_at timestamptz not null default now()
);

-- People allowed into /admin
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- ============ API ACCESS ============
-- New Supabase projects don't expose tables to the website until granted.
-- The security rules below still decide what each person can actually do.

grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;
grant insert on public.quotes to anon, authenticated;
grant select, update, delete on public.quotes to authenticated;
grant select, update, delete on public.orders to authenticated;
grant select on public.admins to authenticated;
grant all on public.products, public.quotes, public.orders, public.admins to service_role;
grant execute on function public.is_admin() to anon, authenticated;

-- ============ SECURITY RULES ============

alter table public.products enable row level security;
alter table public.quotes   enable row level security;
alter table public.orders   enable row level security;
alter table public.admins   enable row level security;

-- Products: anyone can see non-hidden products; only admins change them
drop policy if exists "public read products" on public.products;
create policy "public read products" on public.products
  for select using (status <> 'hidden' or public.is_admin());

drop policy if exists "admin write products" on public.products;
create policy "admin write products" on public.products
  for all using (public.is_admin()) with check (public.is_admin());

-- Quotes: anyone can send one; only admins can read/edit them
drop policy if exists "anyone send quote" on public.quotes;
create policy "anyone send quote" on public.quotes
  for insert with check (true);

drop policy if exists "admin manage quotes" on public.quotes;
create policy "admin manage quotes" on public.quotes
  for all using (public.is_admin()) with check (public.is_admin());

-- Orders: created by the server; only admins can read/edit
drop policy if exists "admin manage orders" on public.orders;
create policy "admin manage orders" on public.orders
  for all using (public.is_admin()) with check (public.is_admin());

-- Admins: a logged-in user can check whether they are an admin
drop policy if exists "see own admin row" on public.admins;
create policy "see own admin row" on public.admins
  for select using (user_id = auth.uid());

-- ============ PRODUCT OPTIONS ============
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

-- ============ ACCESSORIES + PHOTOS ============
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

-- ============ PHOTO STORAGE ============

insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

drop policy if exists "public read product images" on storage.objects;
create policy "public read product images" on storage.objects
  for select using (bucket_id = 'product-images');

drop policy if exists "admin upload product images" on storage.objects;
create policy "admin upload product images" on storage.objects
  for insert with check (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "admin change product images" on storage.objects;
create policy "admin change product images" on storage.objects
  for update using (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "admin delete product images" on storage.objects;
create policy "admin delete product images" on storage.objects
  for delete using (bucket_id = 'product-images' and public.is_admin());

-- ============ STARTER PRODUCTS ============
-- Edit these from /admin later.

insert into public.products (slug, name, category, short_description, description, specs, price_cents, status, sort_order)
values
  ('rock-light-kit', 'Rock Light Kit', 'Rock Lights',
   'Bright 6000K white rock lights for trucks, Jeeps and UTVs.',
   'Light up the trail, the campsite or the work site. Sealed, potted lights built to take mud, water and road grime.',
   E'12V DC\n6000K cool white\nFully potted and waterproof\nIncludes wiring harness and switch',
   14999, 'active', 1),
  ('magnetic-rock-light-mount', 'Magnetic Rock Light Mount', 'Mounts',
   'No-drill cup-magnet mount — bolt your light on and stick it anywhere steel.',
   'Our magnetic mounts let you place rock lights without drilling your frame. The light bolts on top; strong cup magnets hold it in place.',
   E'Strong cup magnets\nNo drilling\nBuilt to handle road conditions and truck oils',
   1999, 'active', 2),
  ('lighting-controller-switch-panel', 'Lighting Controller + Switch Panel', 'Controllers',
   'Run all your lights and accessories from one clean switch panel.',
   'A 10-output lighting controller with a matching switch panel, plus an expansion module for even more outputs. Coming soon.',
   E'10 outputs on the main controller\nExpansion module adds more outputs\nPlug-and-play connectors',
   0, 'coming_soon', 3)
on conflict (slug) do nothing;

-- ============ MAKE YOURSELF AN ADMIN ============
-- 1) Supabase → Authentication → Users → Add user (your email + a password)
-- 2) Change the email below to yours, then run just these lines:
--
-- insert into public.admins (user_id)
-- select id from auth.users where email = 'you@example.com'
-- on conflict do nothing;
