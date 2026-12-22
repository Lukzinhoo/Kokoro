-- Ficha otaku no perfil e universos de anime em Explorar.

alter table public.profiles
  add column archetype text not null default ''
    check (char_length(archetype) <= 20),
  add column watch_mode text not null default ''
    check (watch_mode in ('', 'sub', 'dub', 'both')),
  add column favorite_character text not null default ''
    check (char_length(favorite_character) <= 40);

/** O que `viewer` pode ver de `target`. Campos ocultos nem saem do banco. */
create or replace function private.card(viewer uuid, target uuid) returns jsonb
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
    'archetype', p.archetype,
    'watch_mode', p.watch_mode,
    'favorite_character', p.favorite_character,
    'photos', coalesce((select jsonb_agg(f.path order by f.position)
      from public.photos f
      where f.user_id = p.id and f.moderation <> 'rejected'), '[]'),
    'score', private.score(viewer, target)
  )
  from p;
$$;

create or replace function public.save_profile(data jsonb) returns void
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
    genres, animes, exercise, drinking, smoking, pets, hidden_fields,
    archetype, watch_mode, favorite_character)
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
      else coalesce(old.hidden_fields, '{}') end,
    coalesce(data ->> 'archetype', old.archetype, ''),
    coalesce(data ->> 'watch_mode', old.watch_mode, ''),
    trim(coalesce(data ->> 'favorite_character', old.favorite_character, ''))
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
    hidden_fields = excluded.hidden_fields, archetype = excluded.archetype,
    watch_mode = excluded.watch_mode,
    favorite_character = excluded.favorite_character;

  insert into public.settings (user_id, show_me)
  values (uid, coalesce(nullif(data ->> 'show_me', ''), 'everyone'))
  on conflict (user_id) do nothing;
end $$;

/** Mesmas regras de CATEGORIES em src/domain/options.ts. */
-- Sem `set search_path` para o Postgres embutir a conta na consulta (é o que a
-- deixa rápida). Não é `security definer` e só usa operadores nativos.
create function private.in_category(
  person public.profiles, my_animes text[], category text
) returns boolean language sql immutable as $$
  select case category
    when 'same_anime' then person.anime_keys && my_animes
    when 'battle' then person.genres && array['action', 'adventure', 'shounen']
    when 'love' then person.genres && array['romance', 'shoujo', 'josei']
    when 'isekai' then person.genres
      && array['isekai', 'fantasy', 'supernatural']
    when 'daily' then person.genres && array['comedy', 'slice_of_life']
    when 'dark' then person.genres
      && array['mystery', 'horror', 'psychological', 'seinen']
    when 'mecha' then person.genres && array['mecha', 'sci_fi']
    when 'cosplay' then person.interests && array['cosplay']
    when 'manga' then person.interests && array['manga', 'drawing']
    when 'japan' then person.interests && array['japan']
    when 'serious' then person.intention = 'serious'
    when 'friendship' then person.intention = 'friendship'
    when 'meet' then person.intention in ('discovering', 'casual')
    when 'travel' then person.interests && array['travel']
    when 'music' then person.interests && array['music', 'instruments', 'kpop']
    when 'technology' then person.interests && array['technology']
    when 'movies' then person.interests && array['movies']
    when 'sports' then person.interests && array['sports', 'gym']
    when 'games' then person.interests && array['games', 'rpg']
    when 'food' then person.interests && array['food']
    else false end;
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
          where s.actor = p.id and s.target = uid and s.kind = 'super') as super
      from private.candidates(uid) x (id)
      join public.profiles p on p.id = x.id
      where not (x.id = any (exclude[1:50])) and (category is null
        or private.in_category(p, my_animes, category))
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

create or replace function public.explore() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.me();
  my_animes text[] := (select anime_keys from public.profiles where id = uid);
begin
  perform private.rate('explore', 60, interval '10 minutes');
  return (
    with people as materialized (
      select p as person from private.candidates(uid) x (id)
      join public.profiles p on p.id = x.id
    )
    select jsonb_object_agg(c, (select count(*) from people
      where private.in_category(people.person, my_animes, c)))
    from unnest(array['same_anime', 'battle', 'love', 'isekai', 'daily',
      'dark', 'mecha', 'cosplay', 'manga', 'japan', 'serious', 'friendship',
      'meet', 'travel', 'music', 'technology', 'movies', 'sports', 'games',
      'food']) c
  );
end $$;

drop function private.in_category(text, text[], text);
revoke execute on all functions in schema private from public, anon, authenticated;
