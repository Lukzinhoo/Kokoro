-- Kokoro: tempo real e arquivos.

/** O match do texto informado é meu e está ativo? Usada só pelas políticas. */
create function public.is_my_match(match text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
begin
  if match !~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then
    return false;
  end if;
  return private.match_partner(match::uuid, auth.uid()) is not null;
end $$;

/** Posso ver a foto de perfil deste caminho? */
create function public.can_view_photo(object text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.photos f join public.profiles p on p.id = f.user_id
    where f.path = object and f.moderation <> 'rejected'
      and p.status in ('active', 'paused')
      and not private.is_blocked(p.id, auth.uid())
      and exists (select 1 from public.profiles me where me.id = auth.uid()
        and me.status in ('active', 'paused'))
  ) or exists (select 1 from private.staff where user_id = auth.uid());
$$;

revoke execute on function public.is_my_match(text),
  public.can_view_photo(text) from public, anon;
grant execute on function public.is_my_match(text),
  public.can_view_photo(text) to authenticated;

create policy "mensagens dos meus matches" on public.messages
  for select to authenticated using (public.is_my_match(match_id::text));
create policy "reações dos meus matches" on public.message_reactions
  for select to authenticated using (public.is_my_match(match_id::text));
create policy "meus avisos" on public.notifications
  for select to authenticated using (user_id = (select auth.uid()));

alter publication supabase_realtime
  add table public.messages, public.message_reactions, public.notifications;

-- "Digitando" e "leu agora": canais privados `match:<id>`.
create policy "ouvir canal do meu match" on realtime.messages
  for select to authenticated using (
    (select realtime.topic()) like 'match:%'
    and public.is_my_match(substr((select realtime.topic()), 7)));
create policy "falar no canal do meu match" on realtime.messages
  for insert to authenticated with check (
    (select realtime.topic()) like 'match:%'
    and public.is_my_match(substr((select realtime.topic()), 7)));

-- Baldes privados: só links assinados e temporários, só JPEG, até 5 MB.
insert into storage.buckets
  (id, name, public, file_size_limit, allowed_mime_types)
values
  ('photos', 'photos', false, 5242880, array['image/jpeg']),
  ('chat', 'chat', false, 5242880, array['image/jpeg'])
on conflict (id) do update set public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "enviar minhas fotos" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'photos'
    and name ~ ('^' || (select auth.uid())::text || '/[0-9a-f-]{36}\.jpg$'));
create policy "ver fotos permitidas" on storage.objects
  for select to authenticated using (
    bucket_id = 'photos'
    and ((storage.foldername(name))[1] = (select auth.uid())::text
      or public.can_view_photo(name)));
create policy "apagar minhas fotos" on storage.objects
  for delete to authenticated using (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "enviar imagem no meu match" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'chat'
    and public.is_my_match((storage.foldername(name))[1])
    and (storage.foldername(name))[2] = (select auth.uid())::text);
create policy "ver imagens do meu match" on storage.objects
  for select to authenticated using (
    bucket_id = 'chat'
    and (public.is_my_match((storage.foldername(name))[1])
      or (storage.foldername(name))[2] = (select auth.uid())::text));
create policy "apagar minhas imagens" on storage.objects
  for delete to authenticated using (
    bucket_id = 'chat'
    and (storage.foldername(name))[2] = (select auth.uid())::text);
