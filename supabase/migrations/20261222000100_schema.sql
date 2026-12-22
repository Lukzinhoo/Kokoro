-- Kokoro: tabelas, restrições e índices.
-- O cliente nunca lê perfis de terceiros direto das tabelas: toda leitura
-- pública passa pelas funções da migração seguinte.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- ───────────── Pessoas ─────────────

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  first_name text not null check (char_length(first_name) between 2 and 30),
  birth_date date not null,
  gender text not null check (gender in ('woman', 'man', 'nonbinary', 'other')),
  orientation text not null default ''
    check (orientation in ('', 'heterosexual', 'homosexual', 'bisexual', 'other')),
  intention text not null default 'discovering'
    check (intention in ('serious', 'casual', 'friendship', 'discovering')),
  bio text not null default '' check (char_length(bio) <= 500),
  job text not null default '' check (char_length(job) <= 60),
  education text not null default '' check (char_length(education) <= 60),
  city text not null default '' check (char_length(city) <= 60),
  languages text[] not null default '{}' check (cardinality(languages) <= 8),
  interests text[] not null default '{}' check (cardinality(interests) <= 12),
  genres text[] not null default '{}' check (cardinality(genres) <= 12),
  animes jsonb not null default '[]'
    check (jsonb_typeof(animes) = 'array' and jsonb_array_length(animes) <= 12),
  -- Títulos normalizados, mantidos pelo gatilho, para comparar gostos rápido.
  anime_keys text[] not null default '{}',
  exercise text not null default '' check (char_length(exercise) <= 20),
  drinking text not null default '' check (char_length(drinking) <= 20),
  smoking text not null default '' check (char_length(smoking) <= 20),
  pets text[] not null default '{}' check (cardinality(pets) <= 6),
  -- Campos que a pessoa preferiu não mostrar.
  hidden_fields text[] not null default '{}'
    check (hidden_fields <@ array['age', 'gender', 'orientation', 'city',
      'distance', 'job', 'education', 'languages', 'lifestyle']),
  status text not null default 'active'
    check (status in ('active', 'paused', 'suspended', 'banned')),
  completed_at timestamptz,
  last_active_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index profiles_discovery on public.profiles (gender, birth_date)
  where status = 'active' and completed_at is not null;

-- current_date não pode ser usado em CHECK; a regra de idade é um gatilho.
create function private.anime_key(title text) returns text
language sql immutable as $$
  select trim(regexp_replace(lower(title), '[^a-z0-9]+', ' ', 'g'));
$$;

create function private.check_profile() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.birth_date > (current_date - interval '18 years')::date then
    raise exception 'under_age' using errcode = 'P0001';
  end if;
  if new.birth_date < (current_date - interval '110 years')::date then
    raise exception 'invalid_birth_date' using errcode = 'P0001';
  end if;
  if tg_op = 'UPDATE' and old.birth_date <> new.birth_date
     and old.completed_at is not null then
    raise exception 'birth_date_locked' using errcode = 'P0001';
  end if;
  new.updated_at := now();
  new.anime_keys := array(select distinct private.anime_key(a ->> 'title')
    from jsonb_array_elements(new.animes) a);
  return new;
end $$;
create trigger profiles_check before insert or update on public.profiles
  for each row execute function private.check_profile();

create table public.photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  path text not null unique,
  position smallint not null check (position between 0 and 5),
  moderation text not null default 'pending'
    check (moderation in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  unique (user_id, position) deferrable initially deferred
);
create index photos_moderation on public.photos (created_at)
  where moderation = 'pending';

create table public.settings (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  show_me text not null default 'everyone'
    check (show_me in ('men', 'women', 'everyone')),
  min_age smallint not null default 18,
  max_age smallint not null default 60,
  max_distance_km smallint not null default 100
    check (max_distance_km between 5 and 500),
  -- Vazio significa "sem filtro".
  intentions text[] not null default '{}',
  interests text[] not null default '{}',
  read_receipts boolean not null default true,
  notify jsonb not null default
    '{"like":true,"super":true,"match":true,"message":true,"account":true}',
  check (min_age >= 18 and max_age <= 99 and min_age <= max_age)
);

-- Só a posição arredondada (~1 km) é guardada; a exata nunca chega ao banco.
create table public.locations (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  lat numeric(4, 2) not null check (lat between -90 and 90),
  lng numeric(5, 2) not null check (lng between -180 and 180),
  updated_at timestamptz not null default now()
);

create table public.consents (
  user_id uuid not null references auth.users (id) on delete cascade,
  document text not null check (document in ('terms', 'privacy', 'community')),
  version text not null check (char_length(version) <= 20),
  accepted_at timestamptz not null default now(),
  primary key (user_id, document, version)
);

-- ───────────── Conexões ─────────────

