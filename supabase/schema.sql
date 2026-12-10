-- Animelog database. Paste this whole file into Supabase → SQL Editor → Run.
-- Anime details (titles, posters, trailers) come from AniList at request time.
-- Rows below keep a copy of each anime's title and poster URL so feeds and
-- profiles render without asking AniList again.

create extension if not exists "pgcrypto";

-- ---------- profiles ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  handle text unique not null check (handle ~ '^[a-z0-9_]{3,20}$'),
  name text not null default '',
  bio text not null default '' check (char_length(bio) <= 300),
  avatar_url text,
  favs jsonb not null default '[]'::jsonb,           -- up to 4: [{id,title,cover}]
  created_at timestamptz not null default now()
);

-- ---------- per-anime state (watched / liked / watchlist / rating) ----------
create table if not exists public.anime_status (
  user_id uuid not null references public.profiles(id) on delete cascade,
  anime_id int not null,
  title text not null,
  cover text,
  watched boolean not null default false,
  liked boolean not null default false,
  watchlist boolean not null default false,
  rating smallint check (rating between 1 and 10), -- half stars: 1 = ½★, 10 = ★★★★★
  updated_at timestamptz not null default now(),
  primary key (user_id, anime_id)
);
create index if not exists anime_status_anime on public.anime_status(anime_id);

-- ---------- diary entries / reviews ----------
create table if not exists public.logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  anime_id int not null,
  title text not null,
  cover text,
  watched_on date not null default current_date,
  rating smallint check (rating between 1 and 10),
  liked boolean not null default false,
  rewatch boolean not null default false,
  review text check (char_length(review) <= 8000),
  spoiler boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists logs_user on public.logs(user_id, watched_on desc);
create index if not exists logs_anime on public.logs(anime_id, created_at desc);
create index if not exists logs_recent on public.logs(created_at desc);

