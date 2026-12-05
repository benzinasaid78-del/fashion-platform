-- Phase 3: orders, customers, promotions, newsletter, Spanish demo data. Run once.
begin;

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores on delete cascade,
  name text not null, phone text not null, email text not null default '', city text not null default '',
  unique (store_id, phone)
);
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores on delete cascade,
  number int not null,
  customer_id uuid references public.customers on delete set null,
  name text not null, phone text not null, email text not null default '',
  address text not null, city text not null, notes text not null default '',
  status text not null default 'pending' check (status in ('pending','confirmed','processing','shipped','delivered','cancelled')),
  total numeric(10,2) not null default 0,
  created_at timestamptz not null default now(),
  unique (store_id, number)
);
create table public.order_items (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders on delete cascade,
  store_id uuid not null,
  variant_id uuid references public.product_variants on delete set null,
  product_id uuid references public.products on delete set null,
  name text not null, color text not null, size text not null,
  quantity int not null check (quantity > 0), unit_price numeric(10,2) not null
);
create table public.promotions (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores on delete cascade,
  category_id uuid,
  name text not null check (length(trim(name)) > 0),
  percent int not null check (percent between 1 and 90),
  starts_on date not null, ends_on date not null check (ends_on >= starts_on),
  active boolean not null default true,
  foreign key (category_id, store_id) references public.categories (id, store_id) on delete cascade
);
create table public.subscribers (
  store_id uuid not null references public.stores on delete cascade,
  email text not null check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 200),
  created_at timestamptz not null default now(),
  primary key (store_id, email)
);
create index on public.orders (store_id, created_at desc);
create index on public.order_items (order_id);

-- Best price today: the product's own sale price or the biggest running promotion.
create function public.current_price(p_product uuid) returns numeric
language sql stable security definer set search_path = '' as $$
  select least(coalesce(p.sale_price, p.price), round(p.price * (100 - coalesce((
    select max(r.percent) from public.promotions r
    left join public.categories c on c.id = p.category_id
    where r.store_id = p.store_id and r.active
      and (now() at time zone 'Europe/Madrid')::date between r.starts_on and r.ends_on
      and (r.category_id is null or r.category_id = p.category_id or r.category_id = c.parent_id)), 0)) / 100.0, 2))
  from public.products p where p.id = p_product;
$$;

-- The only way a visitor can create an order. Prices and stock are checked here.
create function public.place_order(p_store uuid, p_customer jsonb, p_items jsonb) returns int
language plpgsql security definer set search_path = '' as $$
declare
  n int; oid uuid; cid uuid; item record; v record; sum_total numeric := 0; price numeric;
  c_name text := trim(coalesce(p_customer->>'name',''));
  c_phone text := regexp_replace(coalesce(p_customer->>'phone',''), '[^0-9+]', '', 'g');
  c_address text := trim(coalesce(p_customer->>'address',''));
  c_city text := trim(coalesce(p_customer->>'city',''));
  c_email text := left(trim(coalesce(p_customer->>'email','')), 200);
