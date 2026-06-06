create extension if not exists pgcrypto;

create table if not exists apps (
  id uuid primary key default gen_random_uuid(),
  session_key text not null default 'stage',
  prompt text not null,
  name text not null,
  status text not null default 'interviewing',
  brief jsonb,
  active_version integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists app_versions (
  id uuid primary key default gen_random_uuid(),
  app_id uuid not null references apps(id) on delete cascade,
  version integer not null,
  spec jsonb not null,
  change_request text,
  created_at timestamptz not null default now(),
  unique(app_id, version)
);

create table if not exists app_records (
  id uuid primary key default gen_random_uuid(),
  app_id uuid not null references apps(id) on delete cascade,
  collection text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists build_events (
  id bigserial primary key,
  app_id uuid not null references apps(id) on delete cascade,
  phase text not null,
  status text not null,
  message text not null,
  metadata jsonb,
  created_at timestamptz not null default now()
);

create table if not exists devin_exports (
  id uuid primary key default gen_random_uuid(),
  app_id uuid not null references apps(id) on delete cascade,
  devin_session_id text,
  devin_session_url text,
  status text not null default 'queued',
  structured_output jsonb,
  pull_request_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