create table if not exists public.review_likes (
  user_id uuid not null references public.profiles(id) on delete cascade,
  log_id uuid not null references public.logs(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, log_id)
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  log_id uuid not null references public.logs(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists comments_log on public.comments(log_id, created_at);

-- ---------- lists ----------
create table if not exists public.lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  description text not null default '',
  ranked boolean not null default false,
  public boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists lists_user on public.lists(user_id);

create table if not exists public.list_items (
  list_id uuid not null references public.lists(id) on delete cascade,
  anime_id int not null,
  title text not null,
  cover text,
  position int not null default 0,
  primary key (list_id, anime_id)
);

create table if not exists public.list_likes (
  user_id uuid not null references public.profiles(id) on delete cascade,
  list_id uuid not null references public.lists(id) on delete cascade,
  primary key (user_id, list_id)
);

-- ---------- follows ----------
create table if not exists public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  following_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);

-- ---------- new user → profile ----------
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  base text;
  h text;
  n int := 0;
begin
  base := lower(regexp_replace(coalesce(
            new.raw_user_meta_data->>'preferred_username',
            split_part(new.email, '@', 1), 'fan'), '[^a-zA-Z0-9_]', '', 'g'));
  if char_length(base) < 3 then base := base || 'fan'; end if;
  base := left(base, 15);
  h := base;
  while exists (select 1 from public.profiles where handle = h) loop
    n := n + 1;
    h := base || n::text;
  end loop;
  insert into public.profiles (id, handle, name, avatar_url)
  values (new.id, h,
          coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', h),
          new.raw_user_meta_data->>'avatar_url');
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- row level security: everyone reads, you write your own ----------
alter table public.profiles enable row level security;
alter table public.anime_status enable row level security;
alter table public.logs enable row level security;
alter table public.review_likes enable row level security;
alter table public.comments enable row level security;
alter table public.lists enable row level security;
alter table public.list_items enable row level security;
alter table public.list_likes enable row level security;
alter table public.follows enable row level security;

do $$ begin
  -- profiles
  drop policy if exists "read" on public.profiles;
  create policy "read" on public.profiles for select using (true);
  drop policy if exists "own" on public.profiles;
  create policy "own" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
end $$;

do $$
declare t text;
begin
  foreach t in array array['anime_status','logs','review_likes','comments','list_likes'] loop
    execute format('drop policy if exists "read" on public.%I', t);
    execute format('create policy "read" on public.%I for select using (true)', t);
    execute format('drop policy if exists "own" on public.%I', t);
    execute format('create policy "own" on public.%I for all using (auth.uid() = user_id) with check (auth.uid() = user_id)', t);
  end loop;
end $$;

drop policy if exists "read" on public.lists;
create policy "read" on public.lists for select using (public or auth.uid() = user_id);
drop policy if exists "own" on public.lists;
create policy "own" on public.lists for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "read" on public.list_items;
create policy "read" on public.list_items for select using (
  exists (select 1 from public.lists l where l.id = list_id and (l.public or l.user_id = auth.uid())));
drop policy if exists "own" on public.list_items;
create policy "own" on public.list_items for all using (
  exists (select 1 from public.lists l where l.id = list_id and l.user_id = auth.uid()))
  with check (exists (select 1 from public.lists l where l.id = list_id and l.user_id = auth.uid()));

drop policy if exists "read" on public.follows;
create policy "read" on public.follows for select using (true);
drop policy if exists "own" on public.follows;
create policy "own" on public.follows for all using (auth.uid() = follower_id) with check (auth.uid() = follower_id);

-- =====================================================================
-- Hardening (safe to re-run)
-- =====================================================================

-- Field limits and poster URLs that can only point at AniList's image CDN.
create or replace function public.is_poster_url(u text) returns boolean
language sql immutable as $$
  select u is null or u ~ '^https://(s4\.anilist\.co|img\.anili\.st)/[A-Za-z0-9/_.\-]+$' or u ~ '^/api/mock-cover/[0-9]+$'
$$;

do $$ begin
  alter table public.profiles drop constraint if exists profiles_name_len;
  alter table public.profiles add constraint profiles_name_len check (char_length(name) <= 60);
  alter table public.profiles drop constraint if exists profiles_avatar_url;
  alter table public.profiles add constraint profiles_avatar_url check (avatar_url is null or (avatar_url ~ '^https://' and char_length(avatar_url) <= 500));
  alter table public.profiles drop constraint if exists profiles_favs;
  alter table public.profiles add constraint profiles_favs check (jsonb_typeof(favs) = 'array' and jsonb_array_length(favs) <= 4 and pg_column_size(favs) < 4000);

  alter table public.anime_status drop constraint if exists anime_status_fields;
  alter table public.anime_status add constraint anime_status_fields check (anime_id > 0 and char_length(title) between 1 and 300 and public.is_poster_url(cover));
  alter table public.logs drop constraint if exists logs_fields;
  alter table public.logs add constraint logs_fields check (anime_id > 0 and char_length(title) between 1 and 300 and public.is_poster_url(cover)
    and watched_on between date '1960-01-01' and current_date + 1);
  alter table public.list_items drop constraint if exists list_items_fields;
  alter table public.list_items add constraint list_items_fields check (anime_id > 0 and char_length(title) between 1 and 300 and public.is_poster_url(cover) and position between 0 and 1000);
  alter table public.lists drop constraint if exists lists_desc_len;
  alter table public.lists add constraint lists_desc_len check (char_length(description) <= 2000);
end $$;

-- Nobody can change who a row belongs to, or when it was created, after the fact.
create or replace function public.keep_owner() returns trigger
language plpgsql set search_path = public as $$
begin
  if tg_table_name = 'profiles' then
    new.id := old.id; new.created_at := old.created_at;
  else
    new.user_id := old.user_id;
    if tg_table_name in ('logs', 'comments', 'lists') then new.created_at := old.created_at; end if;
  end if;
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array['profiles','logs','comments','lists','anime_status'] loop
    execute format('drop trigger if exists keep_owner on public.%I', t);
    execute format('create trigger keep_owner before update on public.%I for each row execute function public.keep_owner()', t);
  end loop;
end $$;

-- Write limits per person, so one account can't flood the site.
create or replace function public.rate_limit() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  n int;
  cap int := case tg_table_name when 'comments' then 20 when 'logs' then 60 when 'lists' then 10 else 100 end;
begin
  execute format('select count(*) from public.%I where user_id = $1 and created_at > now() - interval ''1 minute''', tg_table_name)
    into n using new.user_id;
  if n >= cap then
    raise exception 'Too many % in a minute. Try again shortly.', tg_table_name using errcode = 'P0001';
  end if;
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array['logs','comments','lists'] loop
    execute format('drop trigger if exists rate_limit on public.%I', t);
    execute format('create trigger rate_limit before insert on public.%I for each row execute function public.rate_limit()', t);
  end loop;
end $$;

-- A list can hold at most 500 anime.
create or replace function public.list_cap() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.list_items where list_id = new.list_id) >= 500 then
    raise exception 'A list can hold up to 500 anime.' using errcode = 'P0001';
  end if;
  return new;
end $$;
drop trigger if exists list_cap on public.list_items;
create trigger list_cap before insert on public.list_items for each row execute function public.list_cap();

-- Liking a private list you can't see is not allowed.
drop policy if exists "own" on public.list_likes;
create policy "own" on public.list_likes for all using (auth.uid() = user_id)
  with check (auth.uid() = user_id and exists (select 1 from public.lists l where l.id = list_id and (l.public or l.user_id = auth.uid())));

-- Only signed-in people can write; signed-out visitors can only read.
do $$
declare t text;
begin
  foreach t in array array['anime_status','logs','review_likes','comments','list_items','list_likes','lists','follows','profiles'] loop
    execute format('revoke insert, update, delete, truncate on public.%I from anon', t);
  end loop;
end $$;

-- Internal functions are not callable through the public API.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.keep_owner() from public, anon, authenticated;
revoke execute on function public.rate_limit() from public, anon, authenticated;
revoke execute on function public.list_cap() from public, anon, authenticated;
