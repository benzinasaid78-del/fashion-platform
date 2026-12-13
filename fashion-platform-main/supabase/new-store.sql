-- Adds the "create_store" tool. Run once. Only usable from the SQL Editor.
create or replace function public.create_store(p_slug text, p_name text, p_owner_email text) returns text
language plpgsql security invoker set search_path = '' as $$
declare sid uuid; uid uuid; parent uuid; cat record; sub text; i int;
begin
  select id into uid from auth.users where lower(email) = lower(trim(p_owner_email));
  if uid is null then raise exception 'Primero crea el usuario % en Authentication > Users', p_owner_email; end if;
  insert into public.stores (slug, name) values (p_slug, p_name) returning id into sid;
  insert into public.store_members (store_id, user_id) values (sid, uid);
  for cat in select * from (values
    (0,'women','Mujer','Vestidos,Tops,Pantalones,Vaqueros,Chaquetas,Faldas,Punto'),
    (1,'men','Hombre','Camisetas,Camisas,Pantalones,Vaqueros,Chaquetas,Sudaderas,Punto'),
    (2,'kids','Niños','Tops,Pantalones,Chaquetas'),
    (3,'shoes','Calzado','Zapatillas,Zapatos,Botas,Sandalias'),
    (4,'accessories','Accesorios','Bolsos,Cinturones,Sombreros,Relojes')) t(pos, slug, name, subs) order by pos
  loop
    insert into public.categories (store_id, name, slug, position) values (sid, cat.name, cat.slug, cat.pos) returning id into parent;
    i := 0;
    foreach sub in array string_to_array(cat.subs, ',') loop
      insert into public.categories (store_id, parent_id, name, slug, position)
      values (sid, parent, sub, cat.slug || '-' || lower(sub), i);
      i := i + 1;
    end loop;
  end loop;
  return '/s/' || p_slug;
end $$;
revoke execute on function public.create_store(text, text, text) from public, anon, authenticated;
