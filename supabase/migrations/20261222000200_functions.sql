-- Kokoro: regras de negócio. Todas as funções públicas identificam a pessoa
-- por auth.uid(); nenhuma aceita "quem sou eu" como parâmetro.

-- ───────────── Auxiliares (inacessíveis pela API) ─────────────

create function private.fail(code text) returns void
language plpgsql set search_path = '' as $$
begin
  raise exception '%', code using errcode = 'P0001';
end $$;

/** Pessoa autenticada, com perfil e sem suspensão. */
create function private.me() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  state text;
begin
  if uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  select status into state from public.profiles where id = uid;
  if state is null then perform private.fail('profile_required'); end if;
  if state in ('suspended', 'banned') then
    perform private.fail('account_suspended');
  end if;
  return uid;
end $$;

create function private.rate(act text, max_events int, span interval)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
begin
  -- Uma pessoa por vez: pedidos paralelos não furam o limite.
  perform pg_advisory_xact_lock(hashtextextended(uid::text || act, 1));
  delete from private.rate_events
    where user_id = uid and action = act
      and created_at < clock_timestamp() - span;
  if (select count(*) from private.rate_events
      where user_id = uid and action = act) >= max_events then
    perform private.fail('rate_limited');
  end if;
  insert into private.rate_events (user_id, action) values (uid, act);
end $$;

create function private.is_blocked(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.blocks
    where (blocker = a and blocked = b) or (blocker = b and blocked = a)
  );
$$;

