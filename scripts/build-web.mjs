/**
 * Build do Vercel: liga o app ao Supabase criado pelo Vercel Marketplace,
 * instala ou atualiza o banco e gera a versão web.
 *
 * No Vercel o banco é obrigatório, para o site nunca ir ao ar com perfis
 * fictícios por engano (KOKORO_DEMO=1 libera a demonstração). Fora dele,
 * sem banco, gera a demonstração.
 */
import { Buffer } from 'node:buffer';
import { spawnSync } from 'node:child_process';

import { migrate } from './migrate.mjs';

const env = (...names) =>
  names.map((name) => process.env[name]?.trim()).find(Boolean) ?? '';

const url = env(
  'EXPO_PUBLIC_SUPABASE_URL',
  'SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_URL',
);
const key = env(
  'EXPO_PUBLIC_SUPABASE_ANON_KEY',
  'SUPABASE_PUBLISHABLE_KEY',
  'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
  'SUPABASE_ANON_KEY',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
);
const database = env('POSTGRES_URL_NON_POOLING');

function stop(message) {
  console.error(`\nKokoro: ${message}\n`);
  process.exit(1);
}

/** Uma chave secreta aqui iria parar no navegador de todo mundo. */
function isSecret(value) {
  if (value.startsWith('sb_secret_')) {
    return true;
  }
  try {
    const payload = Buffer.from(value.split('.')[1], 'base64url').toString();
    return JSON.parse(payload).role !== 'anon';
  } catch {
    return !value.startsWith('sb_publishable_');
  }
}

if (process.env.VERCEL && process.env.KOKORO_DEMO !== '1') {
  const missing = [
    !url && 'a URL do Supabase',
    !key && 'a chave pública',
    !database && 'o endereço do banco (POSTGRES_URL_NON_POOLING)',
  ].filter(Boolean);
  if (missing.length > 0) {
    stop(
      `faltou ${missing.join(', ')}. Ligue o banco ao projeto em Storage, para Production e Preview.`,
    );
  }
}
if (Boolean(url) !== Boolean(key)) {
  stop('falta a URL ou a chave pública do Supabase.');
}
if (key && isSecret(key)) {
  stop('a chave configurada não é a pública. O build foi cancelado.');
}

if (url && database) {
  try {
    // Prévias usam o mesmo banco do site: elas só fazem a primeira
    // instalação. Mudanças no banco entram com a publicação na main.
    await migrate(database, {
      onlyIfEmpty: process.env.VERCEL_ENV !== 'production',
    });
  } catch (error) {
    stop(`não foi possível preparar o banco: ${error.message}`);
  }
}
console.log(`Kokoro: gerando ${url ? 'com servidor' : 'a demonstração'}.`);

const { status } = spawnSync(
  'npx',
  ['expo', 'export', '-p', 'web', ...process.argv.slice(2)],
  {
    stdio: 'inherit',
    env: {
      ...process.env,
      EXPO_PUBLIC_SUPABASE_URL: url,
      EXPO_PUBLIC_SUPABASE_ANON_KEY: key,
    },
  },
);
process.exit(status ?? 1);
