create extension if not exists citext;

create table users (
  id uuid primary key,
  email citext unique,
  username citext unique,
  display_name text not null,
  password_hash text,
  role text not null default 'user' check (role in ('user', 'admin')),
  status text not null default 'active' check (status in ('active', 'disabled', 'pending')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table auth_identities (
  id uuid primary key,
  user_id uuid not null references users(id) on delete cascade,
  provider text not null,
  provider_subject text not null,
  created_at timestamptz not null default now(),
  unique (provider, provider_subject)
);

create table sessions (
  id uuid primary key,
  user_id uuid not null references users(id) on delete cascade,
  session_token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  ip_metadata jsonb,
  user_agent text
);

create index sessions_user_id_idx on sessions(user_id);
create index sessions_expires_at_idx on sessions(expires_at);

create table media (
  id uuid primary key,
  media_type text not null check (media_type in ('movie', 'series')),
  title text not null,
  original_title text,
  overview text,
  release_year integer,
  original_language text,
  poster_path text,
  backdrop_path text,
  runtime_minutes integer,
  metadata_status text not null default 'stub',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table external_ids (
  id uuid primary key,
  entity_type text not null,
  entity_id uuid not null,
  source text not null,
  external_id text not null,
  created_at timestamptz not null default now(),
  unique (entity_type, source, external_id),
  unique (entity_type, entity_id, source)
);

create table series (
  media_id uuid primary key references media(id) on delete cascade,
  status text,
  first_air_date date,
  last_air_date date
);

create table seasons (
  id uuid primary key,
  series_id uuid not null references series(media_id) on delete cascade,
  season_number integer not null,
  title text,
  overview text,
  air_date date,
  poster_path text,
  unique (series_id, season_number)
);

create table episodes (
  id uuid primary key,
  season_id uuid not null references seasons(id) on delete cascade,
  episode_number integer not null,
  title text not null,
  overview text,
  air_date date,
  runtime_minutes integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (season_id, episode_number)
);

create table watch_events (
  id uuid primary key,
  user_id uuid not null references users(id) on delete cascade,
  entity_type text not null check (entity_type in ('movie', 'episode')),
  entity_id uuid not null,
  watched_at timestamptz not null,
  source text not null default 'manual',
  import_job_id uuid,
  import_fingerprint text,
  created_at timestamptz not null default now()
);

create unique index watch_events_user_import_fingerprint_unique
  on watch_events(user_id, import_fingerprint)
  where import_fingerprint is not null;

create index watch_events_user_watched_at_idx on watch_events(user_id, watched_at desc);

create table user_media_state (
  user_id uuid not null references users(id) on delete cascade,
  media_id uuid not null references media(id) on delete cascade,
  status text not null check (status in ('plan_to_watch', 'watching', 'paused', 'dropped', 'completed')),
  last_watched_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, media_id)
);

create table watchlist_entries (
  user_id uuid not null references users(id) on delete cascade,
  media_id uuid not null references media(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, media_id)
);

create table ratings (
  user_id uuid not null references users(id) on delete cascade,
  media_id uuid not null references media(id) on delete cascade,
  rating smallint not null check (rating between 1 and 10),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, media_id)
);