/** A outra pessoa do match, se ele estiver ativo e for meu. */
create function private.match_partner(match uuid, uid uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select case when m.user_a = uid then m.user_b else m.user_a end
  from public.matches m
  where m.id = match and m.ended_at is null and uid in (m.user_a, m.user_b)
    and not private.is_blocked(m.user_a, m.user_b);
$$;

create function private.age(birth date) returns int
language sql stable set search_path = '' as $$
  select extract(year from pg_catalog.age(current_date, birth))::int;
$$;

-- As funções simples abaixo não têm SECURITY DEFINER nem SET de propósito:
-- assim o Postgres as embute na consulta, o que importa com muitos perfis.

/** Distância em faixas de 5 km, a partir de posições já arredondadas. */
create function private.km(lat1 numeric, lng1 numeric, lat2 numeric, lng2 numeric)
returns int language sql immutable as $$
  -- Sem uma das posições o resultado é nulo; o CASE é necessário porque
  -- least() e greatest() ignoram nulos.
  select case when lat1 + lng1 + lat2 + lng2 is not null then
    greatest(5, ceil(6371 * 2 * asin(least(1, sqrt(
      power(sin(radians(lat2 - lat1) / 2), 2) +
      cos(radians(lat1)) * cos(radians(lat2)) *
      power(sin(radians(lng2 - lng1) / 2), 2)
    ))) / 5) * 5)::int end;
$$;

create function private.distance_km(a uuid, b uuid) returns int
language sql stable security definer set search_path = '' as $$
  select private.km(x.lat, x.lng, y.lat, y.lng)
  from public.locations x, public.locations y
  where x.user_id = a and y.user_id = b;
$$;

create function private.common(a text[], b text[]) returns bigint
language sql immutable as $$
  select count(*) from unnest(a) x where x = any (b);
$$;

/** Mesma conta de src/domain/compatibility.ts. */
create function private.score(viewer uuid, target uuid) returns int
language sql stable security definer set search_path = '' as $$
  select least(98, 45 + 14 * private.common(p.anime_keys, me.anime_keys)
    + 7 * private.common(p.genres, me.genres)
    + 5 * private.common(p.interests, me.interests))::int
  from public.profiles me, public.profiles p
  where me.id = viewer and p.id = target;
$$;

create function private.notify(
  recipient uuid, kind text, who uuid, match uuid, body text, key text
) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce((select (s.notify ->> kind)::boolean from public.settings s
      where s.user_id = recipient), true) then
    insert into public.notifications (user_id, type, actor, match_id, text, dedupe)
    values (recipient, kind, who, match, body, key)
    on conflict (user_id, dedupe) do update
      set created_at = clock_timestamp(), read_at = null, text = excluded.text;
  end if;
end $$;

/** O que `viewer` pode ver de `target`. Campos ocultos nem saem do banco. */
create function private.card(viewer uuid, target uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  with p as (
    select * from public.profiles where id = target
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
    'photos', coalesce((select jsonb_agg(f.path order by f.position)
      from public.photos f
      where f.user_id = p.id and f.moderation <> 'rejected'), '[]'),
    'score', private.score(viewer, target)
  )
  from p;
$$;

/** Pessoas que podem aparecer para `viewer`, pelas regras dos dois lados. */
create function private.candidates(viewer uuid) returns setof uuid
language sql stable security definer set search_path = '' as $$
  select p.id
  from public.profiles me
  join public.settings mine on mine.user_id = me.id
  join public.profiles p on p.id <> me.id
  join public.settings theirs on theirs.user_id = p.id
  left join public.locations here on here.user_id = me.id
  left join public.locations there on there.user_id = p.id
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

create function private.in_category(
  intention text, interests text[], category text
) returns boolean language sql immutable as $$
  select case category
    when 'serious' then intention = 'serious'
    when 'friendship' then intention = 'friendship'
    when 'meet' then intention in ('discovering', 'casual')
    when 'travel' then interests && array['travel']
    when 'music' then interests && array['music', 'instruments', 'kpop']
    when 'technology' then interests && array['technology']
    when 'movies' then interests && array['movies']
    when 'sports' then interests && array['sports', 'gym']
    when 'games' then interests && array['games', 'rpg']
    when 'food' then interests && array['food']
    else false end;
$$;

create function private.refresh_completion(uid uuid) returns void
language sql security definer set search_path = '' as $$
  update public.profiles set completed_at = case
      when (select count(*) from public.photos
            where user_id = uid and moderation <> 'rejected') >= 2
      then coalesce(completed_at, now()) end
  where id = uid;
$$;

create function private.text_list(value jsonb) returns text[]
language sql immutable set search_path = '' as $$
  select coalesce(array_agg(distinct left(trim(x), 40)), '{}')
  from jsonb_array_elements_text(
    case when jsonb_typeof(value) = 'array' then value else '[]' end) x
  where trim(x) <> '';
$$;

-- ───────────── Conta e perfil ─────────────

create function public.my_account() returns jsonb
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
    'staff', (select role from private.staff where user_id = uid)
  );
end $$;

create function public.save_profile(data jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  old public.profiles;
begin
  if uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  perform private.rate('save_profile', 60, interval '1 hour');
  select * into old from public.profiles where id = uid;
  if old.status in ('suspended', 'banned') then
    perform private.fail('account_suspended');
  end if;

  insert into public.profiles as p (id, first_name, birth_date, gender,
    orientation, intention, bio, job, education, city, languages, interests,
    genres, animes, exercise, drinking, smoking, pets, hidden_fields)
  values (
    uid,
    trim(coalesce(data ->> 'first_name', old.first_name)),
    coalesce((data ->> 'birth_date')::date, old.birth_date),
    coalesce(data ->> 'gender', old.gender),
    coalesce(data ->> 'orientation', old.orientation, ''),
    coalesce(nullif(data ->> 'intention', ''), old.intention, 'discovering'),
    trim(coalesce(data ->> 'bio', old.bio, '')),
    trim(coalesce(data ->> 'job', old.job, '')),
    trim(coalesce(data ->> 'education', old.education, '')),
    trim(coalesce(data ->> 'city', old.city, '')),
    case when data ? 'languages' then private.text_list(data -> 'languages')
      else coalesce(old.languages, '{}') end,
    case when data ? 'interests' then private.text_list(data -> 'interests')
      else coalesce(old.interests, '{}') end,
    case when data ? 'genres' then private.text_list(data -> 'genres')
      else coalesce(old.genres, '{}') end,
    case when data ? 'animes' then (
        select coalesce(jsonb_agg(jsonb_build_object(
          'id', a -> 'id', 'title', left(a ->> 'title', 120),
          'coverImage', case when a ->> 'coverImage'
            ~ '^https://s4\.anilist\.co/' then a -> 'coverImage' end,
          'year', a -> 'year')), '[]')
        from jsonb_array_elements(data -> 'animes') a
        where a ->> 'title' <> '')
      else coalesce(old.animes, '[]') end,
    coalesce(data ->> 'exercise', old.exercise, ''),
    coalesce(data ->> 'drinking', old.drinking, ''),
    coalesce(data ->> 'smoking', old.smoking, ''),
    case when data ? 'pets' then private.text_list(data -> 'pets')
      else coalesce(old.pets, '{}') end,
    case when data ? 'hidden_fields'
      then private.text_list(data -> 'hidden_fields')
      else coalesce(old.hidden_fields, '{}') end
  )
  on conflict (id) do update set
    first_name = excluded.first_name, birth_date = excluded.birth_date,
    gender = excluded.gender, orientation = excluded.orientation,
    intention = excluded.intention, bio = excluded.bio, job = excluded.job,
    education = excluded.education, city = excluded.city,
    languages = excluded.languages, interests = excluded.interests,
    genres = excluded.genres, animes = excluded.animes,
    exercise = excluded.exercise, drinking = excluded.drinking,
    smoking = excluded.smoking, pets = excluded.pets,
    hidden_fields = excluded.hidden_fields;

  insert into public.settings (user_id, show_me)
  values (uid, coalesce(nullif(data ->> 'show_me', ''), 'everyone'))
  on conflict (user_id) do nothing;
end $$;

/** Define as fotos e a ordem. Os arquivos já precisam estar no Storage. */
create function public.set_photos(paths text[]) returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.me();
begin
  if cardinality(paths) not between 2 and 6
     or cardinality(paths) <> (select count(distinct x) from unnest(paths) x) then
    perform private.fail('invalid_photos');
  end if;
  if exists (select 1 from unnest(paths) x where not exists (
      select 1 from storage.objects o where o.bucket_id = 'photos'
        and o.name = x and x like uid::text || '/%')) then
    perform private.fail('invalid_photos');
  end if;
  delete from public.photos where user_id = uid and not (path = any (paths));
  insert into public.photos (user_id, path, position)
  select uid, x, n - 1 from unnest(paths) with ordinality t (x, n)
  on conflict (path) do update set position = excluded.position;
  perform private.refresh_completion(uid);
end $$;

create function public.save_settings(data jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.me();
begin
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
    read_receipts =
      coalesce((data ->> 'read_receipts')::boolean, s.read_receipts),
    notify = case when jsonb_typeof(data -> 'notify') = 'object' then
      (select jsonb_object_agg(k, coalesce((data -> 'notify' ->> k)::boolean,
          (s.notify ->> k)::boolean, true))
        from unnest(array['like', 'super', 'match', 'message', 'account']) k)
      else s.notify end
  where s.user_id = uid;
end $$;

create function public.set_paused(paused boolean) returns void
language sql security definer set search_path = '' as $$
  update public.profiles
  set status = case when paused then 'paused' else 'active' end
  where id = private.me();
$$;

create function public.set_location(lat double precision, lng double precision)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.me();
begin
  -- Poucas mudanças por dia: dificulta medir a posição de alguém
  -- "andando" com a própria localização.
  perform private.rate('set_location', 6, interval '1 day');
  insert into public.locations as l (user_id, lat, lng)
  values (uid, round(set_location.lat::numeric, 2),
    round(set_location.lng::numeric, 2))
  on conflict (user_id) do update
    set lat = excluded.lat, lng = excluded.lng, updated_at = now();
end $$;

create function public.clear_location() returns void
language sql security definer set search_path = '' as $$
  delete from public.locations where user_id = private.me();
$$;

create function public.accept_terms(version text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  insert into public.consents (user_id, document, version)
  select auth.uid(), d, accept_terms.version
  from unnest(array['terms', 'privacy', 'community']) d
  on conflict do nothing;
end $$;

/** LGPD: cópia de tudo o que guardamos sobre a pessoa. */
create function public.export_my_data() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  perform private.rate('export', 5, interval '1 day');
  return jsonb_build_object(
    'exported_at', now(),
    'account', public.my_account(),
    'email', (select email from auth.users where id = uid),
    'location', (select to_jsonb(l) from public.locations l where user_id = uid),
    'consents', (select jsonb_agg(to_jsonb(c)) from public.consents c
      where user_id = uid),
    'swipes', (select jsonb_agg(jsonb_build_object('target', target,
      'kind', kind, 'created_at', created_at)) from public.swipes
      where actor = uid),
    'matches', (select jsonb_agg(jsonb_build_object('id', id,
      'created_at', created_at, 'ended_at', ended_at)) from public.matches
      where uid in (user_a, user_b)),
    'messages_sent', (select jsonb_agg(jsonb_build_object('match_id', match_id,
      'body', body, 'created_at', created_at)) from public.messages
      where sender = uid),
    'blocks', (select jsonb_agg(blocked) from public.blocks where blocker = uid),
    'reports_made', (select jsonb_agg(jsonb_build_object('reason', reason,
      'details', details, 'created_at', created_at)) from public.reports
      where reporter = uid)
  );
end $$;

/**
 * Apaga a conta e, em cascata, tudo o que é dela. Devolve os arquivos que o
 * aparelho ainda precisa remover do Storage.
 */
create function public.delete_account() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  files jsonb;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if exists (select 1 from public.profiles
      where id = auth.uid() and status in ('suspended', 'banned')) then
    -- Não dá para apagar a conta e voltar para escapar da moderação.
    perform private.fail('account_suspended');
  end if;
  select jsonb_build_object(
    'photos', coalesce(jsonb_agg(o.name) filter (where o.bucket_id = 'photos'), '[]'),
    'chat', coalesce(jsonb_agg(o.name) filter (where o.bucket_id = 'chat'), '[]'))
  into files from storage.objects o
  where (o.bucket_id = 'photos' and o.name like auth.uid()::text || '/%')
     or (o.bucket_id = 'chat' and split_part(o.name, '/', 2) = auth.uid()::text);
  delete from auth.users where id = auth.uid();
  return files;
end $$;

-- ───────────── Descoberta ─────────────

create function public.discover(category text default null, exclude uuid[] default '{}')
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.me();
begin
  perform private.rate('discover', 120, interval '10 minutes');
  update public.profiles set last_active_at = now()
    where id = uid and last_active_at < now() - interval '5 minutes';
  return coalesce((
    -- Pontua só as 300 pessoas mais ativas entre as que combinam: a conta
    -- fica rápida mesmo com muita gente, e perfis parados não dominam.
    with pool as (
      select p.id, p.last_active_at, exists (select 1 from public.swipes s
          where s.actor = p.id and s.target = uid and s.kind = 'super') as super
      from private.candidates(uid) x (id)
      join public.profiles p on p.id = x.id
      where not (x.id = any (exclude[1:50])) and (category is null
        or private.in_category(p.intention, p.interests, category))
      order by super desc, p.last_active_at desc, p.id
      limit 300
    ), best as (
      select pool.*, private.score(uid, pool.id) as score from pool
      order by super desc, score desc, last_active_at desc, id
      limit 12
    )
    select jsonb_agg(private.card(uid, best.id)
        || jsonb_build_object('super_liked_you', best.super)
      order by best.super desc, best.score desc, best.last_active_at desc, best.id)
    from best
  ), '[]');
end $$;

create function public.explore() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.me();
begin
  perform private.rate('explore', 60, interval '10 minutes');
  return (
    with people as materialized (
      select p.intention, p.interests from private.candidates(uid) x (id)
      join public.profiles p on p.id = x.id
    )
    select jsonb_object_agg(c, (select count(*) from people
      where private.in_category(people.intention, people.interests, c)))
    from unnest(array['serious', 'friendship', 'meet', 'travel', 'music',
      'technology', 'movies', 'sports', 'games', 'food']) c
  );
end $$;

create function public.get_profile(target uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  uid uuid := private.me();
begin
  perform private.rate('get_profile', 120, interval '10 minutes');
  if target = uid then return private.card(uid, uid); end if;
  -- Só quem já tem relação comigo; não serve para consultar qualquer pessoa.
  if private.is_blocked(uid, target)
     or not exists (select 1 from public.profiles
       where id = get_profile.target and status in ('active', 'paused'))
     or not (exists (select 1 from public.swipes
         where (actor = get_profile.target and swipes.target = uid and kind <> 'pass')
            or (actor = uid and swipes.target = get_profile.target))
       or exists (select 1 from public.matches where ended_at is null
         and user_a = least(uid, target) and user_b = greatest(uid, target)))
  then
    perform private.fail('not_available');
  end if;
  return private.card(uid, target);
end $$;

create function public.swipe(target uuid, kind text) returns jsonb
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  uid uuid := private.me();
  previous text;
  match uuid;
  my_name text;
begin
  if kind not in ('like', 'pass', 'super') or target = uid then
    perform private.fail('invalid_swipe');
  end if;
  perform private.rate('swipe', 90, interval '1 minute');
  -- As duas pessoas podem se curtir no mesmo instante: uma fila por par
  -- garante que só exista um match e que ele nunca se perca.
  perform pg_advisory_xact_lock(hashtextextended(
    least(uid, target)::text || greatest(uid, target)::text, 0));

  if private.is_blocked(uid, target) or not exists (
      select 1 from public.profiles p where p.id = target
        and p.status = 'active' and p.completed_at is not null)
    or not exists (select 1 from public.profiles p where p.id = uid
        and p.completed_at is not null) then
    perform private.fail('not_available');
  end if;

  select s.kind into previous from public.swipes s
    where s.actor = uid and s.target = swipe.target;
  select m.id into match from public.matches m
    where m.user_a = least(uid, target) and m.user_b = greatest(uid, target);

  -- Repetir a mesma escolha não muda nada nem gera novo aviso. A única troca
  -- aceita é de "passar" para curtir (feita pela tela de curtidas).
  if match is not null or previous in ('like', 'super') or previous = kind then
    return jsonb_build_object('match_id', null, 'repeated', true);
  end if;

  insert into public.swipes (actor, target, kind)
  values (uid, swipe.target, swipe.kind)
  on conflict (actor, target) do update
    set kind = excluded.kind, created_at = excluded.created_at;

  if kind = 'pass' then
    return jsonb_build_object('match_id', null, 'repeated', false);
  end if;

  select first_name into my_name from public.profiles where id = uid;

  if exists (select 1 from public.swipes s where s.actor = swipe.target
      and s.target = uid and s.kind in ('like', 'super')) then
    insert into public.matches (user_a, user_b)
    values (least(uid, target), greatest(uid, target))
    returning id into match;
    delete from public.notifications n
      where n.user_id = uid and n.dedupe = 'like:' || swipe.target;
    perform private.notify(target, 'match', uid, match,
      my_name || ' também curtiu você', 'match:' || match);
    perform private.notify(uid, 'match', target, match,
      (select first_name from public.profiles where id = swipe.target)
        || ' também curtiu você', 'match:' || match);
  else
    perform private.notify(target, kind, uid, null,
      my_name || case when kind = 'super' then ' deu uma supercurtida em você'
        else ' curtiu você' end, 'like:' || uid);
  end if;
  return jsonb_build_object('match_id', match, 'repeated', false);
end $$;

/** Desfaz a última escolha. Um match não volta atrás por aqui. */
create function public.undo_swipe() returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.me();
  last public.swipes;
begin
  perform private.rate('undo', 30, interval '10 minutes');
  select * into last from public.swipes where actor = uid
    order by created_at desc limit 1 for update;
  if last.target is null or exists (select 1 from public.matches
      where user_a = least(uid, last.target)
        and user_b = greatest(uid, last.target)) then
    perform private.fail('nothing_to_undo');
  end if;
  delete from public.swipes where actor = uid and target = last.target;
  delete from public.notifications
    where user_id = last.target and dedupe = 'like:' || uid;
  return last.target;
end $$;

/** Traz de volta quem a pessoa tinha passado. */
create function public.reset_passes() returns int
language plpgsql security definer set search_path = '' as $$
declare
  total int;
begin
  delete from public.swipes where actor = private.me() and kind = 'pass';
  get diagnostics total = row_count;
  return total;
end $$;

-- ───────────── Curtidas e conexões ─────────────

create function public.likes() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.me();
begin
  perform private.rate('likes', 120, interval '10 minutes');
  return jsonb_build_object(
    'received', coalesce((select jsonb_agg(jsonb_build_object(
        'profile', private.card(uid, s.actor), 'kind', s.kind,
        'at', s.created_at) order by s.kind = 'super' desc, s.created_at desc)
      from (select s.* from public.swipes s
        join public.profiles p on p.id = s.actor and p.status = 'active'
        where s.target = uid and s.kind <> 'pass'
          and not private.is_blocked(uid, s.actor)
          and not exists (select 1 from public.swipes x
            where x.actor = uid and x.target = s.actor)
        order by s.created_at desc limit 60) s), '[]'),
    'sent', coalesce((select jsonb_agg(jsonb_build_object(
        'profile', private.card(uid, s.target), 'kind', s.kind,
        'at', s.created_at) order by s.created_at desc)
      from (select s.* from public.swipes s
        join public.profiles p on p.id = s.target and p.status = 'active'
        where s.actor = uid and s.kind <> 'pass'
          and not private.is_blocked(uid, s.target)
          and not exists (select 1 from public.matches m
            where m.user_a = least(uid, s.target)
              and m.user_b = greatest(uid, s.target))
        order by s.created_at desc limit 60) s), '[]')
  );
end $$;

create function public.connections() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  uid uuid := private.me();
begin
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'match_id', m.id, 'matched_at', m.created_at,
      'profile', private.card(uid, o.partner),
      'last', (select jsonb_build_object('body', x.body,
          'image', x.image_path is not null, 'mine', x.sender = uid,
          'deleted', x.deleted_at is not null, 'at', x.created_at)
        from public.messages x where x.match_id = m.id
        order by x.created_at desc, x.id limit 1),
      'unread', (select count(*) from public.messages x
        where x.match_id = m.id and x.sender <> uid and x.deleted_at is null
          and x.created_at > coalesce((select r.last_read_at
            from public.match_reads r where r.match_id = m.id
              and r.user_id = uid), '-infinity'))
      ) order by m.created_at desc)
    from public.matches m
    cross join lateral (select private.match_partner(m.id, uid) as partner) o
    join public.profiles p on p.id = o.partner
      and p.status in ('active', 'paused')
    where uid in (m.user_a, m.user_b) and m.ended_at is null
  ), '[]');
end $$;

create function public.unmatch(match uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.me();
begin
  if private.match_partner(match, uid) is null then
    perform private.fail('not_available');
  end if;
  update public.matches set ended_at = now(), ended_by = uid where id = match;
  -- A outra pessoa não recebe aviso; a conversa só deixa de existir.
  delete from public.notifications where match_id = match;
end $$;

-- ───────────── Mensagens ─────────────

create function public.messages_page(
  match uuid, before timestamptz default null
) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  uid uuid := private.me();
  partner uuid := private.match_partner(match, uid);
begin
  if partner is null then perform private.fail('not_available'); end if;
  return jsonb_build_object(
    'messages', coalesce((select jsonb_agg(jsonb_build_object(
        'id', x.id, 'mine', x.sender = uid, 'body', x.body,
        'image_path', x.image_path, 'reply_to', x.reply_to,
        'at', x.created_at, 'deleted', x.deleted_at is not null,
        'reactions', coalesce((select jsonb_agg(jsonb_build_object(
            'emoji', r.emoji, 'mine', r.user_id = uid))
          from public.message_reactions r where r.message_id = x.id), '[]')
        ) order by x.created_at, x.id)
      from (select * from public.messages
        where match_id = match and (before is null or created_at < before)
        order by created_at desc, id limit 40) x), '[]'),
    -- Confirmação de leitura só quando os dois lados a deixam ligada.
    'read_at', (select r.last_read_at from public.match_reads r
      where r.match_id = match and r.user_id = partner
        and (select bool_and(s.read_receipts) from public.settings s
          where s.user_id in (uid, partner)))
  );
end $$;

create function public.send_message(
  id uuid, match uuid, body text default '', image_path text default null,
  reply_to uuid default null
) returns timestamptz
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  uid uuid := private.me();
  partner uuid := private.match_partner(match, uid);
  existing public.messages;
  sent timestamptz;
begin
  if partner is null then perform private.fail('not_available'); end if;
  -- O id vem do aparelho: reenviar após uma queda de conexão não duplica.
  select * into existing from public.messages m where m.id = send_message.id;
  if existing.id is not null then
    if existing.sender <> uid or existing.match_id <> match then
      perform private.fail('not_available');
    end if;
    return existing.created_at;
  end if;
  perform private.rate('message', 40, interval '1 minute');
  if image_path is not null and (
      image_path not like match::text || '/' || uid::text || '/%'
      or not exists (select 1 from storage.objects o
        where o.bucket_id = 'chat' and o.name = send_message.image_path)) then
    perform private.fail('invalid_image');
  end if;
  if reply_to is not null and not exists (select 1 from public.messages m
      where m.id = send_message.reply_to and m.match_id = match) then
    perform private.fail('not_available');
  end if;
  if trim(coalesce(body, '')) = '' and image_path is null then
    perform private.fail('empty_message');
  end if;
  insert into public.messages (id, match_id, sender, body, image_path, reply_to)
  values (send_message.id, match, uid, trim(coalesce(send_message.body, '')),
    send_message.image_path, send_message.reply_to)
  returning created_at into sent;
  insert into public.match_reads (match_id, user_id) values (match, uid)
    on conflict (match_id, user_id) do update set last_read_at = clock_timestamp();
  perform private.notify(partner, 'message', uid, match,
    (select first_name from public.profiles where profiles.id = uid)
      || ' enviou uma mensagem', 'message:' || match);
  return sent;
end $$;

/** Devolve o caminho da imagem, para o aparelho removê-la do Storage. */
create function public.delete_message(message uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  image text;
begin
  select m.image_path into image from public.messages m where m.id = message;
  update public.messages set body = '', image_path = null, deleted_at = now()
  where id = message and sender = private.me() and deleted_at is null;
  if not found then perform private.fail('not_available'); end if;
  delete from public.message_reactions where message_id = message;
  return image;
end $$;

create function public.react(message uuid, emoji text default null) returns void
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  uid uuid := private.me();
  match uuid;
begin
  select m.match_id into match from public.messages m
    where m.id = message and m.deleted_at is null;
  if match is null or private.match_partner(match, uid) is null then
    perform private.fail('not_available');
  end if;
  perform private.rate('react', 60, interval '1 minute');
  if emoji is null then
    delete from public.message_reactions
      where message_id = message and user_id = uid;
  else
    insert into public.message_reactions (message_id, user_id, match_id, emoji)
    values (message, uid, match, react.emoji)
    on conflict (message_id, user_id) do update set emoji = excluded.emoji;
  end if;
end $$;

create function public.mark_read(match uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.me();
begin
  if private.match_partner(match, uid) is null then
    perform private.fail('not_available');
  end if;
  insert into public.match_reads (match_id, user_id) values (match, uid)
    on conflict (match_id, user_id) do update set last_read_at = clock_timestamp();
  update public.notifications set read_at = now()
    where user_id = uid and match_id = match and read_at is null;
end $$;

-- ───────────── Bloqueio e denúncia ─────────────

create function public.block_user(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.me();
begin
  if target = uid then perform private.fail('not_available'); end if;
  insert into public.blocks (blocker, blocked) values (uid, target)
    on conflict do nothing;
  update public.matches set ended_at = now(), ended_by = uid
    where user_a = least(uid, target) and user_b = greatest(uid, target)
      and ended_at is null;
  delete from public.notifications
    where (user_id = uid and actor = target)
       or (user_id = target and actor = uid);
end $$;

create function public.unblock_user(target uuid) returns void
language sql security definer set search_path = '' as $$
  delete from public.blocks where blocker = private.me() and blocked = target;
$$;

create function public.blocked_users() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', p.id,
    'name', p.first_name, 'at', b.created_at) order by b.created_at desc), '[]')
  from public.blocks b join public.profiles p on p.id = b.blocked
  where b.blocker = private.me();
$$;

create function public.report_user(
  target uuid, reason text, details text default '', message uuid default null
) returns void
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  uid uuid := private.me();
  excerpt text;
begin
  if target = uid or not exists (select 1 from public.profiles
      where id = target) then
    perform private.fail('not_available');
  end if;
  perform private.rate('report', 20, interval '1 day');
  if message is not null then
    select case when m.image_path is not null then '[imagem] ' else '' end
        || m.body into excerpt
      from public.messages m join public.matches x on x.id = m.match_id
      where m.id = message and m.sender = target
        and uid in (x.user_a, x.user_b);
    if excerpt is null then perform private.fail('not_available'); end if;
  end if;
  insert into public.reports (reporter, reported, message_id, message_excerpt,
    reason, details)
  values (uid, target, message, excerpt, report_user.reason,
    trim(coalesce(report_user.details, '')))
  on conflict (reporter, reported, reason) where status = 'open' do nothing;
end $$;

-- ───────────── Notificações ─────────────

create function public.my_notifications() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', n.id, 'type', n.type,
      'text', n.text, 'match_id', n.match_id, 'actor', n.actor,
      'photo', (select f.path from public.photos f where f.user_id = n.actor
        and f.moderation <> 'rejected' order by f.position limit 1),
      'at', n.created_at, 'read', n.read_at is not null)
    order by n.created_at desc), '[]')
  from (select * from public.notifications where user_id = private.me()
    order by created_at desc limit 50) n;
