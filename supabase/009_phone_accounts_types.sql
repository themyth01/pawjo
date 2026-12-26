-- شغّله مرة وحدة بعد 008_business_listings.sql
alter table public.pets drop constraint pets_type_check;
alter table public.pets add constraint pets_type_check check (type in ('قط','كلب','أرنب','طير','سلحفاة','سمك','هامستر','خيل','غير ذلك'));

-- رقم الدخول هو المرجع، وما بتغير من جدول البيانات (حتى ما حدا يحجز رقم غيره)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, name) values (new.id, coalesce(left(new.raw_user_meta_data ->> 'name', 40), ''));
  insert into profile_private (id, gender, phone) values (new.id,
    case when new.raw_user_meta_data ->> 'gender' in ('ذكر','أنثى') then new.raw_user_meta_data ->> 'gender' else '' end,
    nullif(to_jsonb(new) ->> 'phone', '')); -- من رقم الدخول فقط، مش من بيانات بيبعتها الجهاز
  return new;
end $$;
revoke insert, update, delete on public.profile_private from anon, authenticated;
grant update (gender, city) on public.profile_private to authenticated;
