-- Planos: estilo do perfil, filtros extras, emblema e destaque semanal.
-- Nada aqui cobra. Enquanto `trial_open` for verdadeiro, cada pessoa pode
-- experimentar e sair de qualquer plano sem pagar.

create table private.plan_config (
  only_row boolean primary key default true check (only_row),
  trial_open boolean not null default true
);
insert into private.plan_config default values;

create table private.memberships (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  plan text not null default 'free'
    check (plan in ('free', 'senpai', 'sensei')),
  -- Os ids ficam em src/domain/plans.ts; vazio é o visual padrão.
  frame text not null default '' check (frame ~ '^[a-z]{0,20}$'),
  theme text not null default '' check (theme ~ '^[a-z]{0,20}$'),
  show_badge boolean not null default true,
  -- Fica guardado ao trocar de plano, para não render destaques extras.
  boosted_at timestamptz,
  updated_at timestamptz not null default now()
);
create index memberships_boosted on private.memberships (boosted_at)
  where boosted_at is not null;

alter table public.settings
  add column archetypes text[] not null default '{}'
    check (cardinality(archetypes) <= 12),
  add column watch_mode text not null default ''
    check (watch_mode in ('', 'sub', 'dub'));

create function private.plan_of(uid uuid) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select plan from private.memberships where user_id = uid), 'free');
$$;

/** O destaque dura 24 horas. */
create function private.is_boosted(uid uuid) returns boolean
language sql stable as $$
  select exists (select 1 from private.memberships m
    where m.user_id = uid and m.plan = 'sensei'
      and m.boosted_at > now() - interval '24 hours');
$$;

create function private.membership(uid uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'plan', coalesce(m.plan, 'free'),
    'frame', coalesce(m.frame, ''),
    'theme', coalesce(m.theme, ''),
    'show_badge', coalesce(m.show_badge, true),
    'boosted_until', case when m.plan = 'sensei'
      then m.boosted_at + interval '24 hours' end,
    'next_boost_at', m.boosted_at + interval '7 days',
    'trial_open', c.trial_open)
  from private.plan_config c
  left join private.memberships m on m.user_id = uid;
$$;

