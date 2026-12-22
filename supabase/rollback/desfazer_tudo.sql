-- ATENÇÃO: apaga todas as tabelas e dados do Kokoro (as contas em auth.users
-- e os arquivos do Storage ficam). Rode só com backup e de propósito.
-- Não é uma migração: fica fora da pasta migrations para nunca rodar sozinho.
begin;
drop policy if exists "ouvir canal do meu match" on realtime.messages;
drop policy if exists "falar no canal do meu match" on realtime.messages;
drop policy if exists "enviar minhas fotos" on storage.objects;
drop policy if exists "ver fotos permitidas" on storage.objects;
drop policy if exists "apagar minhas fotos" on storage.objects;
drop policy if exists "enviar imagem no meu match" on storage.objects;
drop policy if exists "ver imagens do meu match" on storage.objects;
drop policy if exists "apagar minhas imagens" on storage.objects;
drop table if exists public.notifications, public.reports, public.blocks,
  public.match_reads, public.message_reactions, public.messages,
  public.matches, public.swipes, public.consents, public.locations,
  public.settings, public.photos, public.profiles cascade;
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig from pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.proname in (
      'my_account','save_profile','set_photos','save_settings','set_paused',
      'set_location','clear_location','accept_terms','export_my_data',
      'delete_account','discover','explore','get_profile','swipe','undo_swipe',
      'reset_passes','likes','connections','unmatch','messages_page',
      'send_message','delete_message','react','mark_read','block_user',
      'unblock_user','blocked_users','report_user','my_notifications',
      'read_notifications','admin_overview','admin_queue','admin_set_status',
      'admin_resolve','admin_review_photo','choose_plan','save_style',
      'boost_profile','is_my_match','can_view_photo')
  loop execute 'drop function ' || f.sig; end loop;
end $$;
drop schema if exists private cascade;
delete from supabase_migrations.schema_migrations
  where version in ('20261222000100', '20261222000200', '20261222000300',
    '20261222000400', '20261222000500');
commit;
