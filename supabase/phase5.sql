-- Phase 5: zoom of each photo (also keeps colour photos from phase 4). Safe to run more than once.
alter table public.products add column if not exists color_images jsonb not null default '{}';
alter table public.products add column if not exists image_zoom jsonb not null default '{}';

create or replace function public.save_product(p_store uuid, p_id uuid, p jsonb, p_variants jsonb) returns uuid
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
    images = array(select jsonb_array_elements_text(p->'images')),
    color_images = coalesce(p->'color_images', '{}'::jsonb),
    image_zoom = coalesce(p->'image_zoom', '{}'::jsonb)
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
