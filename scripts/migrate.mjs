/**
 * Aplica as migrações pendentes de supabase/migrations em uma transação.
 * Usa a mesma tabela de controle da CLI do Supabase.
 */
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../supabase');

async function connect(address) {
  const { default: pg } = await import('pg');
  const url = new URL(address);
  // O certificado do Supabase é próprio: confere com o arquivo oficial em
  // vez de aceitar qualquer um.
  url.search = '';
  const local = ['localhost', '127.0.0.1'].includes(url.hostname);
  const client = new pg.Client({
    connectionString: url.toString(),
    connectionTimeoutMillis: 20000,
    ssl: local
      ? false
      : { ca: fs.readFileSync(path.join(root, 'prod-ca-2021.crt'), 'utf8') },
  });
  await client.connect();
  return client;
}

/** `db.exec` roda vários comandos; `db.query` roda um, com parâmetros. */
export async function applyMigrations(db, { onlyIfEmpty = false } = {}) {
  await db.exec(`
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
  await db.exec('begin');
  try {
    for (const file of pending) {
      await db.exec(
        fs.readFileSync(path.join(root, 'migrations', file), 'utf8'),
      );
      const [version, ...name] = file.replace('.sql', '').split('_');
      await db.query(
        'insert into supabase_migrations.schema_migrations (version, name) values ($1, $2)',
        [version, name.join('_')],
      );
      console.log(`Kokoro: banco atualizado com ${file}`);
    }
    await db.exec("notify pgrst, 'reload schema'");
    await db.exec('commit');
  } catch (error) {
    await db.exec('rollback');
    throw error;
  }
}

/** Banco remoto, pelo endereço de conexão. */
export async function migrate(address, options) {
  const client = await connect(address);
  try {
    // Dois builds ao mesmo tempo: o segundo espera e não encontra nada.
    await client.query('select pg_advisory_lock(20261222)');
    await applyMigrations(
      {
        exec: (sql) => client.query(sql),
        query: (sql, values) => client.query(sql, values),
      },
      options,
    );
  } finally {
    await client.end();
  }
}
