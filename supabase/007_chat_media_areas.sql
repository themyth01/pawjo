-- شغّله مرة وحدة بعد 006_profiles_media.sql
alter table public.pets add column area text not null default '' check (char_length(area) <= 40);
alter table public.places add column area text not null default '' check (char_length(area) <= 40);

-- صور وفيديو بالرسائل: تخزين خاص، ما بشوفه غير طرفي المحادثة
alter table public.messages add column media text check (char_length(media) <= 200);
alter table public.messages drop constraint messages_body_check;
alter table public.messages add constraint messages_body_check
  check (char_length(body) <= 1000 and (char_length(btrim(body)) > 0 or media is not null));
drop policy messages_insert on public.messages;
create policy messages_insert on public.messages for insert to authenticated
  with check (sender = auth.uid() and read_at is null and public.can_message(pet_id, recipient)
    and (media is null or media like auth.uid()::text || '/%'));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('chat-media', 'chat-media', false, 20971520, array['image/jpeg','image/png','image/webp','video/mp4','video/quicktime']);
create policy chat_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'chat-media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy chat_read on storage.objects for select to authenticated
  using (bucket_id = 'chat-media' and ((storage.foldername(name))[1] = auth.uid()::text
    or exists (select 1 from public.messages m where m.media = objects.name and m.recipient = auth.uid())));
create policy chat_delete on storage.objects for delete to authenticated
  using (bucket_id = 'chat-media' and (storage.foldername(name))[1] = auth.uid()::text);

drop function public.create_pet(text, text, text, int, text, text, text, text, text, text[], boolean, boolean, boolean, text[], text);
create function public.create_pet(p_name text, p_type text, p_age text, p_age_months int, p_sex text, p_city text, p_description text,
  p_photo_path text, p_phone text, p_extra_photos text[], p_healthy boolean, p_vaccinated boolean, p_neutered boolean,
  p_conditions text[], p_notes text, p_area text)
returns uuid language plpgsql security invoker set search_path = public as $$
declare new_id uuid;
begin
  insert into pets (name, type, age, age_months, sex, city, area, description, photo_path, extra_photos, healthy, vaccinated, neutered, health_conditions, health_notes)
  values (p_name, p_type, p_age, p_age_months, p_sex, p_city, p_area, p_description, p_photo_path, p_extra_photos, p_healthy, p_vaccinated, p_neutered, p_conditions, p_notes)
  returning id into new_id;
  insert into pet_contacts values (new_id, p_phone);
  return new_id;
end $$;
