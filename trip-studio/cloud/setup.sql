-- Trip Studio: accounts and saved trips.
-- Paste all of this into Supabase > SQL Editor and press Run. Safe to run again.

create table if not exists public.trips (
  id          uuid primary key default gen_random_uuid(),
  owner       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 120),
  starts      date,
  ends        date,
  photo_count int  not null default 0 check (photo_count between 0 and 1000),
  cover       int,
  ready       boolean not null default false,          -- true once every preview is uploaded
  data        jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) < 3000000),
  version     int  not null default 1,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists trips_owner_updated on public.trips (owner, updated_at desc);

-- Each person can see and change only their own trips.
alter table public.trips enable row level security;
revoke all on public.trips from anon, authenticated;
grant select, insert, update, delete on public.trips to authenticated;

drop policy if exists "read own trips"   on public.trips;
drop policy if exists "add own trips"    on public.trips;
drop policy if exists "change own trips" on public.trips;
drop policy if exists "delete own trips" on public.trips;
create policy "read own trips"   on public.trips for select to authenticated using (owner = (select auth.uid()));
create policy "add own trips"    on public.trips for insert to authenticated with check (owner = (select auth.uid()));
create policy "change own trips" on public.trips for update to authenticated using (owner = (select auth.uid())) with check (owner = (select auth.uid()));
create policy "delete own trips" on public.trips for delete to authenticated using (owner = (select auth.uid()));

-- The server, not the browser, sets versions and dates, and limits each person to 25 trips.
create or replace function public.trips_guard() returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    perform pg_advisory_xact_lock(hashtextextended(new.owner::text, 0));
    if (select count(*) from public.trips t where t.owner = new.owner) >= 25 then
      raise exception 'trip_limit';
    end if;
    new.version := 1; new.created_at := now();
  else
    new.id := old.id; new.version := old.version + 1; new.created_at := old.created_at;
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists trips_guard on public.trips;
create trigger trips_guard before insert or update on public.trips for each row execute function public.trips_guard();

-- Small photo previews live in a private folder: previews/<person>/<trip>/<number>.jpg
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('previews', 'previews', false, 300000, array['image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = 300000, allowed_mime_types = array['image/jpeg'];

drop policy if exists "read own previews"    on storage.objects;
drop policy if exists "add own previews"     on storage.objects;
drop policy if exists "replace own previews" on storage.objects;
drop policy if exists "delete own previews"  on storage.objects;
create policy "read own previews" on storage.objects for select to authenticated
  using (bucket_id = 'previews' and split_part(name, '/', 1) = (select auth.uid())::text);
create policy "add own previews" on storage.objects for insert to authenticated
  with check (bucket_id = 'previews' and split_part(name, '/', 1) = (select auth.uid())::text
    and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9]{1,3}\.jpg$'
    and split_part(name, '/', 2) in (select t.id::text from public.trips t where t.owner = (select auth.uid())));
create policy "replace own previews" on storage.objects for update to authenticated
  using (bucket_id = 'previews' and split_part(name, '/', 1) = (select auth.uid())::text)
  with check (bucket_id = 'previews' and split_part(name, '/', 1) = (select auth.uid())::text
    and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9]{1,3}\.jpg$'
    and split_part(name, '/', 2) in (select t.id::text from public.trips t where t.owner = (select auth.uid())));
create policy "delete own previews" on storage.objects for delete to authenticated
  using (bucket_id = 'previews' and split_part(name, '/', 1) = (select auth.uid())::text);

-- "Delete my account": removes the signed-in person and, with them, every trip.
create or replace function public.delete_my_account() returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
