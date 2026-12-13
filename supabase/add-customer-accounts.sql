-- Customer accounts: profiles, order history + tracking, and deals.
-- Paste into Supabase → SQL Editor → New query → Run. Safe to run more than once.

-- ============ PROFILES (one per customer login) ============
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text not null default '',
  address_line1 text not null default '',
  address_line2 text not null default '',
  city text not null default '',
  state text not null default '',
  postal_code text not null default '',
  stripe_customer_id text,           -- set by the server only
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Customers can read their own profile and edit ONLY their personal info
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, phone, address_line1, address_line2, city, state, postal_code)
  on public.profiles to authenticated;
grant all on public.profiles to service_role;

drop policy if exists "read own profile" on public.profiles;
create policy "read own profile" on public.profiles
  for select using (id = auth.uid() or public.is_admin());

drop policy if exists "edit own profile" on public.profiles;
create policy "edit own profile" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

-- Make a profile automatically when someone signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Profiles for anyone who already has a login (e.g. the admin)
insert into public.profiles (id)
select id from auth.users
on conflict (id) do nothing;

-- ============ ORDERS: link to customer + tracking ============
alter table public.orders add column if not exists user_id uuid references auth.users(id) on delete set null;
alter table public.orders add column if not exists tracking_carrier text not null default '';
alter table public.orders add column if not exists tracking_number text not null default '';
alter table public.orders add column if not exists shipped_at timestamptz;

create index if not exists orders_user_id_idx on public.orders(user_id);

grant select on public.orders to authenticated;

-- Customers can SEE their own orders (placed while signed in, or as a guest
-- with the same email they confirmed). They can never change them.
drop policy if exists "customer read own orders" on public.orders;
create policy "customer read own orders" on public.orders
  for select using (
    user_id = auth.uid()
    or (email <> '' and lower(email) = lower(coalesce(auth.jwt()->>'email', '')))
  );

-- ============ DEALS (shown to signed-in customers) ============
create table if not exists public.deals (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null default '',
  code text not null default '',
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.deals enable row level security;

grant select on public.deals to authenticated;
grant insert, update, delete on public.deals to authenticated;
grant all on public.deals to service_role;

drop policy if exists "customers read active deals" on public.deals;
create policy "customers read active deals" on public.deals
  for select using ((active and auth.uid() is not null) or public.is_admin());

drop policy if exists "admin manage deals" on public.deals;
create policy "admin manage deals" on public.deals
  for all using (public.is_admin()) with check (public.is_admin());

-- Tell the website about the changes right away
notify pgrst, 'reload schema';
