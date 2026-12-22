/**
 * Build do Vercel: liga o app ao Supabase criado pelo Vercel Marketplace,
 * instala ou atualiza o banco e gera a versão web.
 *
 * No Vercel o banco é obrigatório (a prévia sem ele só mostra uma ajuda), para o site nunca ir ao ar com perfis
 * fictícios por engano (KOKORO_DEMO=1 libera a demonstração). Fora dele,
 * sem banco, gera a demonstração.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';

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

/** Só os nomes: os valores são secretos e o registro pode ser copiado. */
function listNames() {
  const names = Object.keys(process.env)
    .filter((name) => /SUPABASE|POSTGRES|DATABASE_URL|PGHOST/.test(name))
    .sort();
  return names.length > 0 ? names.join(', ') : 'nenhuma';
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

/** Prévia sem banco: em vez de só falhar, uma página diz o que falta. */
function writeHelpPage(missing) {
  const item = (text) => `<li>${text}</li>`;
  fs.rmSync('dist', { recursive: true, force: true });
  fs.mkdirSync('dist');
  fs.writeFileSync(
    'dist/index.html',
    `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex" />
    <title>Kokoro: falta ligar o banco</title>
    <style>
      body { margin: 0; padding: 40px 20px; background: #121017; color: #fff; font: 18px/1.6 system-ui, sans-serif; }
      main { max-width: 620px; margin: auto; }
      h1 { font-size: 30px; line-height: 1.2; }
      strong { color: #ff6fa3; }
      li { margin-bottom: 10px; }
      small { color: #a29bb0; }
    </style>
  </head>
  <body>
    <main>
      <h1>Falta ligar o banco ao Kokoro</h1>
      <p>O Vercel não entregou ao projeto: <strong>${missing.join(', ')}</strong>.</p>
      <ol>
        ${[
          'No Vercel, abra o projeto <strong>kokoro</strong> e entre em <strong>Storage</strong>.',
          'Abra o banco <strong>Supabase</strong>. Se não houver nenhum, crie um no plano Free.',
          'Use <strong>Connect Project</strong> e escolha <strong>kokoro</strong>.',
          'Marque <strong>Production</strong> e <strong>Preview</strong> e confirme.',
          'Peça uma prévia nova: esta página não muda sozinha.',
        ]
          .map(item)
          .join('\n        ')}
      </ol>
      <p><small>Variáveis de banco recebidas: ${listNames()}.</small></p>
    </main>
  </body>
</html>
`,
  );
}

if (process.env.VERCEL && process.env.KOKORO_DEMO !== '1') {
  const missing = [
    !url && 'a URL do Supabase',
    !key && 'a chave pública',
    !database && 'o endereço do banco (POSTGRES_URL_NON_POOLING)',
  ].filter(Boolean);
  if (missing.length > 0) {
    const message = `faltou ${missing.join(', ')}. Ligue o banco ao projeto em Storage, para Production e Preview.`;
    if (process.env.VERCEL_ENV === 'production') {
      stop(`${message}\nKokoro: variáveis de banco recebidas: ${listNames()}.`);
    }
    writeHelpPage(missing);
    console.log(`\nKokoro: ${message}\nA prévia mostra como resolver.\n`);
    process.exit(0);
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