begin
  if length(c_name) not between 2 and 120 or length(c_phone) not between 6 and 20
     or length(c_address) not between 4 and 300 or length(c_city) not between 2 and 120 then
    raise exception 'Revisa nombre, teléfono, dirección y ciudad.';
  end if;
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 20 then
    raise exception 'La cesta no es válida.';
  end if;
  perform 1 from public.stores where id = p_store for update;
  if not found then raise exception 'Tienda no encontrada.'; end if;
  if (select count(*) from public.orders where store_id = p_store and phone = c_phone and created_at > now() - interval '1 hour') >= 3
     or (select count(*) from public.orders where store_id = p_store and created_at > now() - interval '1 hour') >= 60 then
    raise exception 'Demasiados pedidos seguidos. Inténtalo más tarde.';
  end if;

  insert into public.customers (store_id, name, phone, email, city) values (p_store, c_name, c_phone, c_email, c_city)
  on conflict (store_id, phone) do update set name = excluded.name, email = excluded.email, city = excluded.city
  returning id into cid;
  select coalesce(max(number), 1000) + 1 into n from public.orders where store_id = p_store;
  insert into public.orders (store_id, number, customer_id, name, phone, email, address, city, notes)
  values (p_store, n, cid, c_name, c_phone, c_email, c_address, c_city, left(coalesce(p_customer->>'notes',''), 500))
  returning id into oid;
  perform set_config('app.reason', 'Pedido #' || n, true);

  for item in
    select (x->>'variant_id')::uuid as vid, sum((x->>'quantity')::int)::int as qty
    from jsonb_array_elements(p_items) x group by 1 order by 1
  loop
    if item.qty is null or item.qty not between 1 and 10 then raise exception 'Máximo 10 unidades por artículo.'; end if;
    select pv.id, pv.color, pv.size, pv.stock, p.id as pid, p.name into v
    from public.product_variants pv join public.products p on p.id = pv.product_id
    where pv.id = item.vid and pv.store_id = p_store and p.status = 'active' for update of pv;
    if not found then raise exception 'Un artículo de tu cesta ya no está disponible.'; end if;
    if v.stock < item.qty then raise exception 'No hay suficiente stock de % (% / %).', v.name, v.color, v.size; end if;
    price := public.current_price(v.pid);
    update public.product_variants set stock = stock - item.qty where id = v.id;
    insert into public.order_items (order_id, store_id, variant_id, product_id, name, color, size, quantity, unit_price)
    values (oid, p_store, v.id, v.pid, v.name, v.color, v.size, item.qty, price);
    sum_total := sum_total + price * item.qty;
  end loop;
  update public.orders set total = sum_total where id = oid;
  return n;
end $$;

-- Status changes. Cancelling returns the units to stock; reactivating takes them again.
create function public.set_order_status(p_order uuid, p_status text) returns void
language plpgsql security definer set search_path = '' as $$
declare o record; direction int := 0;
begin
  select * into o from public.orders where id = p_order for update;
  if not found or not public.is_member(o.store_id) then raise exception 'No autorizado'; end if;
  if p_status = 'cancelled' and o.status <> 'cancelled' then direction := 1; end if;
  if o.status = 'cancelled' and p_status <> 'cancelled' then direction := -1; end if;
  if direction <> 0 then
    perform set_config('app.reason', case when direction = 1 then 'Anulación pedido #' else 'Reactivación pedido #' end || o.number, true);
    if direction = -1 and exists (select 1 from public.order_items i join public.product_variants v on v.id = i.variant_id
        where i.order_id = p_order and v.stock < i.quantity) then
      raise exception 'No hay stock suficiente para reactivar este pedido.';
    end if;
    update public.product_variants v set stock = v.stock + direction * i.quantity
    from public.order_items i where i.order_id = p_order and i.variant_id = v.id;
  end if;
  update public.orders set status = p_status where id = p_order;
end $$;

-- Returns only product ids, never sales figures.
create function public.best_sellers(p_store uuid) returns setof uuid
language sql stable security definer set search_path = '' as $$
  select i.product_id from public.order_items i join public.orders o on o.id = i.order_id
  where i.store_id = p_store and o.status <> 'cancelled' and i.product_id is not null
  group by i.product_id order by sum(i.quantity) desc limit 8;
$$;

create or replace function public.log_stock() returns trigger
language plpgsql security definer set search_path = '' as $$
declare delta int; pname text;
begin
  delta := new.stock - case when tg_op = 'UPDATE' then old.stock else 0 end;
  if delta <> 0 then
    select name into pname from public.products where id = new.product_id;
    insert into public.stock_adjustments (store_id, product_name, color, size, change, reason, user_id)
    values (new.store_id, pname, new.color, new.size, delta,
      coalesce(nullif(current_setting('app.reason', true), ''), case when tg_op = 'INSERT' then 'Stock inicial' else 'Cambio manual' end),
      auth.uid());
  end if;
  return new;
end $$;

alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.promotions enable row level security;
alter table public.subscribers enable row level security;
create policy "members read customers" on public.customers for select using (public.is_member(store_id));
create policy "members read orders" on public.orders for select using (public.is_member(store_id));
create policy "members read items" on public.order_items for select using (public.is_member(store_id));
create policy "public reads promotions" on public.promotions for select using (active or public.is_member(store_id));
create policy "members write promotions" on public.promotions for all using (public.is_member(store_id)) with check (public.is_member(store_id));
create policy "anyone subscribes" on public.subscribers for insert with check (true);
create policy "members read subscribers" on public.subscribers for select using (public.is_member(store_id));

revoke all on public.customers, public.orders, public.order_items, public.promotions, public.subscribers from anon, authenticated;
grant select on public.customers, public.orders, public.order_items, public.subscribers to authenticated;
grant select on public.promotions to anon, authenticated;
grant insert, update, delete on public.promotions to authenticated;
grant insert on public.subscribers to anon, authenticated;
revoke execute on function public.current_price(uuid), public.set_order_status(uuid,text), public.place_order(uuid,jsonb,jsonb), public.best_sellers(uuid) from public, anon;
grant execute on function public.place_order(uuid,jsonb,jsonb), public.best_sellers(uuid) to anon, authenticated;
grant execute on function public.set_order_status(uuid,text) to authenticated;

-- Translate demo data (only rows still holding the original English text).
update public.categories c set name = t.es from (values
 ('Women','Mujer'),('Men','Hombre'),('Kids','Niños'),('Shoes','Calzado'),('Accessories','Accesorios'),
 ('Dresses','Vestidos'),('Tops','Tops'),('Trousers','Pantalones'),('Jeans','Vaqueros'),('Jackets','Chaquetas'),
 ('Skirts','Faldas'),('Knitwear','Punto'),('T-shirts','Camisetas'),('Shirts','Camisas'),('Sweatshirts','Sudaderas'),
 ('Sneakers','Zapatillas'),('Formal shoes','Zapatos de vestir'),('Boots','Botas'),('Sandals','Sandalias'),
 ('Bags','Bolsos'),('Belts','Cinturones'),('Hats','Sombreros'),('Watches','Relojes')) t(en, es) where c.name = t.en;
update public.products p set name = t.es, description = 'Descripción de ejemplo.' from (values
 ('Wool Wrap Coat','Abrigo cruzado de lana'),('Bias Midi Dress','Vestido midi al bies'),('Ribbed Knit Sweater','Jersey de canalé'),
 ('Basic T-Shirt','Camiseta básica'),('Straight Jeans','Vaqueros rectos'),('Leather Sneakers','Zapatillas de piel'),
 ('Structured Tote','Bolso estructurado'),('Kids Puffer Jacket','Plumífero infantil'),('Pleated Midi Skirt','Falda midi plisada'),
 ('Wide-Leg Trousers','Pantalón ancho'),('Silk-Touch Blouse','Blusa tacto seda'),('Oxford Shirt','Camisa Oxford'),
 ('Overshirt Jacket','Sobrecamisa'),('Merino Crew Neck','Jersey de merino'),('Heavy Sweatshirt','Sudadera gruesa'),
 ('Kids Cotton Tee','Camiseta infantil'),('Chelsea Boots','Botines Chelsea'),('Leather Belt','Cinturón de piel'),
 ('Felt Hat','Sombrero de fieltro'),('Minimal Watch','Reloj minimalista')) t(en, es) where p.name = t.en;
update public.product_variants v set color = t.es from (values
 ('Black','Negro'),('White','Blanco'),('Camel','Camel'),('Grey','Gris'),('Navy','Azul marino'),('Olive','Oliva')) t(en, es)
 where v.color = t.en and t.en <> t.es;
update public.product_variants set size = 'Talla única' where size = 'One size';
update public.stores set settings = (settings - 'hero' - 'promo' - 'locale') || '{"tagline":"Ropa pensada para cada día."}'::jsonb
 where slug = 'maren' and settings->>'tagline' = 'Considered clothing for every day.';

commit;
