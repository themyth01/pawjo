-- شغّله مرة وحدة بعد 007_chat_media_areas.sql
-- أصحاب العيادات والمحلات بيضيفوا مكانهم من التطبيق، وبيظهر للناس بعد موافقتك:
--   update places set status = 'approved' where id = '...';
alter table public.places add column status text not null default 'approved' check (status in ('pending','approved'));
alter table public.places add constraint places_lengths check (
  char_length(name) <= 60 and char_length(address) <= 120 and char_length(phone) <= 20 and char_length(hours) <= 80
  and char_length(about) <= 600 and char_length(maps_url) <= 300 and cardinality(services) <= 15
) not valid;

drop policy places_read on public.places;
create policy places_read on public.places for select using (status = 'approved' or owner = auth.uid());
create policy places_insert on public.places for insert to authenticated with check (
  owner = auth.uid() and status = 'pending' and rating_count = 0 and rating_avg is null
  and not exists (select 1 from unnest(photos) x where x not like auth.uid()::text || '/%'));

create function public.limit_pending_places() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'pending' and (select count(*) from places where owner = new.owner and status = 'pending') >= 3 then
    raise exception 'rate_limit';
  end if;
  return new;
end $$;
create trigger places_limit before insert on public.places for each row execute function public.limit_pending_places();

-- حذف الحساب بيحذف أماكن صاحبه كمان
create or replace function public.delete_account() returns void
language sql security definer set search_path = public as $$
  delete from places where owner = auth.uid();
  delete from auth.users where id = auth.uid();
$$;
