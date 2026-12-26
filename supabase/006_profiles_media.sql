-- شغّله مرة وحدة بعد 005_security.sql
-- الملف العام (يراه الجميع) والبيانات الخاصة (يراها صاحبها فقط)
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null default '' check (char_length(name) <= 40),
  created_at timestamptz not null default now(),
  rating_avg numeric(3,2),
  rating_count int not null default 0
);
create table public.profile_private (
  id uuid primary key references public.profiles on delete cascade,
  gender text not null default '' check (gender in ('','ذكر','أنثى')),
  city text not null default '' check (char_length(city) <= 30),
  phone text unique check (phone ~ '^9627[789][0-9]{7}$')
);
alter table public.profiles enable row level security;
alter table public.profile_private enable row level security;
create policy profiles_read on public.profiles for select using (true);
create policy profiles_update on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (name) on public.profiles to authenticated;
create policy private_own on public.profile_private for all to authenticated using (id = auth.uid()) with check (id = auth.uid());

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, name) values (new.id, coalesce(left(new.raw_user_meta_data ->> 'name', 40), ''));
  -- رقم مستخدم من قبل يُفشل إنشاء الحساب: رقم واحد لكل حساب
  insert into profile_private (id, gender, phone) values (new.id,
    case when new.raw_user_meta_data ->> 'gender' in ('ذكر','أنثى') then new.raw_user_meta_data ->> 'gender' else '' end,
    nullif(new.raw_user_meta_data ->> 'phone', ''));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
insert into public.profiles (id, name, created_at)
  select id, coalesce(left(raw_user_meta_data ->> 'name', 40), ''), coalesce(created_at, now()) from auth.users;
insert into public.profile_private (id) select id from public.profiles;

-- تقييم المعلن: فقط لمن تبادل معه الرسائل من الطرفين
create table public.ratings (
  rater uuid not null default auth.uid() references auth.users on delete cascade,
  target uuid not null references public.profiles on delete cascade,
  stars int not null check (stars between 1 and 5),
  primary key (rater, target),
  check (rater <> target)
);
create function public.can_rate(p_target uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from messages where sender = auth.uid() and recipient = p_target)
     and exists (select 1 from messages where sender = p_target and recipient = auth.uid());
$$;
alter table public.ratings enable row level security;
create policy ratings_read on public.ratings for select to authenticated using (rater = auth.uid());
create policy ratings_insert on public.ratings for insert to authenticated with check (rater = auth.uid() and public.can_rate(target));
create policy ratings_update on public.ratings for update to authenticated using (rater = auth.uid()) with check (rater = auth.uid() and public.can_rate(target));

-- الأماكن: أنواع جديدة، صور، مالك، وتقييم (تقييم واحد لكل حساب)
alter table public.places drop constraint places_kind_check;
alter table public.places
  add constraint places_kind_check check (kind in ('shop','clinic','training','service')),
  add column photos text[] not null default '{}' check (cardinality(photos) <= 8),
  add column owner uuid references auth.users on delete set null,
  add column rating_avg numeric(3,2),
  add column rating_count int not null default 0;
create table public.place_ratings (
  rater uuid not null default auth.uid() references auth.users on delete cascade,
  target uuid not null references public.places on delete cascade,
  stars int not null check (stars between 1 and 5),
  primary key (rater, target)
);
alter table public.place_ratings enable row level security;
create policy place_ratings_read on public.place_ratings for select to authenticated using (rater = auth.uid());
create policy place_ratings_insert on public.place_ratings for insert to authenticated with check (rater = auth.uid());
create policy place_ratings_update on public.place_ratings for update to authenticated using (rater = auth.uid()) with check (rater = auth.uid());

create function public.refresh_rating() returns trigger
language plpgsql security definer set search_path = public as $$
declare t uuid := coalesce(new.target, old.target);
begin
  if tg_table_name = 'ratings' then
    update profiles set (rating_avg, rating_count) = (select avg(stars), count(*) from ratings where target = t) where id = t;
  else
    update places set (rating_avg, rating_count) = (select avg(stars), count(*) from place_ratings where target = t) where id = t;
  end if;
  return null;
