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
  photo   int    not null,
  kind    text   not null check (kind in ('photo', 'video')),
  size    bigint not null check (size > 0),
  type    text   not null,
  name    text   not null,
  ready   boolean not null default false,
  started timestamptz not null default now(),
  primary key (trip, photo, kind)
);
alter table public.media drop constraint if exists media_photo_check;
alter table public.media add constraint media_photo_check check (photo between 0 and 99999);   -- 1000 and up are photos added by the group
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
alter table public.shares add column if not exists adds boolean not null default false;   -- let people with the link add photos and hearts
alter table public.shares enable row level security;
revoke all on public.shares from anon, authenticated;
grant all on public.shares to service_role;

create or replace function public.share_get(p_owner uuid, p_trip uuid) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('token', s.token, 'places', s.places, 'full', s.full_size, 'adds', s.adds, 'expires', s.expires)
  from public.shares s join public.trips t on t.id = s.trip
  where s.trip = p_trip and t.owner = p_owner and (s.expires is null or s.expires > now())
$$;
-- p_days: 0 = no end date, null = keep the end date it has. A link that has ended is replaced by a new one.
drop function if exists public.share_set(uuid, uuid, boolean, boolean, int);
create or replace function public.share_set(p_owner uuid, p_trip uuid, p_places boolean, p_full boolean, p_adds boolean, p_days int) returns jsonb language plpgsql set search_path = '' as $$
begin
  if not exists (select 1 from public.trips where id = p_trip and owner = p_owner and ready) then return '{"error":"no_trip"}'; end if;
  delete from public.shares where trip = p_trip and expires <= now();
  insert into public.shares as s (trip, places, full_size, adds, expires)
  values (p_trip, p_places, p_full, p_adds, case when p_days > 0 then now() + make_interval(days => p_days) end)
  on conflict (trip) do update set places = excluded.places, full_size = excluded.full_size, adds = excluded.adds,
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
-- ===== Group trips =====
-- People who add photos through the link have no account. Each gets a secret key, kept in their browser; only its fingerprint is stored here.
create table if not exists public.members (
  id     uuid primary key default gen_random_uuid(),
  trip   uuid not null references public.trips(id) on delete cascade,
  name   text not null check (char_length(name) between 1 and 24),
  hash   text,                                 -- empty for the owner, who signs in instead
  score  int  not null default 0 check (score between 0 and 6),
  joined timestamptz not null default now()
);
create unique index if not exists members_owner on public.members (trip) where hash is null;
create index if not exists members_trip on public.members (trip);
create table if not exists public.group_photos (
  trip   uuid not null references public.trips(id) on delete cascade,
  photo  int  not null check (photo between 1000 and 99999),
  member uuid not null references public.members(id) on delete cascade,
  meta   jsonb not null check (octet_length(meta::text) < 4000),
  ready  boolean not null default false,
  added  timestamptz not null default now(),
  primary key (trip, photo)
);
create index if not exists group_photos_member on public.group_photos (member);
create table if not exists public.hearts (
  trip   uuid not null references public.trips(id) on delete cascade,
  photo  int  not null,
  member uuid not null references public.members(id) on delete cascade,
  at     timestamptz not null default now(),
  primary key (trip, photo, member)
);
create index if not exists hearts_member on public.hearts (member);
create table if not exists public.group_counts (trip uuid primary key references public.trips(id) on delete cascade, next int not null default 1000);
alter table public.members enable row level security;
alter table public.group_photos enable row level security;
alter table public.hearts enable row level security;
alter table public.group_counts enable row level security;
revoke all on public.members, public.group_photos, public.hearts, public.group_counts from anon, authenticated;
grant all on public.members, public.group_photos, public.hearts, public.group_counts to service_role;

-- The owner's own seat in the group. Null if the trip is not theirs. An empty name keeps the one it has.
create or replace function public.group_host(p_owner uuid, p_trip uuid, p_name text) returns uuid language plpgsql set search_path = '' as $$
declare r uuid;
begin
  if not exists (select 1 from public.trips where id = p_trip and owner = p_owner) then return null; end if;
  insert into public.members as m (trip, name) values (p_trip, coalesce(p_name, 'Host')) on conflict (trip) where hash is null
    do update set name = coalesce(p_name, m.name) returning m.id into r;
  return r;
end $$;
create or replace function public.group_join(p_trip uuid, p_name text, p_hash text) returns jsonb language plpgsql set search_path = '' as $$
declare r uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_trip::text, 2));
  if p_hash is null or not exists (select 1 from public.shares s where s.trip = p_trip and s.adds and (s.expires is null or s.expires > now())) then return '{"error":"closed"}'; end if;
  if (select count(*) from public.members where trip = p_trip) >= 60 then return '{"error":"group_full"}'; end if;
  if exists (select 1 from public.members where trip = p_trip and lower(name) = lower(p_name)) then return '{"error":"name_taken"}'; end if;
  insert into public.members (trip, name, hash) values (p_trip, p_name, p_hash) returning id into r;
  return jsonb_build_object('id', r);
