/** Servidor aberto na internet: e-mails, limites, cópias e pedidos hostis. */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

import WebSocket from 'ws';

import { check, chromium, open, register } from './lib.mjs';

const root = path.resolve(import.meta.dirname, '../..');
const data = fs.mkdtempSync(path.join(os.tmpdir(), 'kokoro-online-'));
const URL = 'http://localhost:4196';
const PASSWORD = 'Senha!2345';
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const must = (ok, label) => {
  if (!ok) throw new Error(label);
  check(true, label);
};

// Faz o papel do serviço de e-mail.
const inbox = [];
let mailDown = false;
const mail = http.createServer(async (request, response) => {
  let body = '';
  for await (const chunk of request) body += chunk;
  if (mailDown) {
    response.writeHead(401).end('{"code":"unauthorized"}');
    return;
  }
  inbox.push({ key: request.headers['api-key'], ...JSON.parse(body) });
  response.writeHead(201).end('{}');
});
await new Promise((resolve) => mail.listen(4197, resolve));
const lastTo = (email) => inbox.filter((item) => item.to[0].email === email).at(-1);
const codeFor = (email) => lastTo(email)?.textContent.match(/\b\d{6}\b/)?.[0];

const env = {
  ...process.env, KOKORO_ONLINE: '1', KOKORO_DATA: data, PORT: '4196',
  BREVO_API_KEY: 'chave-de-teste', KOKORO_EMAIL: 'oi@kokoro.teste',
  BREVO_API_URL: 'http://localhost:4197', KOKORO_SITE: 'kokoro.teste',
};
let server;
async function start(extra = {}) {
  let output = '';
  server = spawn('node', ['scripts/local.mjs', '--sem-build'], { cwd: root, env: { ...env, ...extra } });
  const ready = new Promise((resolve, reject) => {
    const read = (chunk) => {
      output += chunk;
      if (output.includes('no ar na porta')) resolve();
    };
    server.stdout.on('data', read);
    server.stderr.on('data', read);
    server.on('exit', (code) => reject(new Error(`servidor saiu (${code}): ${output}`)));
  });
  await ready;
  return () => output;
}
const stop = () => new Promise((resolve) => {
  server.removeAllListeners('exit');
  server.on('exit', resolve);
  server.kill('SIGTERM');
});
async function call(route, body, { token, ip = '10.0.0.1', raw } = {}) {
  const response = await fetch(`${URL}${route}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Real-IP': ip, ...(token && { Authorization: `Bearer ${token}` }) },
    body: raw ?? JSON.stringify(body),
  });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
}
/** Pedido cru: o `fetch` conserta endereços defeituosos antes de enviar. */
const hostile = (target) => new Promise((resolve) => {
  const request = http.request({ port: 4196, path: target }, (response) => {
    response.resume();
    resolve(response.statusCode);
  });
  request.on('error', () => resolve('caiu'));
  request.end();
});

let failed = false;
const problems = [];
const browser = await chromium.launch();
try {
  if (!process.argv.includes('--sem-build')) {
    const build = spawn('node', ['scripts/local.mjs', '--so-build'], { cwd: root, env });
    if (await new Promise((resolve) => build.on('exit', resolve))) throw new Error('build falhou');
  }
  let output = await start();
  const page = await fetch(URL, { headers: { 'Accept-Encoding': 'gzip' } });
  must(
    page.headers.get('strict-transport-security') && page.headers.get('content-encoding') === 'gzip' &&
      (await page.text()).includes('https://kokoro.teste/og.jpg'),
    'app comprimido e com cabeçalhos de segurança',
  );
  const plain = await fetch(`${URL}/discover`, { headers: { 'X-Forwarded-Proto': 'http' }, redirect: 'manual' });
  must(plain.status === 308 && plain.headers.get('location').startsWith('https://'), 'sem HTTPS, redireciona');

  const ana = 'ana@teste.local';
  const first = await open(browser, 'ana', problems);
  await register(first, URL, {
    name: 'Ana', gender: 'Mulher', search: 'Todos', email: ana, password: PASSWORD,
    photos: ['', '-2'].map((n) => `assets/images/demo-avatars/demo-yuna${n}.jpg`),
  }, async () => {
    for (let i = 0; i < 50 && !codeFor(ana); i += 1) await pause(100);
    if (await first.getByText('MODO DE TESTE').count()) throw new Error('aviso de teste no servidor real');
    if (codeFor(ana) === '123456') throw new Error('código fixo');
    return codeFor(ana);
  });
  must(lastTo(ana).key === 'chave-de-teste' && lastTo(ana).sender.email === 'oi@kokoro.teste', 'cadastro com código enviado por e-mail');

  const bia = 'bia@teste.local';
  const signup = (email, options) => call('/auth/v1/signup', { email, password: PASSWORD }, options);
  const verify = (email, token, type = 'email', options) => call('/auth/v1/verify', { email, token, type }, options);
  await signup(bia);
  must((await verify(bia, '123456')).status === 403, 'código 123456 não funciona');
  const good = codeFor(bia);
  const wrong = good === '000000' ? '000001' : '000000';
  await Promise.all(Array.from({ length: 8 }, () => verify(bia, wrong)));
  must((await verify(bia, good)).status !== 200, 'depois de 5 erros o código deixa de valer');
  await stop();
  output = await start();
  await call('/auth/v1/resend', { email: bia, type: 'signup' });
  const again = codeFor(bia);
  const { body: session } = await verify(bia, again);
  must(session.access_token && (await verify(bia, again)).status === 403, 'reenviar funciona e cada código vale uma vez');

  await signup(bia);
  must(/já tem conta/.test(lastTo(bia).subject), 'e-mail repetido recebe aviso, sem criar outra conta');
  const known = await call('/auth/v1/recover', { email: bia });
  const unknown = await call('/auth/v1/recover', { email: 'ninguem@teste.local' });
  must(known.status === unknown.status && !lastTo('ninguem@teste.local'), 'recuperação não revela quem tem conta');
  for (let i = 0; i < 6; i += 1) await call('/auth/v1/recover', { email: bia });
  must((await call('/auth/v1/recover', { email: bia })).status === 429, 'limite de e-mails por endereço');
  const flood = await Promise.all(Array.from({ length: 45 }, (_, i) => call('/auth/v1/recover', { email: `x${i}@teste.local` }, { ip: '10.9.9.9' })));
  must(flood.some((item) => item.status === 429) && (await call('/auth/v1/recover', { email: 'y@teste.local' })).status !== 429, 'limite por visitante não afeta os outros');

  mailDown = true;
  const down = await signup('caio@teste.local');
  mailDown = false;
  must(down.status === 502 && down.body.code === 'email_send_failed', 'falha no e-mail é avisada, não escondida');

  const refreshed = await call('/auth/v1/token?grant_type=refresh_token', { refresh_token: session.refresh_token });
  must(refreshed.status === 200, 'sessão continua valendo');

  const codes = [];
  for (const target of ['/%E0%A4%A', '/auth/v1/%', '//', '/../../segredo', '/%2e%2e/%2e%2e/package.json', '/storage/v1/object/%00?token=a.b.c']) codes.push(await hostile(target));
  const bad = await call('/auth/v1/signup', null, { raw: '{quebrado' });
  must(!codes.includes('caiu') && bad.status === 400 && (await (await fetch(`${URL}/healthz`)).text()) === 'ok', 'pedidos com defeito não derrubam o servidor');
  const leak = await (await fetch(`${URL}/%2e%2e/package.json`)).text();
  must(!leak.includes('"dependencies"'), 'arquivos do servidor não são servidos');

  const anonymous = await new Promise((resolve) => {
    const ws = new WebSocket('ws://localhost:4196/realtime/v1/websocket?vsn=2.0.0');
    ws.on('open', () => ws.send(JSON.stringify(['1', '1', 'realtime:sala', 'phx_join', { config: { broadcast: {} }, access_token: 'x' }])));
    ws.on('message', (message) => { ws.close(); resolve(JSON.parse(message)[4].status); });
  });
  must(anonymous === 'error', 'tempo real exige login');

  const copies = () => fs.readdirSync(path.join(data, 'copias')).filter((name) => name.endsWith('.gz'));
  for (let i = 0; i < 100 && copies().length === 0; i += 1) await pause(100);
  const [copy] = copies();
  must(copy && copies().length === 1, 'cópia diária do banco, sem repetir ao reiniciar');
  await stop();
  output = await start({ KOKORO_RESTAURAR: copy });
  const login = () => call('/auth/v1/token?grant_type=password', { email: bia, password: PASSWORD });
  must(output().includes('restaurando') && (await login()).status === 400, 'restaurar volta ao momento da cópia');
  await signup('depois@teste.local');
  const after = await verify('depois@teste.local', codeFor('depois@teste.local'));
  await stop();
  output = await start({ KOKORO_RESTAURAR: copy });
  const kept = await call('/auth/v1/token?grant_type=password', { email: 'depois@teste.local', password: PASSWORD });
  must(after.status === 200 && kept.status === 200, 'reiniciar não restaura de novo nem perde dados');
  must(fs.readdirSync(data).some((name) => name.startsWith('banco-antes-')), 'o banco anterior fica guardado');
} catch (error) {
  failed = true;
  console.log(`  ✗ ${error.message.slice(0, 800)}`);
}
const real = problems.filter((item) => !/ERR_CONNECTION|WebSocket/.test(item));
console.log('console:', real.length ? [...new Set(real)] : 'sem erros');
await browser.close();
await stop();
mail.close();
fs.rmSync(data, { recursive: true, force: true });
process.exit(failed || real.length ? 1 : 0);
