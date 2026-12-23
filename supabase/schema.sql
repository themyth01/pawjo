-- شغّله مرة وحدة في Supabase > SQL Editor
create table public.pets (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  type text not null check (type in ('قط','كلب','أرنب','طير','غير ذلك')),
  age text not null check (char_length(age) between 1 and 30),
  sex text not null check (sex in ('ذكر','أنثى')),
  city text not null check (char_length(city) <= 30),
  description text not null default '' check (char_length(description) <= 500),
  photo_path text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);
-- الرقم بجدول لحاله: الزائر ما بقدر يقرأه
create table public.pet_contacts (
  pet_id uuid primary key references public.pets on delete cascade,
  phone text not null check (phone ~ '^9627[789][0-9]{7}$')
);
alter table public.pets enable row level security;
alter table public.pet_contacts enable row level security;

create policy pets_read on public.pets for select using (status = 'approved' or owner = auth.uid());
create policy pets_insert on public.pets for insert to authenticated with check (owner = auth.uid() and status = 'pending');
create policy pets_delete on public.pets for delete to authenticated using (owner = auth.uid());
-- ما في policy للتعديل: الموافقة على الإعلان من لوحة Supabase فقط

create policy contacts_read on public.pet_contacts for select to authenticated
  using (exists (select 1 from public.pets p where p.id = pet_id));
create policy contacts_insert on public.pet_contacts for insert to authenticated
  with check (exists (select 1 from public.pets p where p.id = pet_id and p.owner = auth.uid()));

-- إعلان + رقم بعملية وحدة
create function public.create_pet(p_name text, p_type text, p_age text, p_sex text, p_city text, p_description text, p_photo_path text, p_phone text)
returns uuid language plpgsql security invoker set search_path = public as $$
declare new_id uuid;
begin
  insert into pets (name, type, age, sex, city, description, photo_path)
  values (p_name, p_type, p_age, p_sex, p_city, p_description, p_photo_path) returning id into new_id;
  insert into pet_contacts values (new_id, p_phone);
  return new_id;
end $$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('pet-photos', 'pet-photos', true, 5242880, array['image/jpeg','image/png','image/webp']);
create policy photos_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'pet-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy photos_select_own on storage.objects for select to authenticated
  using (bucket_id = 'pet-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy photos_delete on storage.objects for delete to authenticated
  using (bucket_id = 'pet-photos' and (storage.foldername(name))[1] = auth.uid()::text);
