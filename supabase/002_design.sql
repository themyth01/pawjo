-- شغّله مرة وحدة بعد schema.sql
alter table public.pets
  add column healthy boolean not null default false,
  add column vaccinated boolean not null default false,
  add column neutered boolean not null default false,
  add column extra_photos text[] not null default '{}' check (cardinality(extra_photos) <= 4);

drop function public.create_pet(text, text, text, text, text, text, text, text);
create function public.create_pet(p_name text, p_type text, p_age text, p_sex text, p_city text, p_description text, p_photo_path text, p_phone text,
  p_extra_photos text[], p_healthy boolean, p_vaccinated boolean, p_neutered boolean)
returns uuid language plpgsql security invoker set search_path = public as $$
declare new_id uuid;
begin
  insert into pets (name, type, age, sex, city, description, photo_path, extra_photos, healthy, vaccinated, neutered)
  values (p_name, p_type, p_age, p_sex, p_city, p_description, p_photo_path, p_extra_photos, p_healthy, p_vaccinated, p_neutered) returning id into new_id;
  insert into pet_contacts values (new_id, p_phone);
  return new_id;
end $$;

-- المحلات والعيادات: الإضافة من لوحة Supabase فقط
create table public.places (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('shop','clinic')),
  name text not null,
  city text not null,
  address text not null default '',
  phone text not null default '',
  maps_url text not null default '' check (maps_url = '' or maps_url like 'https://%')
);
alter table public.places enable row level security;
create policy places_read on public.places for select using (true);
