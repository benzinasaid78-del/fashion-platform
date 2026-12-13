-- Run AFTER creating your user in Authentication > Users.
-- Replace the email below with that user's email.
insert into public.store_members (store_id, user_id, role)
select s.id, u.id, 'owner'
from public.stores s, auth.users u
where s.slug = 'maren' and u.email = 'YOUR_EMAIL_HERE'
on conflict do nothing;

-- Must show 1 or more. 0 means the email does not match.
select count(*) as owners from public.store_members;
