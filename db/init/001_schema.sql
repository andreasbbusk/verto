-- Verto tables. They live in Neon, not on this machine.
-- Apply with `npm run db:schema` after DATABASE_URL is set.

create extension if not exists pgcrypto;

create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table profiles (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  password_hash text not null,
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_login timestamptz,
  study_goal integer not null default 20,
  theme text not null default 'system',
  notifications boolean not null default true,
  constraint profiles_theme_check check (theme in ('system', 'light', 'dark')),
  constraint profiles_study_goal_check check (study_goal between 1 and 1000)
);

create trigger profiles_set_updated_at
before update on profiles
for each row execute function set_updated_at();

create table sessions (
  token_hash text primary key,
  profile_id uuid not null references profiles (id) on delete cascade,
  expires_at timestamptz not null
);

create table profile_stats (
  profile_id uuid primary key references profiles (id) on delete cascade,
  total_study_sessions integer not null default 0,
  current_streak integer not null default 0,
  longest_streak integer not null default 0,
  total_cards_studied integer not null default 0,
  last_studied_at timestamptz
);

create table sets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  name text not null,
  description text not null default '',
  difficulty integer not null default 3,
  starred boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sets_difficulty_check check (difficulty between 1 and 5)
);

create unique index sets_user_lower_name_idx on sets (user_id, lower(name));

create trigger sets_set_updated_at
before update on sets
for each row execute function set_updated_at();

create table set_stats (
  set_id uuid primary key references sets (id) on delete cascade,
  total_reviews integer not null default 0,
  cards_studied integer not null default 0,
  study_sessions integer not null default 0,
  last_studied_at timestamptz
);

create table flashcards (
  id uuid primary key default gen_random_uuid(),
  set_id uuid not null references sets (id) on delete cascade,
  user_id uuid not null references profiles (id) on delete cascade,
  front text not null,
  back text not null,
  starred boolean not null default false,
  review_count integer not null default 0,
  performance jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index flashcards_set_id_idx on flashcards (set_id);

create trigger flashcards_set_updated_at
before update on flashcards
for each row execute function set_updated_at();
