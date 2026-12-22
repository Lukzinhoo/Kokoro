/** Postgres embutido (PGlite), gravado em uma pasta do projeto. */
import fs from 'node:fs';
import path from 'node:path';

import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';

import { applyMigrations } from '../migrate.mjs';

/** Tabelas que o app acompanha em tempo real e suas chaves. */
export const WATCHED = {
  messages: ['id'],
  message_reactions: ['message_id', 'user_id'],
  notifications: ['id'],
};

/** `copy`: cópia de segurança que substitui um banco novo. */
export async function openDatabase(folder, copy) {
  const db = await PGlite.create({
    dataDir: folder,
    extensions: { pgcrypto },
    ...(copy && { loadDataDir: new Blob([fs.readFileSync(copy)]) }),
  });
  const { rows } = await db.query("select to_regclass('auth.users') as found");
  if (!rows[0].found) {
    await db.exec(
      fs.readFileSync(path.join(import.meta.dirname, 'bootstrap.sql'), 'utf8'),
    );
  }
  await db.exec(
    fs.readFileSync(path.join(import.meta.dirname, 'server.sql'), 'utf8'),
  );
  await applyMigrations(db);

  // No Supabase as mudanças vêm da replicação; aqui, de gatilhos.
  await db.exec(`
    create schema if not exists local;
    create or replace function local.announce() returns trigger
    language plpgsql security definer as $$
    begin
      perform pg_notify('kokoro_changes', json_build_object(
        'table', tg_table_name, 'type', tg_op,
        'row', (select json_object_agg(k, v) from jsonb_each_text(
          to_jsonb(case when tg_op = 'DELETE' then old else new end)) x (k, v)
          where k in ('id', 'message_id', 'user_id', 'match_id')))::text);
      return null;
    end $$;
    ${Object.keys(WATCHED)
      .map(
        (table) => `
    create or replace trigger local_announce
      after insert or update or delete on public.${table}
      for each row execute function local.announce();`,
      )
      .join('')}
  `);

  return {
    raw: db,
    /**
     * Roda como a pessoa do token, com as mesmas permissões e regras de
     * acesso que ela teria no Supabase.
     */
    as(claims, run, settings = {}) {
      return db.transaction(async (tx) => {
        await tx.query(
          `select set_config('request.jwt.claims', $1, true),
                  set_config('realtime.topic', $2, true)`,
          [claims ? JSON.stringify(claims) : '', settings.topic ?? ''],
        );
        await tx.exec(`set local role ${claims ? 'authenticated' : 'anon'}`);
        return run(tx);
      });
    },
    onChange: (listener) =>
      db.listen('kokoro_changes', (payload) => listener(JSON.parse(payload))),
    close: () => db.close(),
  };
}