create function public.choose_plan(plan text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.me();
begin
  perform private.rate('choose_plan', 20, interval '1 hour');
  if choose_plan.plan not in ('free', 'senpai', 'sensei')
      or choose_plan.plan is null then
    perform private.fail('not_available');
  end if;
  -- Voltar ao grátis sempre pode.
  if choose_plan.plan <> 'free'
      and not (select trial_open from private.plan_config) then
    perform private.fail('plans_closed');
  end if;
  insert into private.memberships as m (user_id, plan)
  values (uid, choose_plan.plan)
  on conflict (user_id) do update
    set plan = excluded.plan, updated_at = now();
end $$;

create function public.save_style(frame text, theme text, show_badge boolean)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.me();
begin
  perform private.rate('save_style', 60, interval '1 hour');
  update private.memberships m set
    frame = save_style.frame, theme = save_style.theme,
    show_badge = save_style.show_badge, updated_at = now()
  where m.user_id = uid and m.plan <> 'free';
  if not found then perform private.fail('plan_required'); end if;
end $$;

/** Destaque do Sensei: 24 horas na frente, uma vez a cada 7 dias. */
create function public.boost_profile() returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.me();
begin
  if private.plan_of(uid) <> 'sensei' then
    perform private.fail('plan_required');
  end if;
  if (select status from public.profiles where id = uid) = 'paused' then
    perform private.fail('profile_paused');
  end if;
  -- Condição na própria mudança: dois toques juntos valem um só.
  update private.memberships m set boosted_at = now()
  where m.user_id = uid and (m.boosted_at is null
    or m.boosted_at <= now() - interval '7 days');
  if not found then perform private.fail('boost_used'); end if;
end $$;

create or replace function public.my_account() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  return jsonb_build_object(
    'profile', (select to_jsonb(p) from public.profiles p where p.id = uid),
    'photos', coalesce((select jsonb_agg(jsonb_build_object('id', f.id,
        'path', f.path, 'moderation', f.moderation) order by f.position)
      from public.photos f where f.user_id = uid), '[]'),
    'settings', (select to_jsonb(s) from public.settings s where s.user_id = uid),
    'location', (select jsonb_build_object('updated_at', l.updated_at)
      from public.locations l where l.user_id = uid),
    'staff', (select role from private.staff where user_id = uid),
    'membership', private.membership(uid)
  );
end $$;

create or replace function public.save_settings(data jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.me();
begin
  if private.plan_of(uid) = 'free' and (
      coalesce(data -> 'archetypes', '[]') <> '[]'
      or coalesce(data ->> 'watch_mode', '') <> '') then
    perform private.fail('plan_required');
  end if;
  update public.settings s set
    show_me = coalesce(data ->> 'show_me', s.show_me),
    min_age = coalesce((data ->> 'min_age')::smallint, s.min_age),
    max_age = coalesce((data ->> 'max_age')::smallint, s.max_age),
    max_distance_km =
      coalesce((data ->> 'max_distance_km')::smallint, s.max_distance_km),
    intentions = case when data ? 'intentions'
      then private.text_list(data -> 'intentions') else s.intentions end,
    interests = case when data ? 'interests'
      then private.text_list(data -> 'interests') else s.interests end,
    archetypes = case when data ? 'archetypes'
      then private.text_list(data -> 'archetypes') else s.archetypes end,
    watch_mode = coalesce(data ->> 'watch_mode', s.watch_mode),
    read_receipts =
      coalesce((data ->> 'read_receipts')::boolean, s.read_receipts),
    notify = case when jsonb_typeof(data -> 'notify') = 'object' then
      (select jsonb_object_agg(k, coalesce((data -> 'notify' ->> k)::boolean,
          (s.notify ->> k)::boolean, true))
        from unnest(array['like', 'super', 'match', 'message', 'account']) k)
      else s.notify end
  where s.user_id = uid;
end $$;

/** O que `viewer` pode ver de `target`. Campos ocultos nem saem do banco. */
create or replace function private.card(viewer uuid, target uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  with p as (
    select * from public.profiles where id = target
  ), style as (
    select * from private.memberships
    where user_id = target and plan <> 'free'
  )
  select jsonb_build_object(
    'id', p.id,
    'name', p.first_name,
    'age', case when 'age' = any (p.hidden_fields) then null
      else private.age(p.birth_date) end,
    'gender', case when 'gender' = any (p.hidden_fields) then null
      else p.gender end,
    'orientation', case when 'orientation' = any (p.hidden_fields) then null
      else nullif(p.orientation, '') end,
    'city', case when 'city' = any (p.hidden_fields) then null
      else nullif(p.city, '') end,
    'distance_km', case when 'distance' = any (p.hidden_fields) then null
      else private.distance_km(viewer, target) end,
    'bio', p.bio,
    'intention', p.intention,
    'job', case when 'job' = any (p.hidden_fields) then null
      else nullif(p.job, '') end,
    'education', case when 'education' = any (p.hidden_fields) then null
      else nullif(p.education, '') end,
    'languages', case when 'languages' = any (p.hidden_fields)
      then '{}'::text[] else p.languages end,
    'lifestyle', case when 'lifestyle' = any (p.hidden_fields)
      then '{}'::jsonb else jsonb_build_object('exercise', p.exercise,
        'drinking', p.drinking, 'smoking', p.smoking, 'pets', p.pets) end,
    'interests', p.interests,
    'genres', p.genres,
    'animes', p.animes,
    'archetype', p.archetype,
    'watch_mode', p.watch_mode,
    'favorite_character', p.favorite_character,
    'photos', coalesce((select jsonb_agg(f.path order by f.position)
      from public.photos f
      where f.user_id = p.id and f.moderation <> 'rejected'), '[]'),
    -- Estilo e destaque só aparecem enquanto o plano estiver ativo.
    'frame', coalesce((select frame from style), ''),
    'theme', coalesce((select theme from style), ''),
    'badge', coalesce((select plan = 'sensei' and show_badge from style), false),
    'boosted', private.is_boosted(target),
    'score', private.score(viewer, target)
  )
  from p;
$$;

/** Pessoas que podem aparecer para `viewer`, pelas regras dos dois lados. */
create or replace function private.candidates(viewer uuid) returns setof uuid
language sql stable security definer set search_path = '' as $$
  select p.id
  from public.profiles me
  join public.settings mine on mine.user_id = me.id
  join public.profiles p on p.id <> me.id
  join public.settings theirs on theirs.user_id = p.id
  left join public.locations here on here.user_id = me.id
  left join public.locations there on there.user_id = p.id
  left join private.memberships plan on plan.user_id = me.id
  where me.id = viewer
    and p.status = 'active' and p.completed_at is not null
    -- O que eu procuro. Quem esconde a idade continua respeitando o filtro.
    and p.birth_date <= (current_date - make_interval(years => mine.min_age::int))::date
    and p.birth_date > (current_date - make_interval(years => mine.max_age::int + 1))::date
    and (mine.show_me = 'everyone'
      or (mine.show_me = 'men' and p.gender = 'man')
      or (mine.show_me = 'women' and p.gender = 'woman'))
    and (mine.intentions = '{}' or p.intention = any (mine.intentions))
    and (mine.interests = '{}' or p.interests && mine.interests)
    -- Filtros dos planos: sem plano ativo, ficam guardados e não valem.
    and (coalesce(plan.plan, 'free') = 'free' or (
      (mine.archetypes = '{}' or p.archetype = any (mine.archetypes))
      and (mine.watch_mode = '' or p.watch_mode in (mine.watch_mode, 'both'))))
    -- O que a outra pessoa procura.
    and me.birth_date <= (current_date - make_interval(years => theirs.min_age::int))::date
    and me.birth_date > (current_date - make_interval(years => theirs.max_age::int + 1))::date
    and (theirs.show_me = 'everyone'
      or (theirs.show_me = 'men' and me.gender = 'man')
      or (theirs.show_me = 'women' and me.gender = 'woman'))
    -- Sem localização de um dos lados não há como filtrar por distância.
    and coalesce(private.km(here.lat, here.lng, there.lat, there.lng), 0)
      <= mine.max_distance_km
    and not exists (select 1 from public.blocks b
      where b.blocker = me.id and b.blocked = p.id)
    and not exists (select 1 from public.blocks b
      where b.blocker = p.id and b.blocked = me.id)
    and not exists (select 1 from public.swipes s
      where s.actor = me.id and s.target = p.id)
    and not exists (select 1 from public.matches m
      where m.user_a = least(me.id, p.id) and m.user_b = greatest(me.id, p.id));
$$;

create or replace function public.discover(category text default null, exclude uuid[] default '{}')
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.me();
  my_animes text[] := (select anime_keys from public.profiles where id = uid);
begin
  perform private.rate('discover', 120, interval '10 minutes');
  update public.profiles set last_active_at = now()
    where id = uid and last_active_at < now() - interval '5 minutes';
  return coalesce((
    -- Pontua só as 300 pessoas mais ativas entre as que combinam: a conta
    -- fica rápida mesmo com muita gente, e perfis parados não dominam.
    with pool as (
      select p.id, p.last_active_at, exists (select 1 from public.swipes s
          where s.actor = p.id and s.target = uid and s.kind = 'super') as super,
        private.is_boosted(p.id) as boosted
      from private.candidates(uid) x (id)
      join public.profiles p on p.id = x.id
      where not (x.id = any (exclude[1:50])) and (category is null
        or private.in_category(p, my_animes, category))
      order by super desc, boosted desc, p.last_active_at desc, p.id
      limit 300
    ), best as (
      select pool.*, private.score(uid, pool.id) as score from pool
      order by super desc, boosted desc, score desc, last_active_at desc, id
      limit 12
    )
    select jsonb_agg(private.card(uid, best.id)
        || jsonb_build_object('super_liked_you', best.super)
      order by best.super desc, best.boosted desc, best.score desc,
        best.last_active_at desc, best.id)
    from best
  ), '[]');
end $$;

revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on function public.choose_plan(text),
  public.save_style(text, text, boolean), public.boost_profile()
from public, anon, authenticated;
grant execute on function public.choose_plan(text),
  public.save_style(text, text, boolean), public.boost_profile()
to authenticated;