$$;

create function public.read_notifications() returns void
language sql security definer set search_path = '' as $$
  update public.notifications set read_at = now()
  where user_id = private.me() and read_at is null;
$$;

-- ───────────── Moderação ─────────────

create function private.staff_only() returns uuid
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from private.staff where user_id = auth.uid()) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return auth.uid();
end $$;

create function public.admin_overview() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.staff_only();
  return jsonb_build_object(
    'users', (select count(*) from public.profiles),
    'complete', (select count(*) from public.profiles
      where completed_at is not null),
    'active_7d', (select count(*) from public.profiles
      where last_active_at > now() - interval '7 days'),
    'paused', (select count(*) from public.profiles where status = 'paused'),
    'suspended', (select count(*) from public.profiles
      where status = 'suspended'),
    'banned', (select count(*) from public.profiles where status = 'banned'),
    'matches', (select count(*) from public.matches),
    'messages_7d', (select count(*) from public.messages
      where created_at > now() - interval '7 days'),
    'open_reports', (select count(*) from public.reports where status = 'open'),
    'pending_photos', (select count(*) from public.photos
      where moderation = 'pending')
  );
end $$;

create function public.admin_queue() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.staff_only();
  return jsonb_build_object(
    'reports', coalesce((select jsonb_agg(jsonb_build_object(
        'id', r.id, 'reason', r.reason, 'details', r.details,
        'excerpt', r.message_excerpt, 'at', r.created_at,
        'reported', r.reported, 'name', p.first_name, 'status', p.status,
        'total', r.total, 'photos', (select jsonb_agg(f.path order by f.position)
          from public.photos f where f.user_id = r.reported))
        order by r.reason = 'underage' desc, r.total desc, r.created_at)
      from (select x.*, (select count(distinct y.reporter)
            from public.reports y where y.reported = x.reported) as total
          from public.reports x where x.status = 'open'
          order by x.created_at limit 50) r
      join public.profiles p on p.id = r.reported), '[]'),
    'photos', coalesce((select jsonb_agg(jsonb_build_object('id', f.id,
        'path', f.path, 'user', f.user_id, 'name', p.first_name)
        order by f.created_at)
      from (select * from public.photos where moderation = 'pending'
        order by created_at limit 30) f
      join public.profiles p on p.id = f.user_id), '[]'),
    'restricted', coalesce((select jsonb_agg(jsonb_build_object('id', p.id,
        'name', p.first_name, 'status', p.status) order by p.updated_at desc)
      from public.profiles p where p.status in ('suspended', 'banned')), '[]'),
    'audit', coalesce((select jsonb_agg(jsonb_build_object('action', a.action,
        'subject', a.subject, 'details', a.details, 'at', a.created_at)
        order by a.created_at desc)
      from (select * from private.audit_log order by created_at desc
        limit 50) a), '[]')
  );
