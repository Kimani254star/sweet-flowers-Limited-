-- Run once in the Supabase SQL editor to enable categories, storage size and status on the gallery.
alter table public.sfg_gallery add column if not exists category text;
alter table public.sfg_gallery add column if not exists size_bytes bigint;
alter table public.sfg_gallery add column if not exists status text default 'Published';
