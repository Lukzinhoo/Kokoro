/**
 * Aplica as migrações pendentes de supabase/migrations, cada uma em uma
 * transação. Usa a mesma tabela de controle da CLI do Supabase.
 */
import fs from 'node:fs';
import path from 'node:path';

import pg from 'pg';

const root = path.resolve(import.meta.dirname, '../supabase');

function connect(address) {
  const url = new URL(address);
  // O certificado do Supabase é próprio: confere com o arquivo oficial em
  // vez de aceitar qualquer um.
  url.search = '';
  const local = ['localhost', '127.0.0.1'].includes(url.hostname);
  return new pg.Client({
    connectionString: url.toString(),
    connectionTimeoutMillis: 20000,
    ssl: local
      ? false
      : { ca: fs.readFileSync(path.join(root, 'prod-ca-2021.crt'), 'utf8') },
  });
}

export async function migrate(address, { onlyIfEmpty = false } = {}) {
  const db = connect(address);
  await db.connect();
  try {
    // Dois builds ao mesmo tempo: o segundo espera e não encontra nada.
    await db.query('select pg_advisory_lock(20261222)');
    await db.query(`
      create schema if not exists supabase_migrations;
      create table if not exists supabase_migrations.schema_migrations (
        version text primary key, statements text[], name text
      );
    `);
    const { rows } = await db.query(
      'select version from supabase_migrations.schema_migrations',
    );
    const done = new Set(rows.map((row) => row.version));
    const pending = fs
      .readdirSync(path.join(root, 'migrations'))
      .filter((file) => file.endsWith('.sql') && !done.has(file.split('_')[0]))
      .sort();

    if (pending.length === 0) {
      console.log('Kokoro: banco em dia.');
      return;
    }
    if (onlyIfEmpty && done.size > 0) {
      console.log(
        `Kokoro: ${pending.length} mudança(s) no banco aguardando a publicação.`,
      );
      return;
    }

    // Tudo ou nada: uma falha não deixa o banco pela metade.
    await db.query('begin');
    try {
      for (const file of pending) {
        await db.query(
          fs.readFileSync(path.join(root, 'migrations', file), 'utf8'),
        );
        const [version, ...name] = file.replace('.sql', '').split('_');
        await db.query(
          'insert into supabase_migrations.schema_migrations (version, name) values ($1, $2)',
          [version, name.join('_')],
        );
        console.log(`Kokoro: banco atualizado com ${file}`);
      }
      await db.query("notify pgrst, 'reload schema'");
      await db.query('commit');
    } catch (error) {
      await db.query('rollback');
      throw error;
    }
  } finally {
    await db.end();
  }
}
