-- شغّله مرة وحدة بعد 003_filters_places.sql
alter table public.places
  add column lat double precision check (lat between -90 and 90),
  add column lng double precision check (lng between -180 and 180);

-- البلاغات ورسائل الدعم: المستخدم بيبعت، والقراءة من لوحة Supabase فقط
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  pet_id uuid references public.pets on delete set null,
  topic text not null check (char_length(topic) <= 40),
  message text not null check (char_length(message) between 5 and 1000),
  created_at timestamptz not null default now()
);
alter table public.reports enable row level security;
create policy reports_insert on public.reports for insert to authenticated with check (user_id = auth.uid());

-- شريط الإعلانات: الإضافة من لوحة Supabase فقط
create table public.ads (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subtitle text not null default '',
  image_url text not null default '' check (image_url = '' or image_url like 'https://%'),
  link text not null default '' check (link = '' or link like 'https://%' or link like '/%'),
  position int not null default 0,
  active boolean not null default true
);
alter table public.ads enable row level security;
create policy ads_read on public.ads for select using (active);

-- الرسائل: محادثة لكل إعلان بين المهتم وصاحب الإعلان
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  pet_id uuid not null references public.pets on delete cascade,
  sender uuid not null default auth.uid() references auth.users on delete cascade,
  recipient uuid not null references auth.users on delete cascade,
  sender_name text not null default coalesce(left(auth.jwt() -> 'user_metadata' ->> 'name', 40), ''),
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now(),
  read_at timestamptz,
  check (sender <> recipient)
);
create index on public.messages (recipient, created_at);
create index on public.messages (sender, created_at);
alter table public.messages enable row level security;

-- المهتم بيراسل صاحب الإعلان، وصاحب الإعلان بيرد فقط على مين راسله
create function public.can_message(p_pet uuid, p_to uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from pets p where p.id = p_pet and (
    (p.status = 'approved' and p.owner = p_to)
    or (p.owner = auth.uid() and exists (select 1 from messages m where m.pet_id = p_pet and m.sender = p_to and m.recipient = auth.uid()))
  ));
$$;

create policy messages_read on public.messages for select to authenticated using (auth.uid() in (sender, recipient));
create policy messages_insert on public.messages for insert to authenticated
  with check (sender = auth.uid() and read_at is null and public.can_message(pet_id, recipient));
create policy messages_seen on public.messages for update to authenticated using (recipient = auth.uid()) with check (recipient = auth.uid());
revoke update on public.messages from anon, authenticated;
grant update (read_at) on public.messages to authenticated;

alter publication supabase_realtime add table public.messages;
