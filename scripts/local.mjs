/**
 * Kokoro completo neste computador, com banco próprio e sem internet:
 *
 *   npm run local
 *   npm run local -- --moderador=voce@exemplo.com
 *   npm run local -- --rede         outros aparelhos do mesmo Wi-Fi
 *   npm run local -- --porta=5000
 *   npm run local -- --abrir        abre o navegador sozinho
 *   npm run local -- --sem-build    reaproveita a última versão gerada
 *
 *   npm run local -- --restaurar=2026-12-22T03-00-00.tar.gz
 *
 * Só para testes: o código de confirmação é sempre 123456. Para abrir na
 * internet, com e-mails de verdade, veja docs/HOSPEDAGEM.md.
 */
import { spawn, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';

import { openDatabase } from './local/database.mjs';
import { createApi, createTokens } from './local/http.mjs';
import {
  createCodes,
  createMailer,
  onlineConfig,
  startRoutine,
} from './local/online.mjs';
import { attachRealtime } from './local/realtime.mjs';

const root = path.resolve(import.meta.dirname, '..');
const option = (name) => {
  const found = process.argv.find((arg) => arg.split('=')[0] === `--${name}`);
  return found && (found.split('=')[1] ?? true);
};
const isOnline = process.env.KOKORO_ONLINE === '1';
const port = Number(option('porta') ?? process.env.PORT ?? 4190);
const data = path.resolve(root, process.env.KOKORO_DATA ?? '.kokoro-local');
const folder = isOnline ? 'dist-online' : 'dist-local';
const dist = path.join(root, folder);
const files = path.join(data, 'fotos');
const backups = path.join(data, 'copias');

if (!option('sem-build') || !fs.existsSync(path.join(dist, 'index.html'))) {
  console.log('Kokoro: preparando o app. A primeira vez demora mais.');
  const { status } = spawnSync(
    'npx',
    ['expo', 'export', '-p', 'web', '--output-dir', folder],
    {
      cwd: root,
      stdio: ['ignore', 'ignore', 'inherit'],
      shell: process.platform === 'win32',
      env: {
        ...process.env,
        CI: '1',
        EXPO_PUBLIC_SUPABASE_URL: isOnline ? 'mesmo-endereco' : 'local',
        EXPO_PUBLIC_SUPABASE_ANON_KEY: 'local',
      },
    },
  );
  if (status !== 0) {
    process.exit(status ?? 1);
  }
}
if (option('so-build')) {
  process.exit(0);
}

let online = null;
try {
  online = onlineConfig(process.env, data);
} catch (error) {
  console.error(`Kokoro: ${error.message}`);
  process.exit(1);
}
fs.mkdirSync(files, { recursive: true });

// Muda por instalação; guardado para as sessões valerem após reiniciar.
const secretFile = path.join(data, 'segredo');
if (!fs.existsSync(secretFile)) {
  fs.writeFileSync(secretFile, crypto.randomBytes(48).toString('hex'), {
    mode: 0o600,
  });
}
const secret = fs.readFileSync(secretFile, 'utf8');
const tokens = createTokens(secret);

/**
 * Volta o banco para uma cópia. O atual não é apagado, só muda de nome. A
 * marca evita restaurar de novo a cada reinício.
 */
function takeCopy() {
  const name = option('restaurar') ?? process.env.KOKORO_RESTAURAR;
  const mark = path.join(data, 'restaurado');
  if (!name || (fs.existsSync(mark) && fs.readFileSync(mark, 'utf8') === name)) {
    return undefined;
  }
  const copy = path.join(backups, path.basename(String(name)));
  if (!fs.existsSync(copy) || !fs.statSync(copy).isFile()) {
    console.error(`Kokoro: não existe a cópia ${name} em ${backups}.`);
    process.exit(1);
  }
  const current = path.join(data, 'banco');
  if (fs.existsSync(current)) {
    fs.renameSync(current, `${current}-antes-${Date.now()}`);
  }
  console.log(`Kokoro: restaurando ${name}.`);
  return { copy, done: () => fs.writeFileSync(mark, String(name)) };
}
const restoring = takeCopy();
const database = await openDatabase(path.join(data, 'banco'), restoring?.copy);
restoring?.done();

const moderator = option('moderador') ?? process.env.KOKORO_MODERADOR;
if (typeof moderator === 'string') {
  const { rows } = await database.raw.query(
    `insert into private.staff (user_id)
     select id from auth.users where email = $1
     on conflict (user_id) do update set role = excluded.role returning user_id`,
    [moderator.toLowerCase()],
  );
  console.log(
    rows.length > 0
      ? `Kokoro: ${moderator} tem acesso à moderação.`
      : `Kokoro: não há conta com o e-mail ${moderator}. Crie a conta e rode de novo.`,
  );
}

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.css': 'text/css; charset=utf-8',
  '.ttf': 'font/ttf',
};
const headers = Object.fromEntries(
  JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'))
    .headers[0].headers.filter(
      ({ key }) => isOnline || key !== 'Strict-Transport-Security',
    )
    .map(({ key, value }) => [key, value]),
);

