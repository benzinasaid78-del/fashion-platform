-- Phase 6: a picture chosen by the owner for each category (shown on the home page tiles).
-- Safe to run more than once.
alter table public.categories add column if not exists image text;