end $$;
create trigger ratings_refresh after insert or update or delete on public.ratings for each row execute function public.refresh_rating();
create trigger place_ratings_refresh after insert or update or delete on public.place_ratings for each row execute function public.refresh_rating();

create function public.set_place_photos(p_id uuid, p_photos text[]) returns void
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from unnest(p_photos) x where x not like auth.uid()::text || '/%'
             and not x = any (select unnest(photos) from places where id = p_id)) then
    raise exception 'bad_path';
  end if;
  update places set photos = p_photos where id = p_id and owner = auth.uid();
  if not found then raise exception 'not_owner'; end if;
end $$;
revoke execute on function public.set_place_photos(uuid, text[]) from public, anon;
grant execute on function public.set_place_photos(uuid, text[]) to authenticated;

-- الإعلانات: حالة صحية، أرشيف، وعدد وسائط أكبر
alter table public.pets drop constraint pets_extra_photos_check;
alter table public.pets
  add constraint pets_extra_photos_check check (cardinality(extra_photos) <= 5),
  add column health_conditions text[] not null default '{}' check (cardinality(health_conditions) <= 10),
  add column health_notes text not null default '' check (char_length(health_notes) <= 300),
  add column archived boolean not null default false;
drop policy pets_read on public.pets;
create policy pets_read on public.pets for select using ((status = 'approved' and not archived) or owner = auth.uid());

create function public.set_archived(p_id uuid, p_archived boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  update pets set archived = p_archived where id = p_id and owner = auth.uid();
  if not found then raise exception 'not_owner'; end if;
end $$;
revoke execute on function public.set_archived(uuid, boolean) from public, anon;
grant execute on function public.set_archived(uuid, boolean) to authenticated;

create or replace function public.can_message(p_pet uuid, p_to uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from pets p where p.id = p_pet and (
    (p.status = 'approved' and not p.archived and p.owner = p_to)
    or (p.owner = auth.uid() and exists (select 1 from messages m where m.pet_id = p_pet and m.sender = p_to and m.recipient = auth.uid()))
  ));
$$;

create or replace function public.get_contact(p_pet uuid) returns text
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not exists (select 1 from pets where id = p_pet and ((status = 'approved' and not archived) or owner = auth.uid())) then
    return null;
  end if;
  if not exists (select 1 from contact_views where user_id = auth.uid() and pet_id = p_pet) then
    if (select count(*) from contact_views where user_id = auth.uid() and at > now() - interval '1 day') >= 20 then
      raise exception 'rate_limit';
    end if;
    insert into contact_views (user_id, pet_id) values (auth.uid(), p_pet) on conflict do nothing;
  end if;
  return (select phone from pet_contacts where pet_id = p_pet);
end $$;

drop function public.create_pet(text, text, text, int, text, text, text, text, text, text[], boolean, boolean, boolean);
create function public.create_pet(p_name text, p_type text, p_age text, p_age_months int, p_sex text, p_city text, p_description text,
  p_photo_path text, p_phone text, p_extra_photos text[], p_healthy boolean, p_vaccinated boolean, p_neutered boolean,
  p_conditions text[], p_notes text)
returns uuid language plpgsql security invoker set search_path = public as $$
declare new_id uuid;
begin
  insert into pets (name, type, age, age_months, sex, city, description, photo_path, extra_photos, healthy, vaccinated, neutered, health_conditions, health_notes)
  values (p_name, p_type, p_age, p_age_months, p_sex, p_city, p_description, p_photo_path, p_extra_photos, p_healthy, p_vaccinated, p_neutered, p_conditions, p_notes)
  returning id into new_id;
  insert into pet_contacts values (new_id, p_phone);
  return new_id;
end $$;

update storage.buckets set file_size_limit = 20971520,
  allowed_mime_types = array['image/jpeg','image/png','image/webp','video/mp4','video/quicktime'] where id = 'pet-photos';

alter table public.reports add column reported_user uuid references auth.users on delete set null;

-- حذف الحساب من داخل التطبيق (شرط المتاجر)
create function public.delete_account() returns void
language sql security definer set search_path = public as $$ delete from auth.users where id = auth.uid(); $$;
revoke execute on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;
