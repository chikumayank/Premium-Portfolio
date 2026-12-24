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

-- ===== Full-size photos and videos =====
-- The files live in Cloudflare R2. This table is the record of them, and what the space limit is counted from.
-- Only the website's server can touch it, so nobody can change their own usage.
create table if not exists public.media (
  owner   uuid   not null,
  trip    uuid   not null,
  photo   int    not null check (photo between 0 and 999),
  kind    text   not null check (kind in ('photo', 'video')),
  size    bigint not null check (size > 0),
  type    text   not null,
  name    text   not null,
  ready   boolean not null default false,
  started timestamptz not null default now(),
  primary key (trip, photo, kind)
);
create index if not exists media_owner on public.media (owner);
-- To give someone more room, add a row here (bytes). Everyone else gets 2 GB.
create table if not exists public.storage_limits (owner uuid primary key references auth.users(id) on delete cascade, bytes bigint not null check (bytes >= 0));
alter table public.media enable row level security;
alter table public.storage_limits enable row level security;
revoke all on public.media, public.storage_limits from anon, authenticated;
grant all on public.media, public.storage_limits to service_role;

create or replace function public.media_usage(p_owner uuid) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'used',  coalesce((select sum(size) from public.media where owner = p_owner and (ready or started > now() - interval '7 days')), 0),
    'limit', coalesce((select bytes from public.storage_limits where owner = p_owner), 2000000000))
$$;
create or replace function public.media_start(p_owner uuid, p_trip uuid, p_photo int, p_kind text, p_size bigint, p_type text, p_name text)
returns jsonb language plpgsql set search_path = '' as $$
declare u jsonb; old public.media;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_owner::text, 1));
  if not exists (select 1 from public.trips where id = p_trip and owner = p_owner) then return '{"error":"no_trip"}'; end if;
  select * into old from public.media where trip = p_trip and photo = p_photo and kind = p_kind;
  if old.ready and old.size = p_size then return '{"done":true}'; end if;
  u := public.media_usage(p_owner);
  if (u->>'used')::bigint - coalesce(old.size, 0) + p_size > (u->>'limit')::bigint then return u || '{"error":"quota"}'; end if;
  insert into public.media (owner, trip, photo, kind, size, type, name) values (p_owner, p_trip, p_photo, p_kind, p_size, p_type, p_name)
  on conflict (trip, photo, kind) do update set size = excluded.size, type = excluded.type, name = excluded.name, ready = false, started = now();
  return '{"ok":true}';
end $$;
create or replace function public.media_done(p_owner uuid, p_trip uuid, p_photo int, p_kind text, p_size bigint) returns boolean language plpgsql set search_path = '' as $$
begin
  update public.media m set ready = true where m.owner = p_owner and m.trip = p_trip and m.photo = p_photo and m.kind = p_kind and m.size = p_size
    and exists (select 1 from public.trips t where t.id = p_trip and t.owner = p_owner);
  return found;
end $$;
revoke all on function public.media_usage(uuid), public.media_start(uuid, uuid, int, text, bigint, text, text), public.media_done(uuid, uuid, int, text, bigint) from public, anon, authenticated;
grant execute on function public.media_usage(uuid), public.media_start(uuid, uuid, int, text, bigint, text, text), public.media_done(uuid, uuid, int, text, bigint) to service_role;
grant select on public.trips to service_role;


-- ===== Share links =====
-- One link per trip. Only the website's server can read this table; it hands out a trimmed copy of the trip.
create table if not exists public.shares (
  trip    uuid primary key references public.trips(id) on delete cascade,
  token   text not null unique default replace(replace(rtrim(encode(uuid_send(gen_random_uuid()) || uuid_send(gen_random_uuid()), 'base64'), '='), '+', '-'), '/', '_'),
  places  boolean not null default true,    -- show the map and place names
  full_size boolean not null default false, -- let visitors open and download the original files
  expires timestamptz,                      -- empty = works until it is turned off
  created_at timestamptz not null default now()
);
alter table public.shares enable row level security;
revoke all on public.shares from anon, authenticated;
grant all on public.shares to service_role;

create or replace function public.share_get(p_owner uuid, p_trip uuid) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('token', s.token, 'places', s.places, 'full', s.full_size, 'expires', s.expires)
  from public.shares s join public.trips t on t.id = s.trip
  where s.trip = p_trip and t.owner = p_owner and (s.expires is null or s.expires > now())
$$;
-- p_days: 0 = no end date, null = keep the end date it has. A link that has ended is replaced by a new one.
create or replace function public.share_set(p_owner uuid, p_trip uuid, p_places boolean, p_full boolean, p_days int) returns jsonb language plpgsql set search_path = '' as $$
begin
  if not exists (select 1 from public.trips where id = p_trip and owner = p_owner and ready) then return '{"error":"no_trip"}'; end if;
  delete from public.shares where trip = p_trip and expires <= now();
  insert into public.shares as s (trip, places, full_size, expires)
  values (p_trip, p_places, p_full, case when p_days > 0 then now() + make_interval(days => p_days) end)
  on conflict (trip) do update set places = excluded.places, full_size = excluded.full_size,
    expires = case when p_days is null then s.expires else excluded.expires end;
  return public.share_get(p_owner, p_trip);
end $$;
create or replace function public.share_off(p_owner uuid, p_trip uuid) returns void language sql set search_path = '' as $$
  delete from public.shares s using public.trips t where s.trip = p_trip and t.id = s.trip and t.owner = p_owner
$$;
create or replace function public.share_list(p_owner uuid) returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(s.trip), '[]') from public.shares s join public.trips t on t.id = s.trip
  where t.owner = p_owner and (s.expires is null or s.expires > now())
$$;
-- What the server needs to show a shared trip. p_data = false leaves out the heavy part (used for link previews in chat apps).
create or replace function public.share_open(p_token text, p_data boolean) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('trip', t.id, 'owner', t.owner, 'name', t.name, 'starts', t.starts, 'ends', t.ends, 'cover', t.cover,
    'count', t.photo_count - coalesce(jsonb_array_length(t.data->'removed'), 0), 'removed', coalesce(t.data->'removed', '[]'),
    'places', s.places, 'full', s.full_size, 'data', case when p_data then t.data end)
  from public.shares s join public.trips t on t.id = s.trip
  where s.token = p_token and (s.expires is null or s.expires > now())
$$;
revoke all on function public.share_get(uuid, uuid), public.share_set(uuid, uuid, boolean, boolean, int), public.share_off(uuid, uuid), public.share_list(uuid), public.share_open(text, boolean) from public, anon, authenticated;
grant execute on function public.share_get(uuid, uuid), public.share_set(uuid, uuid, boolean, boolean, int), public.share_off(uuid, uuid), public.share_list(uuid), public.share_open(text, boolean) to service_role;
