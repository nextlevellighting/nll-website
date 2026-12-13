-- Adds the dropdown text for products with options (e.g. "Panel Type" → "Select Panel Type").
-- Paste into Supabase → SQL Editor → New query → Run. Safe to run more than once.
alter table public.products add column if not exists option_label text not null default '';
notify pgrst, 'reload schema';