end $$;
create or replace function public.group_seat(p_trip uuid, p_hash text) returns uuid language sql stable set search_path = '' as $$
  select id from public.members where trip = p_trip and hash = p_hash
$$;
create or replace function public.group_list(p_trip uuid) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'adds', exists (select 1 from public.shares s where s.trip = p_trip and s.adds and (s.expires is null or s.expires > now())),
    'removed', coalesce((select t.data->'removed' from public.trips t where t.id = p_trip), '[]'),
    'people', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'name', m.name, 'score', m.score, 'host', m.hash is null) order by m.joined) from public.members m where m.trip = p_trip), '[]'),
    'photos', coalesce((select jsonb_agg(jsonb_build_array(g.photo, g.member, floor(extract(epoch from g.added) * 1000)) order by g.photo) from public.group_photos g where g.trip = p_trip and g.ready), '[]'),
    'hearts', coalesce((select jsonb_agg(jsonb_build_array(h.photo, h.member, floor(extract(epoch from h.at) * 1000)) order by h.at) from public.hearts h where h.trip = p_trip), '[]'))
$$;
-- Gives a new photo its number. Numbers are never used twice.
create or replace function public.group_add(p_trip uuid, p_member uuid, p_meta jsonb) returns jsonb language plpgsql set search_path = '' as $$
declare n int;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_trip::text, 2));
  if not exists (select 1 from public.members where id = p_member and trip = p_trip) then return '{"error":"closed"}'; end if;
  if (select count(*) from public.group_photos where trip = p_trip and member = p_member and (ready or added > now() - interval '1 day')) >= 300 then return '{"error":"person_full"}'; end if;
  if (select count(*) from public.group_photos where trip = p_trip and (ready or added > now() - interval '1 day')) >= 1500 then return '{"error":"trip_full"}'; end if;
  insert into public.group_counts as c (trip, next) values (p_trip, 1001) on conflict (trip) do update set next = c.next + 1 returning next - 1 into n;
  insert into public.group_photos (trip, photo, member, meta) values (p_trip, n, p_member, p_meta);
  return jsonb_build_object('photo', n);
end $$;
create or replace function public.group_love(p_trip uuid, p_member uuid, p_photo int, p_on boolean) returns boolean language plpgsql set search_path = '' as $$
begin
  if not p_on then delete from public.hearts where trip = p_trip and member = p_member and photo = p_photo; return true; end if;
  if not exists (select 1 from public.trips where id = p_trip and p_photo between 0 and photo_count - 1)
    and not exists (select 1 from public.group_photos where trip = p_trip and photo = p_photo and ready) then return false; end if;
  insert into public.hearts (trip, photo, member) values (p_trip, p_photo, p_member) on conflict do nothing;
  return true;
end $$;
-- Removes one photo (p_member = null means the owner is asking, who may remove any), and says whether it was there.
create or replace function public.group_drop(p_trip uuid, p_photo int, p_member uuid) returns boolean language plpgsql set search_path = '' as $$
begin
  delete from public.group_photos where trip = p_trip and photo = p_photo and (p_member is null or member = p_member);
  if not found then return false; end if;
  delete from public.hearts where trip = p_trip and photo = p_photo;
  return true;
end $$;
do $$ declare f text; begin
  foreach f in array array['group_host(uuid, uuid, text)', 'group_join(uuid, text, text)', 'group_seat(uuid, text)', 'group_list(uuid)', 'group_add(uuid, uuid, jsonb)', 'group_love(uuid, uuid, int, boolean)', 'group_drop(uuid, int, uuid)'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;

-- What the server needs to show a shared trip. p_data = false leaves out the heavy part (used for link previews in chat apps).
create or replace function public.share_open(p_token text, p_data boolean) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('trip', t.id, 'owner', t.owner, 'name', t.name, 'starts', t.starts, 'ends', t.ends, 'cover', t.cover,
    'count', t.photo_count + (select count(*) from public.group_photos g where g.trip = t.id and g.ready)
      - (select count(*) from jsonb_array_elements_text(coalesce(t.data->'removed', '[]')) r where r::int < 1000 or exists (select 1 from public.group_photos g where g.trip = t.id and g.photo = r::int and g.ready)), 'removed', coalesce(t.data->'removed', '[]'),
    'places', s.places, 'full', s.full_size, 'adds', s.adds, 'data', case when p_data then t.data end)
  from public.shares s join public.trips t on t.id = s.trip
  where s.token = p_token and (s.expires is null or s.expires > now())
$$;
revoke all on function public.share_get(uuid, uuid), public.share_set(uuid, uuid, boolean, boolean, boolean, int), public.share_off(uuid, uuid), public.share_list(uuid), public.share_open(text, boolean) from public, anon, authenticated;
grant execute on function public.share_get(uuid, uuid), public.share_set(uuid, uuid, boolean, boolean, boolean, int), public.share_off(uuid, uuid), public.share_list(uuid), public.share_open(text, boolean) to service_role;
