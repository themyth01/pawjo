-- شغّله مرة وحدة بعد 002_design.sql
alter table public.pets add column age_months int check (age_months between 1 and 360);

drop function public.create_pet(text, text, text, text, text, text, text, text, text[], boolean, boolean, boolean);
create function public.create_pet(p_name text, p_type text, p_age text, p_age_months int, p_sex text, p_city text, p_description text,
  p_photo_path text, p_phone text, p_extra_photos text[], p_healthy boolean, p_vaccinated boolean, p_neutered boolean)
returns uuid language plpgsql security invoker set search_path = public as $$
declare new_id uuid;
begin
  insert into pets (name, type, age, age_months, sex, city, description, photo_path, extra_photos, healthy, vaccinated, neutered)
  values (p_name, p_type, p_age, p_age_months, p_sex, p_city, p_description, p_photo_path, p_extra_photos, p_healthy, p_vaccinated, p_neutered)
  returning id into new_id;
  insert into pet_contacts values (new_id, p_phone);
  return new_id;
end $$;

alter table public.places
  add column about text not null default '',
  add column hours text not null default '',
  add column services text[] not null default '{}',
  add column price_from numeric(8,2) check (price_from >= 0);
