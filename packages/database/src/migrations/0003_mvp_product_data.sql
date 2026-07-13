create table lists (
  id uuid primary key,
  user_id uuid not null references users(id) on delete cascade,
  name text not null,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table list_items (
  list_id uuid not null references lists(id) on delete cascade,
  media_id uuid not null references media(id) on delete cascade,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  primary key (list_id, media_id)
);

create table import_jobs (
  id uuid primary key,
  user_id uuid not null references users(id) on delete cascade,
  source text not null default 'tvtime',
  filename text not null,
  status text not null default 'created',
  total_records integer not null default 0,
  matched_records integer not null default 0,
  imported_records integer not null default 0,
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index import_jobs_user_created_idx on import_jobs(user_id, created_at desc);

create table import_records (
  id uuid primary key,
  import_job_id uuid not null references import_jobs(id) on delete cascade,
  fingerprint text not null,
  source_record_type text not null,
  media_type text not null,
  title text not null,
  season_number integer,
  episode_number integer,
  watched_at timestamptz,
  normalized_payload jsonb not null,
  status text not null default 'unresolved',
  resolved_entity_type text,
  resolved_entity_id uuid,
  resolution text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (import_job_id, fingerprint)
);

create table import_candidates (
  id uuid primary key,
  import_record_id uuid not null references import_records(id) on delete cascade,
  entity_type text not null,
  entity_id uuid not null,
  score integer not null check (score between 0 and 100),
  reasons jsonb not null,
  created_at timestamptz not null default now()
);

create table export_jobs (
  id uuid primary key,
  user_id uuid not null references users(id) on delete cascade,
  status text not null default 'created',
  format text not null default 'json',
  payload jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index media_title_search_idx on media using gin (to_tsvector('simple', title));
create index watch_events_user_entity_idx on watch_events(user_id, entity_type, entity_id);
create index user_media_state_user_status_idx on user_media_state(user_id, status);