end $$;

create function public.admin_set_status(target uuid, new_status text, note text)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  staff uuid := private.staff_only();
begin
  if new_status not in ('active', 'suspended', 'banned')
     or exists (select 1 from private.staff where user_id = target) then
    perform private.fail('not_available');
  end if;
  update public.profiles set status = new_status where id = target;
  if not found then perform private.fail('not_available'); end if;
  if new_status <> 'active' then
    -- Encerra as sessões abertas; o acesso cai no próximo pedido.
    delete from auth.sessions where user_id = target;
  end if;
  insert into private.audit_log (staff_id, action, subject, details)
  values (staff, 'status:' || new_status, target,
    jsonb_build_object('note', left(note, 300)));
end $$;

create function public.admin_resolve(report uuid, actioned boolean, note text)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  staff uuid := private.staff_only();
  who uuid;
begin
  update public.reports set
    status = case when actioned then 'actioned' else 'dismissed' end,
    resolution = left(note, 300), reviewed_by = (select id from public.profiles
      where id = staff), reviewed_at = now()
  where id = report and status = 'open' returning reported into who;
  if who is null then perform private.fail('not_available'); end if;
  insert into private.audit_log (staff_id, action, subject, details)
  values (staff, case when actioned then 'report:actioned'
    else 'report:dismissed' end, who,
    jsonb_build_object('report', report, 'note', left(note, 300)));
