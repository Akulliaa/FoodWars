-- FoodWars database schema for Supabase (free tier).
-- Run this whole file once in: Supabase dashboard → SQL Editor → New query → Run.
-- Run it again after an update of the app: it only adds what is missing, existing data is kept.
-- It is idempotent-ish for tables (IF NOT EXISTS) but policies are recreated.

-- ============================================================
-- Tables
-- ============================================================

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 40),
  country text not null default 'FR' check (char_length(country) = 2),
  created_at timestamptz not null default now()
);

create table if not exists public.leagues (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  invite_code text not null unique,
  currency text not null default 'EUR',
  default_budget numeric(8, 2) not null default 10 check (default_budget > 0),
  created_by uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.league_members (
  league_id uuid not null references public.leagues (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'member' check (role in ('admin', 'member')),
  joined_at timestamptz not null default now(),
  primary key (league_id, user_id)
);

create table if not exists public.duels (
  id uuid primary key default gen_random_uuid(),
  league_id uuid not null references public.leagues (id) on delete cascade,
  ingredient_id text not null,
  ingredient_name text not null,
  budget numeric(8, 2) not null check (budget > 0),
  starts_at timestamptz not null default now(),
  cook_deadline timestamptz not null,
  status text not null default 'open' check (status in ('open', 'judging', 'closed')),
  countries text[] not null default '{}',
  pool_size int not null default 0,
  created_by uuid not null references auth.users (id),
  created_at timestamptz not null default now()
);
create index if not exists duels_league_idx on public.duels (league_id, starts_at desc);

create table if not exists public.entries (
  id uuid primary key default gen_random_uuid(),
  duel_id uuid not null references public.duels (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  ingredients text not null default '',
  steps text not null default '',
  cost numeric(8, 2) check (cost is null or cost >= 0),
  photo_path text,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (duel_id, user_id)
);

create table if not exists public.ratings (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.entries (id) on delete cascade,
  rater_id uuid not null references auth.users (id) on delete cascade,
  taste smallint not null check (taste between 1 and 10),
  presentation smallint not null check (presentation between 1 and 10),
  creativity smallint not null check (creativity between 1 and 10),
  comment text not null default '',
  created_at timestamptz not null default now(),
  unique (entry_id, rater_id)
);

-- Kitchen notebook (1/3): everything a chef bought for a duel, with the price paid.
create table if not exists public.purchases (
  id uuid primary key default gen_random_uuid(),
  duel_id uuid not null references public.duels (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  quantity text not null default '' check (char_length(quantity) <= 40),
  price numeric(8, 2) not null check (price >= 0),
  -- false = only bought for a trial run, so it doesn't count towards the cost of the final dish
  in_dish boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists purchases_duel_idx on public.purchases (duel_id, user_id);

-- Kitchen notebook (2/3): recipes tested before the final plate.
create table if not exists public.recipe_tests (
  id uuid primary key default gen_random_uuid(),
  duel_id uuid not null references public.duels (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  recipe text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists recipe_tests_duel_idx on public.recipe_tests (duel_id, user_id);

-- Kitchen notebook (3/3): to-do list of ideas to try (no recipe), marked out of 10 once tried.
create table if not exists public.ideas (
  id uuid primary key default gen_random_uuid(),
  duel_id uuid not null references public.duels (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  done boolean not null default false,
  score smallint check (score between 1 and 10),
  feedback text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists ideas_duel_idx on public.ideas (duel_id, user_id);

-- ============================================================
-- Helper functions (security definer → avoid RLS recursion)
-- ============================================================

create or replace function public.is_member(p_league uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from league_members where league_id = p_league and user_id = auth.uid());
$$;

create or replace function public.is_admin(p_league uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from league_members where league_id = p_league and user_id = auth.uid() and role = 'admin');
$$;

create or replace function public.shares_league(p_user uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select p_user = auth.uid() or exists (
    select 1 from league_members a join league_members b on a.league_id = b.league_id
    where a.user_id = auth.uid() and b.user_id = p_user
  );
$$;

create or replace function public.duel_league(p_duel uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select league_id from duels where id = p_duel;
$$;

create or replace function public.duel_status(p_duel uuid) returns text
language sql stable security definer set search_path = public as $$
  select status from duels where id = p_duel;
$$;

create or replace function public.entry_duel(p_entry uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select duel_id from entries where id = p_entry;
$$;

create or replace function public.entry_owner(p_entry uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select user_id from entries where id = p_entry;
$$;

-- Create a league and become its admin.
create or replace function public.create_league(p_name text, p_currency text, p_budget numeric)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
  v_code text;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  loop
    v_code := upper(substr(md5(gen_random_uuid()::text), 1, 6));
    exit when not exists (select 1 from leagues where invite_code = v_code);
  end loop;
  insert into leagues (name, invite_code, currency, default_budget, created_by)
  values (p_name, v_code, coalesce(nullif(p_currency, ''), 'EUR'), coalesce(p_budget, 10), auth.uid())
  returning id into v_id;
  insert into league_members (league_id, user_id, role) values (v_id, auth.uid(), 'admin');
  return v_id;
end;
$$;

-- Join a league with its invite code.
create or replace function public.join_league(p_code text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select id into v_id from leagues where invite_code = upper(trim(p_code));
  if v_id is null then raise exception 'Invalid invite code'; end if;
  insert into league_members (league_id, user_id) values (v_id, auth.uid())
  on conflict do nothing;
  return v_id;
end;
$$;

-- Who has already submitted a recipe for a duel (without revealing the recipes).
create or replace function public.duel_submitters(p_duel uuid)
returns setof uuid language sql stable security definer set search_path = public as $$
  select user_id from entries where duel_id = p_duel and public.is_member(public.duel_league(p_duel));
$$;

-- Auto-create a profile when someone signs up (display_name/country come from sign-up metadata).
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, display_name, country)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'display_name', ''), split_part(new.email, '@', 1)),
    coalesce(nullif(new.raw_user_meta_data ->> 'country', ''), 'FR')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end;
$$;
drop trigger if exists entries_touch on public.entries;
create trigger entries_touch before update on public.entries
for each row execute function public.touch_updated_at();

-- ============================================================
-- Row level security
-- ============================================================

alter table public.profiles enable row level security;
alter table public.leagues enable row level security;
alter table public.league_members enable row level security;
alter table public.duels enable row level security;
alter table public.entries enable row level security;
alter table public.ratings enable row level security;
alter table public.purchases enable row level security;
alter table public.recipe_tests enable row level security;
alter table public.ideas enable row level security;

-- profiles: visible to yourself and people you share a league with; editable by yourself
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated using (public.shares_league(id));
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
drop policy if exists profiles_insert on public.profiles;
create policy profiles_insert on public.profiles for insert to authenticated with check (id = auth.uid());

-- leagues: members read, admins update/delete (creation goes through create_league)
drop policy if exists leagues_select on public.leagues;
create policy leagues_select on public.leagues for select to authenticated using (public.is_member(id));
drop policy if exists leagues_update on public.leagues;
create policy leagues_update on public.leagues for update to authenticated using (public.is_admin(id)) with check (public.is_admin(id));
drop policy if exists leagues_delete on public.leagues;
create policy leagues_delete on public.leagues for delete to authenticated using (public.is_admin(id));

-- members: members see each other; you can leave; admins can kick / promote
drop policy if exists members_select on public.league_members;
create policy members_select on public.league_members for select to authenticated using (public.is_member(league_id));
drop policy if exists members_delete on public.league_members;
create policy members_delete on public.league_members for delete to authenticated using (user_id = auth.uid() or public.is_admin(league_id));
drop policy if exists members_update on public.league_members;
create policy members_update on public.league_members for update to authenticated using (public.is_admin(league_id)) with check (public.is_admin(league_id));

-- duels: members read, admins write
drop policy if exists duels_select on public.duels;
create policy duels_select on public.duels for select to authenticated using (public.is_member(league_id));
drop policy if exists duels_insert on public.duels;
create policy duels_insert on public.duels for insert to authenticated with check (public.is_admin(league_id) and created_by = auth.uid());
drop policy if exists duels_update on public.duels;
create policy duels_update on public.duels for update to authenticated using (public.is_admin(league_id)) with check (public.is_admin(league_id));
drop policy if exists duels_delete on public.duels;
create policy duels_delete on public.duels for delete to authenticated using (public.is_admin(league_id));

-- entries: while a duel is "open" you only see your own recipe (no copying — admins included, they play too);
-- once judging starts everyone in the league sees all entries.
-- You can edit your own entry while the duel is open; league admins can edit any entry at any time
-- (e.g. to upload the photo / notes after the tasting).
drop policy if exists entries_select on public.entries;
create policy entries_select on public.entries for select to authenticated using (
  public.is_member(public.duel_league(duel_id))
  and (user_id = auth.uid() or public.duel_status(duel_id) <> 'open')
);
drop policy if exists entries_insert on public.entries;
create policy entries_insert on public.entries for insert to authenticated with check (
  public.is_member(public.duel_league(duel_id))
  and (
    (user_id = auth.uid() and public.duel_status(duel_id) = 'open')
    or public.is_admin(public.duel_league(duel_id))
  )
);
drop policy if exists entries_update on public.entries;
create policy entries_update on public.entries for update to authenticated using (
  (user_id = auth.uid() and public.duel_status(duel_id) = 'open') or public.is_admin(public.duel_league(duel_id))
) with check (
  (user_id = auth.uid() and public.duel_status(duel_id) = 'open') or public.is_admin(public.duel_league(duel_id))
);
drop policy if exists entries_delete on public.entries;
create policy entries_delete on public.entries for delete to authenticated using (
  (user_id = auth.uid() and public.duel_status(duel_id) = 'open') or public.is_admin(public.duel_league(duel_id))
);

-- ratings: you rate others' dishes during "judging"; you always see your own ratings;
-- everyone's ratings become visible once the duel is "closed".
drop policy if exists ratings_select on public.ratings;
create policy ratings_select on public.ratings for select to authenticated using (
  public.is_member(public.duel_league(public.entry_duel(entry_id)))
  and (rater_id = auth.uid() or public.duel_status(public.entry_duel(entry_id)) = 'closed')
);
drop policy if exists ratings_insert on public.ratings;
create policy ratings_insert on public.ratings for insert to authenticated with check (
  rater_id = auth.uid()
  and public.entry_owner(entry_id) <> auth.uid()
  and public.is_member(public.duel_league(public.entry_duel(entry_id)))
  and public.duel_status(public.entry_duel(entry_id)) = 'judging'
);
drop policy if exists ratings_update on public.ratings;
create policy ratings_update on public.ratings for update to authenticated using (
  rater_id = auth.uid() and public.duel_status(public.entry_duel(entry_id)) = 'judging'
) with check (
  rater_id = auth.uid() and public.duel_status(public.entry_duel(entry_id)) = 'judging'
);
drop policy if exists ratings_delete on public.ratings;
create policy ratings_delete on public.ratings for delete to authenticated using (
  rater_id = auth.uid() and public.duel_status(public.entry_duel(entry_id)) = 'judging'
);

-- kitchen notebook (purchases + tested recipes + ideas): same secrecy as recipes. While a duel is "open" only the
-- owner sees and edits theirs (admins can't peek); once judging starts it's revealed to the league and locked.
drop policy if exists purchases_select on public.purchases;
create policy purchases_select on public.purchases for select to authenticated using (
  public.is_member(public.duel_league(duel_id))
  and (user_id = auth.uid() or public.duel_status(duel_id) <> 'open')
);
drop policy if exists purchases_insert on public.purchases;
create policy purchases_insert on public.purchases for insert to authenticated with check (
  user_id = auth.uid() and public.is_member(public.duel_league(duel_id)) and public.duel_status(duel_id) = 'open'
);
drop policy if exists purchases_update on public.purchases;
create policy purchases_update on public.purchases for update to authenticated using (
  user_id = auth.uid() and public.is_member(public.duel_league(duel_id)) and public.duel_status(duel_id) = 'open'
) with check (
  user_id = auth.uid() and public.is_member(public.duel_league(duel_id)) and public.duel_status(duel_id) = 'open'
);
drop policy if exists purchases_delete on public.purchases;
create policy purchases_delete on public.purchases for delete to authenticated using (
  user_id = auth.uid() and public.is_member(public.duel_league(duel_id)) and public.duel_status(duel_id) = 'open'
);
drop policy if exists recipe_tests_select on public.recipe_tests;
create policy recipe_tests_select on public.recipe_tests for select to authenticated using (
  public.is_member(public.duel_league(duel_id))
  and (user_id = auth.uid() or public.duel_status(duel_id) <> 'open')
);
drop policy if exists recipe_tests_insert on public.recipe_tests;
create policy recipe_tests_insert on public.recipe_tests for insert to authenticated with check (
  user_id = auth.uid() and public.is_member(public.duel_league(duel_id)) and public.duel_status(duel_id) = 'open'
);
drop policy if exists recipe_tests_update on public.recipe_tests;
create policy recipe_tests_update on public.recipe_tests for update to authenticated using (
  user_id = auth.uid() and public.is_member(public.duel_league(duel_id)) and public.duel_status(duel_id) = 'open'
) with check (
  user_id = auth.uid() and public.is_member(public.duel_league(duel_id)) and public.duel_status(duel_id) = 'open'
);
drop policy if exists recipe_tests_delete on public.recipe_tests;
create policy recipe_tests_delete on public.recipe_tests for delete to authenticated using (
  user_id = auth.uid() and public.is_member(public.duel_league(duel_id)) and public.duel_status(duel_id) = 'open'
);
drop policy if exists ideas_select on public.ideas;
create policy ideas_select on public.ideas for select to authenticated using (
  public.is_member(public.duel_league(duel_id))
  and (user_id = auth.uid() or public.duel_status(duel_id) <> 'open')
);
drop policy if exists ideas_insert on public.ideas;
create policy ideas_insert on public.ideas for insert to authenticated with check (
  user_id = auth.uid() and public.is_member(public.duel_league(duel_id)) and public.duel_status(duel_id) = 'open'
);
drop policy if exists ideas_update on public.ideas;
create policy ideas_update on public.ideas for update to authenticated using (
  user_id = auth.uid() and public.is_member(public.duel_league(duel_id)) and public.duel_status(duel_id) = 'open'
) with check (
  user_id = auth.uid() and public.is_member(public.duel_league(duel_id)) and public.duel_status(duel_id) = 'open'
);
drop policy if exists ideas_delete on public.ideas;
create policy ideas_delete on public.ideas for delete to authenticated using (
  user_id = auth.uid() and public.is_member(public.duel_league(duel_id)) and public.duel_status(duel_id) = 'open'
);

-- ============================================================
-- Table privileges
-- New Supabase projects no longer expose public tables to the API automatically,
-- so grant them explicitly. Row level security above still decides which rows each user sees.
-- ============================================================

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on
  public.profiles, public.leagues, public.league_members, public.duels, public.entries, public.ratings,
  public.purchases, public.recipe_tests, public.ideas
  to authenticated;
-- anon only needs this for the keep-alive ping (RLS returns no rows to anon)
grant select on public.duels to anon;

revoke execute on function public.create_league(text, text, numeric), public.join_league(text), public.duel_submitters(uuid) from public, anon;
grant execute on function
  public.is_member(uuid), public.is_admin(uuid), public.shares_league(uuid),
  public.duel_league(uuid), public.duel_status(uuid), public.entry_duel(uuid), public.entry_owner(uuid),
  public.create_league(text, text, numeric), public.join_league(text), public.duel_submitters(uuid)
  to authenticated;

-- ============================================================
-- Storage: public bucket for dish photos (1 GB on the free tier — the app compresses photos to ~200 KB)
-- Each user uploads into a folder named after their user id.
-- ============================================================

insert into storage.buckets (id, name, public)
values ('dish-photos', 'dish-photos', true)
on conflict (id) do nothing;

drop policy if exists "dish photos upload" on storage.objects;
create policy "dish photos upload" on storage.objects for insert to authenticated
with check (bucket_id = 'dish-photos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "dish photos delete own" on storage.objects;
create policy "dish photos delete own" on storage.objects for delete to authenticated
using (bucket_id = 'dish-photos' and (storage.foldername(name))[1] = auth.uid()::text);