create table public.swipes (
  actor uuid not null references public.profiles (id) on delete cascade,
  target uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('like', 'pass', 'super')),
  created_at timestamptz not null default clock_timestamp(),
  primary key (actor, target),
  check (actor <> target)
);
create index swipes_received on public.swipes (target, created_at desc)
  where kind <> 'pass';
create index swipes_recent on public.swipes (actor, created_at desc);

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references public.profiles (id) on delete cascade,
  user_b uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  ended_at timestamptz,
  ended_by uuid references public.profiles (id) on delete set null,
  -- Par ordenado: impede dois matches entre as mesmas pessoas.
  check (user_a < user_b),
  unique (user_a, user_b)
);
create index matches_user_b on public.matches (user_b);

create table public.messages (
  id uuid primary key,
  match_id uuid not null references public.matches (id) on delete cascade,
  sender uuid not null references public.profiles (id) on delete cascade,
  body text not null default '' check (char_length(body) <= 1000),
  image_path text,
  reply_to uuid references public.messages (id) on delete set null,
  created_at timestamptz not null default clock_timestamp(),
  deleted_at timestamptz,
  check (deleted_at is not null or body <> '' or image_path is not null)
);
create index messages_thread on public.messages (match_id, created_at desc, id);
create index messages_sender on public.messages (sender);
create index messages_reply on public.messages (reply_to)
  where reply_to is not null;

create table public.message_reactions (
  message_id uuid not null references public.messages (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  match_id uuid not null references public.matches (id) on delete cascade,
  emoji text not null check (emoji in ('❤️', '😂', '😮', '😢', '👍', '🌸')),
  primary key (message_id, user_id)
);
create index reactions_match on public.message_reactions (match_id);
create index reactions_user on public.message_reactions (user_id);

create table public.match_reads (
  match_id uuid not null references public.matches (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  last_read_at timestamptz not null default clock_timestamp(),
  primary key (match_id, user_id)
);
create index match_reads_user on public.match_reads (user_id);

-- ───────────── Segurança ─────────────

create table public.blocks (
  blocker uuid not null references public.profiles (id) on delete cascade,
  blocked uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked),
  check (blocker <> blocked)
);
create index blocks_blocked on public.blocks (blocked);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter uuid references public.profiles (id) on delete set null,
  reported uuid not null references public.profiles (id) on delete cascade,
  message_id uuid references public.messages (id) on delete set null,
  -- Cópia do trecho denunciado: a equipe não abre a conversa inteira.
  message_excerpt text,
  reason text not null check (reason in ('fake', 'harassment', 'scam',
    'underage', 'inappropriate', 'spam', 'other')),
  details text not null default '' check (char_length(details) <= 500),
  status text not null default 'open'
    check (status in ('open', 'dismissed', 'actioned')),
  resolution text,
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index reports_queue on public.reports (created_at) where status = 'open';
create index reports_reported on public.reports (reported);
create unique index reports_no_duplicates
  on public.reports (reporter, reported, reason) where status = 'open';

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null
    check (type in ('like', 'super', 'match', 'message', 'account')),
  actor uuid references public.profiles (id) on delete cascade,
  match_id uuid references public.matches (id) on delete cascade,
  text text not null default '',
  -- Um aviso por assunto: repetir o evento atualiza em vez de duplicar.
  dedupe text not null,
  created_at timestamptz not null default clock_timestamp(),
  read_at timestamptz,
  unique (user_id, dedupe)
);
create index notifications_inbox
  on public.notifications (user_id, created_at desc);
create index notifications_actor on public.notifications (actor);
create index notifications_match on public.notifications (match_id);

create table private.staff (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'moderator' check (role in ('moderator', 'admin')),
  created_at timestamptz not null default now()
);

create table private.audit_log (
  id bigint generated always as identity primary key,
  staff_id uuid,
  action text not null,
  subject uuid,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index audit_recent on private.audit_log (created_at desc);

create table private.rate_events (
  user_id uuid not null references auth.users (id) on delete cascade,
  action text not null,
  created_at timestamptz not null default clock_timestamp()
);
create index rate_events_lookup
  on private.rate_events (user_id, action, created_at desc);

-- ───────────── Acesso direto às tabelas ─────────────
-- Nada de escrita pelo cliente. Leitura só do que é da própria pessoa ou
-- do match dela, o mínimo de que o Realtime precisa.

alter table public.profiles enable row level security;
alter table public.photos enable row level security;
alter table public.settings enable row level security;
alter table public.locations enable row level security;
alter table public.consents enable row level security;
alter table public.swipes enable row level security;
alter table public.matches enable row level security;
alter table public.messages enable row level security;
alter table public.message_reactions enable row level security;
alter table public.match_reads enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;
alter table public.notifications enable row level security;

revoke all on all tables in schema public from anon, authenticated;
alter default privileges in schema public
  revoke all on tables from anon, authenticated;
alter default privileges in schema public
  revoke execute on functions from public, anon, authenticated;

grant select on public.messages, public.message_reactions,
  public.notifications to authenticated;