end $$;

create function public.admin_review_photo(photo uuid, approve boolean)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  staff uuid := private.staff_only();
  who uuid;
begin
  update public.photos set
    moderation = case when approve then 'approved' else 'rejected' end
  where id = photo returning user_id into who;
  if who is null then perform private.fail('not_available'); end if;
  if not approve then
    perform private.refresh_completion(who);
    perform private.notify(who, 'account', null, null,
      'Uma das suas fotos foi removida por não seguir as diretrizes',
      'photo:' || photo);
  end if;
  insert into private.audit_log (staff_id, action, subject, details)
  values (staff, case when approve then 'photo:approved'
    else 'photo:rejected' end, who, jsonb_build_object('photo', photo));
end $$;

-- ───────────── Permissões ─────────────

revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;

grant execute on function
  public.my_account(), public.save_profile(jsonb), public.set_photos(text[]),
  public.save_settings(jsonb), public.set_paused(boolean),
  public.set_location(double precision, double precision),
  public.clear_location(), public.accept_terms(text),
  public.export_my_data(), public.delete_account(),
  public.discover(text, uuid[]), public.explore(), public.get_profile(uuid),
  public.swipe(uuid, text), public.undo_swipe(), public.reset_passes(),
  public.likes(), public.connections(), public.unmatch(uuid),
  public.messages_page(uuid, timestamptz),
  public.send_message(uuid, uuid, text, text, uuid),
  public.delete_message(uuid), public.react(uuid, text),
  public.mark_read(uuid), public.block_user(uuid), public.unblock_user(uuid),
  public.blocked_users(), public.report_user(uuid, text, text, uuid),
  public.my_notifications(), public.read_notifications(),
  public.admin_overview(), public.admin_queue(),
  public.admin_set_status(uuid, text, text),
  public.admin_resolve(uuid, boolean, text),
  public.admin_review_photo(uuid, boolean)
to authenticated;
