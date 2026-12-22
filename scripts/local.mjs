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
 * Só para testes: o código de confirmação é sempre 123456.
 */
import { spawn, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

import { openDatabase } from './local/database.mjs';
import { createApi, createTokens } from './local/http.mjs';
import { attachRealtime } from './local/realtime.mjs';

const root = path.resolve(import.meta.dirname, '..');
const option = (name) => {
  const found = process.argv.find((arg) => arg.split('=')[0] === `--${name}`);
  return found && (found.split('=')[1] ?? true);
};
const port = Number(option('porta') ?? 4190);
const data = path.resolve(root, process.env.KOKORO_DATA ?? '.kokoro-local');
const dist = path.join(root, 'dist-local');
const files = path.join(data, 'fotos');
fs.mkdirSync(files, { recursive: true });

if (!option('sem-build') || !fs.existsSync(path.join(dist, 'index.html'))) {
  console.log('Kokoro: preparando o app. A primeira vez demora mais.');
  const { status } = spawnSync(
    'npx',
    ['expo', 'export', '-p', 'web', '--output-dir', 'dist-local'],
    {
      cwd: root,
      stdio: ['ignore', 'ignore', 'inherit'],
      shell: process.platform === 'win32',
      env: {
        ...process.env,
        CI: '1',
        EXPO_PUBLIC_SUPABASE_URL: 'local',
        EXPO_PUBLIC_SUPABASE_ANON_KEY: 'local',
      },
    },
  );
  if (status !== 0) {
    process.exit(status ?? 1);
  }
}

// Muda por instalação; guardado para as sessões valerem após reiniciar.
const secretFile = path.join(data, 'segredo');
if (!fs.existsSync(secretFile)) {
  fs.writeFileSync(secretFile, crypto.randomBytes(48).toString('hex'), {
    mode: 0o600,
  });
}
const tokens = createTokens(fs.readFileSync(secretFile, 'utf8'));
const database = await openDatabase(path.join(data, 'banco'));

const moderator = option('moderador');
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
};
const headers = Object.fromEntries(
  JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'))
    .headers[0].headers.filter(({ key }) => key !== 'Strict-Transport-Security')
    .map(({ key, value }) => [key, value]),
);

function serveFile(request, response) {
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
  response.writeHead(200, {
    'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream',
    ...headers,
  });
  fs.createReadStream(file).pipe(response);
}

const api = createApi({ database, tokens, files });
const server = http.createServer(async (request, response) => {
  if (!(await api(request, response))) {
    serveFile(request, response);
  }
});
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

const open = Boolean(option('rede'));
server.listen(port, open ? '0.0.0.0' : '127.0.0.1', () => {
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