/** Arquivos do app já comprimidos: não mudam enquanto o servidor roda. */
const ready = new Map();
function load(file) {
  if (!ready.has(file)) {
    let content = fs.readFileSync(file);
    const text = /\.(html|js|json|css|txt|webmanifest)$/.test(file);
    if (online?.site && path.basename(file) === 'index.html') {
      content = Buffer.from(
        content
          .toString()
          .replace('content="/og.jpg"', `content="https://${online.site}/og.jpg"`),
      );
    }
    ready.set(file, { content, gzip: text && zlib.gzipSync(content) });
  }
  return ready.get(file);
}

function serveFile(request, response) {
  if (!['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(405).end();
    return;
  }
  let file;
  try {
    const { pathname } = new URL(request.url, 'http://local');
    file = path.join(dist, decodeURIComponent(pathname));
  } catch {
    file = dist;
  }
  const inside = file.startsWith(dist + path.sep);
  if (!inside || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    file = path.join(dist, 'index.html');
  }
  const { content, gzip } = load(file);
  const small = gzip && /\bgzip\b/.test(request.headers['accept-encoding'] ?? '');
  // Estes nomes mudam junto com o conteúdo; os outros são conferidos sempre.
  const fixed = /^(_expo[\\/]static|assets)[\\/]/.test(path.relative(dist, file));
  response.writeHead(200, {
    'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream',
    'Content-Length': (small ? gzip : content).length,
    'Cache-Control': fixed ? 'public, max-age=31536000, immutable' : 'no-cache',
    Vary: 'Accept-Encoding',
    ...(small && { 'Content-Encoding': 'gzip' }),
    ...headers,
  });
  response.end(request.method === 'HEAD' ? undefined : small ? gzip : content);
}

const send = online && createMailer(online.mail);
const api = createApi({
  database,
  tokens,
  files,
  online,
  send,
  codes: online && createCodes({ db: database.raw, send, secret }),
});

async function answer(request, response) {
  if (request.url === '/healthz') {
    await database.raw.query('select 1');
    response.writeHead(200, { 'Content-Type': 'text/plain' }).end('ok');
  } else if (online && request.headers['x-forwarded-proto'] === 'http') {
    response
      .writeHead(308, { Location: `https://${request.headers.host}${request.url}` })
      .end();
  } else if (!(await api(request, response))) {
    serveFile(request, response);
  }
}
// Um pedido com defeito responde erro; nunca derruba o servidor dos outros.
const server = http.createServer((request, response) =>
  answer(request, response).catch((error) => {
    console.error('Kokoro: pedido falhou', error);
    if (!response.headersSent) {
      response.writeHead(500);
    }
    response.end();
  }),
);
await attachRealtime(server, { database, tokens });

server.on('error', (error) => {
  console.error(
    error.code === 'EADDRINUSE'
      ? `Kokoro: a porta ${port} está ocupada. Tente --porta=${port + 1}.`
      : `Kokoro: ${error.message}`,
  );
  process.exit(1);
});

function openBrowser(address) {
  const [command, ...args] = {
    win32: ['cmd', '/c', 'start', '""', address],
    darwin: ['open', address],
  }[process.platform] ?? ['xdg-open', address];
  // Sem navegador para abrir, o endereço já está na tela.
  spawn(command, args, { stdio: 'ignore', detached: true })
    .on('error', () => {})
    .unref();
}

if (online) {
  startRoutine(database.raw, backups);
}

const open = isOnline || Boolean(option('rede'));
server.listen(port, open ? '0.0.0.0' : '127.0.0.1', () => {
  if (online) {
    console.log(`Kokoro: no ar na porta ${port}. Dados em ${data}.`);
    return;
  }
  console.log(`\n  Kokoro pronto em  http://localhost:${port}`);
  if (open) {
    for (const address of Object.values(os.networkInterfaces()).flat()) {
      if (address.family === 'IPv4' && !address.internal) {
        console.log(`  No mesmo Wi-Fi    http://${address.address}:${port}`);
      }
    }
    console.log('  Atenção: qualquer pessoa desta rede consegue acessar.');
  }
  console.log(`  Código de confirmação: 123456`);
  console.log(`  Dados salvos em ${path.relative(process.cwd(), data) || data}`);
  console.log('  Para parar: Ctrl + C\n');
  if (option('abrir')) {
    openBrowser(`http://localhost:${port}`);
  }
});

let closing = false;
async function close() {
  if (closing) {
    return;
  }
  closing = true;
  server.closeAllConnections();
  await database.close();
  process.exit(0);
}
process.on('SIGINT', close);
process.on('SIGTERM', close);
