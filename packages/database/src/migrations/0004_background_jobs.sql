create table jobs (
  id uuid primary key,
  type text not null check (type in ('import.validate','import.extract','import.normalize','import.match','import.commit','metadata.refresh','user.export','maintenance.cleanup')),
  payload jsonb not null,
  status text not null default 'queued' check (status in ('queued','running','completed','failed','cancelled')),
  attempts integer not null default 0,
  max_attempts integer not null default 3,
  run_at timestamptz not null default now(),
  locked_at timestamptz,
  locked_by text,
  timeout_seconds integer not null default 300,
  phase text,
  processed_items integer not null default 0,
  total_items integer not null default 0,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index jobs_claim_idx on jobs(status,run_at,created_at) where status='queued';
create index jobs_running_idx on jobs(locked_at) where status='running';
