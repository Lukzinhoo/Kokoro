-- Tabelas só deste servidor. Roda a cada início e não repete o que já existe.
create table if not exists auth.codes (
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('email', 'recovery')),
  hash text not null,
  tries smallint not null default 0,
  expires_at timestamptz not null,
  primary key (user_id, kind)
);
alter table auth.sessions
  add column if not exists used_at timestamptz not null default now();
