-- Fashion Store Platform: schema and security (run once in Supabase > SQL Editor)
begin;

create table public.stores (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null check (length(trim(name)) > 0),
  currency text not null default 'EUR',
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.store_members (
  store_id uuid not null references public.stores on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  role text not null default 'owner' check (role in ('owner','editor')),
  primary key (store_id, user_id)
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores on delete cascade,
  parent_id uuid,
  name text not null check (length(trim(name)) > 0),
  slug text not null check (slug ~ '^[a-z0-9-]+$' and slug not in ('all','new','sale','cart','product')),
  position int not null default 0,
  unique (store_id, slug),
  unique (id, store_id),
  foreign key (parent_id, store_id) references public.categories (id, store_id)
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores on delete cascade,
  category_id uuid not null,
  slug text not null,
  name text not null check (length(trim(name)) > 0),
  brand text not null default '',
  description text not null default '',
  sku text not null check (length(trim(sku)) > 0),
  price numeric(10,2) not null check (price >= 0),
  sale_price numeric(10,2) check (sale_price >= 0 and sale_price < price),
  status text not null default 'draft' check (status in ('active','draft','archived')),
  featured boolean not null default false,
  is_new boolean not null default false,
  silhouette text not null default 'tee',
  images text[] not null default '{}',
  created_at timestamptz not null default now(),
  unique (store_id, slug),
  unique (store_id, sku),
  unique (id, store_id),
  foreign key (category_id, store_id) references public.categories (id, store_id)
);

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null,
  product_id uuid not null,
  color text not null,
  color_hex text not null default '#888888',
  size text not null,
  stock int not null default 0 check (stock >= 0),
  position int not null default 0,
  unique (product_id, color, size),
  foreign key (product_id, store_id) references public.products (id, store_id) on delete cascade
);

create table public.stock_adjustments (
  id bigint generated always as identity primary key,
  store_id uuid not null references public.stores on delete cascade,
  product_name text not null,
  color text not null,
  size text not null,
  change int not null,
  reason text not null,
  user_id uuid,
  created_at timestamptz not null default now()
);

create index on public.products (store_id);
create index on public.product_variants (product_id);
create index on public.stock_adjustments (store_id, created_at desc);

-- Is the signed-in user a member of this store?
create function public.is_member(s uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.store_members m where m.store_id = s and m.user_id = auth.uid());
$$;

-- Every stock change is recorded automatically; clients cannot write history.
create function public.log_stock() returns trigger
language plpgsql security definer set search_path = '' as $$
declare delta int; pname text;
begin
  delta := new.stock - case when tg_op = 'UPDATE' then old.stock else 0 end;
  if delta <> 0 then
    select name into pname from public.products where id = new.product_id;
    insert into public.stock_adjustments (store_id, product_name, color, size, change, reason, user_id)
    values (new.store_id, pname, new.color, new.size, delta,
      coalesce(nullif(current_setting('app.reason', true), ''), case when tg_op = 'INSERT' then 'Initial stock' else 'Manual change' end),
      auth.uid());
  end if;
  return new;
end $$;
create trigger log_stock after insert or update of stock on public.product_variants
  for each row execute function public.log_stock();

-- Adds or removes units atomically.
create function public.adjust_stock(p_variant uuid, p_delta int, p_reason text) returns int
language plpgsql security invoker set search_path = '' as $$
declare result int;
begin
  perform set_config('app.reason', p_reason, true);
  update public.product_variants set stock = stock + p_delta where id = p_variant returning stock into result;
  if result is null then raise exception 'Variant not found or not allowed'; end if;
  return result;
end $$;

