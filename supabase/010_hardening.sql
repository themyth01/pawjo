-- شغّله مرة وحدة بعد 009_phone_accounts_types.sql

-- 1) الإعلان ما بقدر يشاور على ملفات غير صاحبه، وحدود لطول كل حقل
drop policy pets_insert on public.pets;
create policy pets_insert on public.pets for insert to authenticated with check (
  owner = auth.uid() and status = 'pending' and not archived
  and (photo_path is null or photo_path like auth.uid()::text || '/%')
  and not exists (select 1 from unnest(extra_photos) x where x not like auth.uid()::text || '/%'));
alter table public.pets add constraint pets_sizes check (
  char_length(coalesce(photo_path, '')) <= 200 and char_length(array_to_string(extra_photos, '')) <= 1000
  and char_length(array_to_string(health_conditions, '')) <= 300) not valid;

alter table public.places add constraint places_sizes check (
  char_length(city) <= 30 and char_length(array_to_string(services, '')) <= 400
  and char_length(array_to_string(photos, '')) <= 1600) not valid;
drop policy places_insert on public.places;
create policy places_insert on public.places for insert to authenticated with check (
  owner = auth.uid() and status = 'pending' and rating_count = 0 and rating_avg is null
  and phone ~ '^\+?[0-9]{8,14}$'
  and not exists (select 1 from unnest(photos) x where x not like auth.uid()::text || '/%'));

-- 2) اسم المرسل من حسابه، مش من الجهاز (ما حدا ينتحل «إدارة التطبيق» برسالة)
create function public.set_sender_name() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.sender_name := coalesce((select name from profiles where id = new.sender), '');
  return new;
end $$;
create trigger messages_sender_name before insert on public.messages for each row execute function public.set_sender_name();

-- 3) التقييم: ما حدا يقيّم مكانه أو مكاناً غير منشور، والمعدّل بينحسب للطرفين لو تغيّر الهدف
drop policy place_ratings_insert on public.place_ratings;
drop policy place_ratings_update on public.place_ratings;
create policy place_ratings_insert on public.place_ratings for insert to authenticated with check (
  rater = auth.uid() and exists (select 1 from public.places p where p.id = target and p.status = 'approved' and p.owner is distinct from auth.uid()));
create policy place_ratings_update on public.place_ratings for update to authenticated using (rater = auth.uid()) with check (
  rater = auth.uid() and exists (select 1 from public.places p where p.id = target and p.status = 'approved' and p.owner is distinct from auth.uid()));
create or replace function public.refresh_rating() returns trigger
language plpgsql security definer set search_path = public as $$
declare t uuid;
begin
  foreach t in array array_remove(array[case when tg_op <> 'DELETE' then new.target end, case when tg_op <> 'INSERT' then old.target end], null) loop
    if tg_table_name = 'ratings' then
      update profiles set (rating_avg, rating_count) = (select avg(stars), count(*) from ratings where target = t) where id = t;
    else
      update places set (rating_avg, rating_count) = (select avg(stars), count(*) from place_ratings where target = t) where id = t;
    end if;
  end loop;
  return null;
end $$;

-- 4) الحدود ما بتنكسر بطلبات بنفس اللحظة (قفل لكل مستخدم)
create or replace function public.rate_limit() returns trigger
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  perform pg_advisory_xact_lock(hashtext(tg_table_name || coalesce(auth.uid()::text, '')));
  if tg_table_name = 'messages' then
    select count(*) into n from messages where sender = new.sender and created_at > now() - interval '1 minute';
    if n >= 30 then raise exception 'rate_limit'; end if;
  elsif tg_table_name = 'pets' then
    select count(*) into n from pets where owner = new.owner and created_at > now() - interval '1 day';
    if n >= 10 then raise exception 'rate_limit'; end if;
  else
    select count(*) into n from reports where user_id = new.user_id and created_at > now() - interval '1 day';
    if n >= 10 then raise exception 'rate_limit'; end if;
  end if;
  new.created_at := now();
  return new;
end $$;

create or replace function public.get_contact(p_pet uuid) returns text
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not exists (select 1 from pets where id = p_pet and ((status = 'approved' and not archived) or owner = auth.uid())) then
    return null;
  end if;
  perform pg_advisory_xact_lock(hashtext('contact' || auth.uid()::text));
  if not exists (select 1 from contact_views where user_id = auth.uid() and pet_id = p_pet) then
    if (select count(*) from contact_views where user_id = auth.uid() and at > now() - interval '1 day') >= 20 then
      raise exception 'rate_limit';
    end if;
    insert into contact_views (user_id, pet_id) values (auth.uid(), p_pet) on conflict do nothing;
  end if;
  return (select phone from pet_contacts where pet_id = p_pet);
end $$;

-- 5) حد للرفع: 80 ملف باليوم لكل حساب، حتى ما حدا يعبّي التخزين
create function public.uploads_today() returns bigint
language sql security definer stable set search_path = public as $$
  select count(*) from storage.objects
  where bucket_id in ('pet-photos', 'chat-media') and name like auth.uid()::text || '/%' and created_at > now() - interval '1 day';
$$;
revoke execute on function public.uploads_today() from public, anon;
grant execute on function public.uploads_today() to authenticated;
drop policy photos_insert on storage.objects;
create policy photos_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'pet-photos' and (storage.foldername(name))[1] = auth.uid()::text and public.uploads_today() < 80);
drop policy chat_insert on storage.objects;
create policy chat_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'chat-media' and (storage.foldername(name))[1] = auth.uid()::text and public.uploads_today() < 80);

-- 6) فهارس للضغط العالي
create index on public.pets (created_at desc);
create index on public.messages (pet_id);
create index on public.messages (media) where media is not null;
create index on public.contact_views (pet_id);
create index on public.reports (user_id, created_at);
create index on public.places (owner);
create index on public.ratings (target);
create index on public.place_ratings (target);
