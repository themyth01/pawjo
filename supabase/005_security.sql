-- شغّله مرة وحدة بعد 004_messages_support.sql
create index on public.pets (status, created_at desc);
create index on public.pets (owner, created_at);

alter table public.ads
  add column notify boolean not null default false,
  add column created_at timestamptz not null default now();

-- أرقام التواصل: ما عاد حدا يقدر يسحبها كلها. رقم واحد لكل طلب، و20 إعلان باليوم
drop policy contacts_read on public.pet_contacts;
create policy contacts_own on public.pet_contacts for select to authenticated
  using (exists (select 1 from public.pets p where p.id = pet_id and p.owner = auth.uid()));
create table public.contact_views (
  user_id uuid not null references auth.users on delete cascade,
  pet_id uuid not null references public.pets on delete cascade,
  at timestamptz not null default now(),
  primary key (user_id, pet_id)
);
alter table public.contact_views enable row level security;

create function public.get_contact(p_pet uuid) returns text
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not exists (select 1 from pets where id = p_pet and (status = 'approved' or owner = auth.uid())) then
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
revoke execute on function public.get_contact(uuid) from public, anon;
grant execute on function public.get_contact(uuid) to authenticated;

-- حدود ضد الإغراق: رسائل 30 بالدقيقة، إعلانات 10 باليوم، بلاغات 10 باليوم
create function public.rate_limit() returns trigger
language plpgsql security definer set search_path = public as $$
declare n int;
begin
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
  new.created_at := now(); -- ما بنقبل تاريخ من الجهاز
  return new;
end $$;
create trigger messages_limit before insert on public.messages for each row execute function public.rate_limit();
create trigger pets_limit before insert on public.pets for each row execute function public.rate_limit();
create trigger reports_limit before insert on public.reports for each row execute function public.rate_limit();
