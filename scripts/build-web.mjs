/**
 * Build do Vercel. Sem banco ligado, gera a demonstração. Se um dia houver
 * um Supabase ligado ao projeto, usa as chaves dele, instala ou atualiza as
 * tabelas e gera o app com servidor.
 *
 * Para usar o banco que vem no código, veja `npm run local`.
 */
import { spawnSync } from 'node:child_process';

import { migrate } from './migrate.mjs';

/**
 * Primeira variável preenchida. Aceita um prefixo, porque o Vercel deixa
 * escolher um ao ligar o banco (STORAGE_SUPABASE_URL, por exemplo).
 */
function env(...names) {
  const filled = Object.keys(process.env)
    .filter((name) => process.env[name]?.trim())
    .sort();
  for (const name of names) {
    const found =
      filled.find((item) => item === name) ??
      filled.find((item) => item.endsWith(`_${name}`));
    if (found) {
      return process.env[found].trim();
    }
  }
  return '';
}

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
    stop(
      `não foi possível preparar o banco: ${[error.message, error.code, error.detail, error.hint, error.where].filter(Boolean).join(' | ')}`,
    );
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