-- Saves a product and its variants in one transaction.
-- Stock is only set for NEW colour/size pairs; existing stock changes go through adjust_stock.
create function public.save_product(p_store uuid, p_id uuid, p jsonb, p_variants jsonb) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare pid uuid := p_id;
begin
  if not public.is_member(p_store) then raise exception 'Not allowed'; end if;
  if jsonb_array_length(p_variants) = 0 then raise exception 'Add at least one color and size'; end if;
  if pid is null then
    insert into public.products (store_id, category_id, slug, name, sku, price)
    values (p_store, (p->>'category_id')::uuid, p->>'slug', p->>'name', p->>'sku', (p->>'price')::numeric)
    returning id into pid;
  end if;
  update public.products set
    category_id = (p->>'category_id')::uuid, name = p->>'name', brand = coalesce(p->>'brand',''),
    description = coalesce(p->>'description',''), sku = p->>'sku', price = (p->>'price')::numeric,
    sale_price = (p->>'sale_price')::numeric, status = p->>'status', featured = (p->>'featured')::boolean,
    is_new = (p->>'is_new')::boolean, silhouette = p->>'silhouette',
    images = array(select jsonb_array_elements_text(p->'images'))
  where id = pid and store_id = p_store;
  if not found then raise exception 'Product not found'; end if;

  delete from public.product_variants v where v.product_id = pid and not exists (
    select 1 from jsonb_array_elements(p_variants) x where x->>'color' = v.color and x->>'size' = v.size);

  insert into public.product_variants (store_id, product_id, color, color_hex, size, stock, position)
  select p_store, pid, x->>'color', x->>'color_hex', x->>'size', coalesce((x->>'stock')::int, 0), n::int
  from jsonb_array_elements(p_variants) with ordinality as t(x, n)
  on conflict (product_id, color, size) do update set color_hex = excluded.color_hex, position = excluded.position;
  return pid;
end $$;

-- Row Level Security: the database enforces who can read and write.
alter table public.stores enable row level security;
alter table public.store_members enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.stock_adjustments enable row level security;

create policy "public reads stores" on public.stores for select using (true);
create policy "members update store" on public.stores for update using (public.is_member(id)) with check (public.is_member(id));
create policy "own membership" on public.store_members for select using (user_id = auth.uid());
create policy "public reads categories" on public.categories for select using (true);
create policy "members write categories" on public.categories for all using (public.is_member(store_id)) with check (public.is_member(store_id));
create policy "read active or own products" on public.products for select using (status = 'active' or public.is_member(store_id));
create policy "members write products" on public.products for all using (public.is_member(store_id)) with check (public.is_member(store_id));
create policy "read visible variants" on public.product_variants for select using (
  public.is_member(store_id) or exists (select 1 from public.products p where p.id = product_id and p.status = 'active'));
create policy "members write variants" on public.product_variants for all using (public.is_member(store_id)) with check (public.is_member(store_id));
create policy "members read history" on public.stock_adjustments for select using (public.is_member(store_id));

revoke all on public.stores, public.store_members, public.categories, public.products, public.product_variants, public.stock_adjustments from anon, authenticated;
grant usage on schema public to anon, authenticated;
grant select on public.stores, public.categories, public.products, public.product_variants to anon, authenticated;
grant select on public.store_members, public.stock_adjustments to authenticated;
grant update (name, currency, settings) on public.stores to authenticated;
grant insert, update, delete on public.categories, public.products, public.product_variants to authenticated;
revoke execute on function public.adjust_stock(uuid,int,text), public.save_product(uuid,uuid,jsonb,jsonb) from public, anon;
grant execute on function public.adjust_stock(uuid,int,text), public.save_product(uuid,uuid,jsonb,jsonb) to authenticated;
grant execute on function public.is_member(uuid) to anon, authenticated;

-- Product images: public to view, writable only inside your own store's folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880, array['image/jpeg','image/png','image/webp']);
create policy "members upload images" on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images' and exists (
    select 1 from public.store_members m where m.user_id = auth.uid() and m.store_id::text = (storage.foldername(name))[1]));
create policy "members delete images" on storage.objects for delete to authenticated
  using (bucket_id = 'product-images' and exists (
    select 1 from public.store_members m where m.user_id = auth.uid() and m.store_id::text = (storage.foldername(name))[1]));

commit;
