-- Catalog version: promotions + newsletter, no ordering system. Safe to run more than once.
begin;

drop function if exists public.place_order(uuid, jsonb, jsonb);
drop function if exists public.set_order_status(uuid, text);
drop function if exists public.best_sellers(uuid);
drop function if exists public.current_price(uuid);
drop table if exists public.order_items, public.orders, public.customers;

create table if not exists public.promotions (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores on delete cascade,
  category_id uuid,
  name text not null check (length(trim(name)) > 0),
  percent int not null check (percent between 1 and 90),
  starts_on date not null, ends_on date not null check (ends_on >= starts_on),
  active boolean not null default true,
  foreign key (category_id, store_id) references public.categories (id, store_id) on delete cascade
);
create table if not exists public.subscribers (
  store_id uuid not null references public.stores on delete cascade,
  email text not null check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 200),
  created_at timestamptz not null default now(),
  primary key (store_id, email)
);

alter table public.promotions enable row level security;
alter table public.subscribers enable row level security;
drop policy if exists "public reads promotions" on public.promotions;
drop policy if exists "members write promotions" on public.promotions;
drop policy if exists "anyone subscribes" on public.subscribers;
drop policy if exists "members read subscribers" on public.subscribers;
create policy "public reads promotions" on public.promotions for select using (active or public.is_member(store_id));
create policy "members write promotions" on public.promotions for all using (public.is_member(store_id)) with check (public.is_member(store_id));
create policy "anyone subscribes" on public.subscribers for insert with check (true);
create policy "members read subscribers" on public.subscribers for select using (public.is_member(store_id));

revoke all on public.promotions, public.subscribers from anon, authenticated;
grant select on public.promotions to anon, authenticated;
grant insert, update, delete on public.promotions to authenticated;
grant insert on public.subscribers to anon, authenticated;
grant select on public.subscribers to authenticated;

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
