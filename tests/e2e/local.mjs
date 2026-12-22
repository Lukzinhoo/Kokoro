/** `npm run local` do começo ao fim, com banco novo em pasta temporária. */
import { Buffer } from 'node:buffer';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { check, chromium, open, register } from './lib.mjs';

const root = path.resolve(import.meta.dirname, '../..');
const data = fs.mkdtempSync(path.join(os.tmpdir(), 'kokoro-'));
const URL = 'http://localhost:4195';
const PASSWORD = 'Senha!2345';

function start(...args) {
  return new Promise((resolve, reject) => {
    const child = spawn('node', ['scripts/local.mjs', '--porta=4195', ...args], {
      cwd: root, env: { ...process.env, KOKORO_DATA: data },
    });
    let output = '';
    const read = (chunk) => {
      output += chunk;
      if (output.includes('Para parar')) resolve({ child, output });
    };
    child.stdout.on('data', read);
    child.stderr.on('data', (chunk) => { read(chunk); process.stderr.write(chunk); });
    child.on('exit', (code) => reject(new Error(`servidor saiu (${code}): ${output}`)));
  });
}
const stop = (child, signal) => new Promise((resolve) => {
  child.removeAllListeners('exit');
  child.on('exit', resolve);
  child.kill(signal);
});
const photo = (name) => [1, 2].map((n) => `assets/images/demo-avatars/demo-${name}${n === 1 ? '' : '-2'}.jpg`);
const code = async () => '123456';

async function call(route, body, token, options = {}) {
  const response = await fetch(`${URL}${route}`, {
    method: 'POST', ...options,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }), ...options.headers },
    body: options.body ?? JSON.stringify(body),
  });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
}

const problems = [];
const browser = await chromium.launch();
let server = await start(...process.argv.slice(2));
let failed = false;
let ana, leo;
try {
  [ana, leo] = await Promise.all([
    open(browser, 'ana', problems, { viewport: { width: 1280, height: 800 } }),
    open(browser, 'leo', problems),
  ]);
  await Promise.all([
    register(ana, URL, { name: 'Ana', gender: 'Mulher', search: 'Homens', email: 'ana@teste.local', password: PASSWORD, photos: photo('mika') }, code),
    register(leo, URL, { name: 'Leo', gender: 'Homem', search: 'Mulheres', email: 'leo@teste.local', password: PASSWORD, photos: photo('theo') }, code),
  ]);
  check(true, 'duas contas no banco embutido');
  await Promise.all([ana, leo].map((page) => page.goto(`${URL}/discover`)));
  await leo.getByLabel('Supercurtir Ana').click();
  await ana.getByRole('link', { name: /Notificações/ }).getByText('1').waitFor();
  check(true, 'supercurtida em tempo real');
  await ana.getByLabel('Curtir Leo', { exact: true }).click();
  await ana.getByText('Enviar mensagem').click();
  await ana.waitForURL('**/chat/**');
  const match = ana.url().split('/').pop();
  await leo.goto(`${URL}/chat/${match}`);
  const [anaBox, leoBox] = [ana, leo].map((page) => page.getByLabel('Escrever mensagem'));
  await leoBox.waitFor();
  await leo.waitForTimeout(1000);
  await anaBox.pressSequentially('Olá, coração! 🌸', { delay: 30 });
  await leo.getByText('digitando…').waitFor();
  await anaBox.press('Enter');
  await leo.getByLabel(/^Recebida: Olá, coração! 🌸/).waitFor();
  await ana.getByText('Lida', { exact: true }).waitFor();
  await leo.getByLabel(/^Recebida: Olá/).click();
  await leo.getByLabel('Reagir com ❤️').click();
  await ana.getByText('❤️', { exact: true }).waitFor();
  await leo.getByLabel(/^Recebida: Olá/).click();
  await leo.getByLabel('Reagir com ❤️').click();
  await ana.getByText('❤️', { exact: true }).waitFor({ state: 'detached' });
  check(true, 'digitação, mensagem, leitura e reação em tempo real');
  const chooser = ana.waitForEvent('filechooser');
  await ana.getByLabel('Enviar imagem').click();
  await (await chooser).setFiles(path.join(root, photo('luna')[0]));
  await leo.getByText('Toque para ver a imagem').click({ timeout: 20000 });
  await leo.getByAltText('Imagem da conversa').waitFor();
  check(true, 'imagem na conversa');

  // Uma terceira conta, falando direto com o servidor.
  await call('/auth/v1/signup', { email: 'eva@teste.local', password: PASSWORD });
  check((await call('/auth/v1/token?grant_type=password', { email: 'eva@teste.local', password: PASSWORD })).body.code === 'email_not_confirmed', 'sem confirmar o e-mail não entra');
  const eva = (await call('/auth/v1/verify', { email: 'eva@teste.local', token: '123456', type: 'email' })).body.access_token;
  await call('/rest/v1/rpc/save_profile', { data: { first_name: 'Eva', birth_date: '1999-01-01', gender: 'woman' } }, eva);
  const refused = await Promise.all([
    call('/rest/v1/rpc/messages_page', { match }, eva),
    call('/rest/v1/rpc/admin_overview', {}, eva),
    call('/rest/v1/rpc/connections', {}),
    call('/rest/v1/rpc/connections', {}, `${eva.slice(0, -4)}AAAA`),
    call('/rest/v1/rpc/fail', { code: 'x' }, eva),
    call(`/storage/v1/object/list/photos`, {}, null),
    call(`/storage/v1/object/photos/outra-pasta/x.jpg`, null, eva, { headers: { 'Content-Type': 'image/jpeg' }, body: Buffer.from([0xff, 0xd8, 0xff, 0]) }),
    call(`/storage/v1/object/photos/${JSON.parse(Buffer.from(eva.split('.')[1], 'base64url')).sub}/12345678-1234-1234-1234-123456789012.jpg`, null, eva, { headers: { 'Content-Type': 'image/jpeg' }, body: '<script>alert(1)</script>' }),
  ]);
  check(refused.every(({ status }) => status >= 400), 'acessos indevidos recusados');
  check(refused[0].body.message === 'not_available', 'terceira pessoa não lê a conversa');
  const young = await call('/rest/v1/rpc/save_profile', { data: { first_name: 'Bia', birth_date: '2015-01-01' } }, eva);
  check(young.body.message === 'under_age', 'menor de idade recusado no banco');
  const guesses = await Promise.all(Array.from({ length: 14 }, () =>
    call('/auth/v1/token?grant_type=password', { email: 'eva@teste.local', password: 'errada' })));
  const later = await call('/auth/v1/token?grant_type=password', { email: 'eva@teste.local', password: PASSWORD });
  check(guesses.some((g) => g.status === 400) && later.status === 429, 'tentativas de senha em série são travadas');

  // Queda brusca: nada do que foi salvo se perde.
  await stop(server.child, 'SIGKILL');
  server = await start('--sem-build', '--moderador=leo@teste.local');
  check(server.output.includes('acesso à moderação'), 'moderador definido pelo comando');
  await Promise.all([ana, leo].map((page) => page.goto(`${URL}/chat/${match}`)));
  await ana.getByLabel(/^Você: Olá, coração/).waitFor();
  await leo.getByText('Toque para ver a imagem').click();
  await leo.getByAltText('Imagem da conversa').waitFor();
  check(true, 'contas, conversa e fotos sobrevivem à queda do servidor');
  await leo.goto(`${URL}/admin`);
  await leo.getByText('Fotos a revisar').waitFor();
  check(true, 'área de moderação');
  await leo.goto(`${URL}/plans`);
  await leo.getByText('Experimentar Sensei').click();
  await leo.getByText('Usar destaque agora').click();
  await leo.getByText(/^Próximo destaque:/).waitFor();
  await leo.goto(`${URL}/style`);
  await leo.getByRole('radio', { name: 'Sakura' }).click();
  await leo.getByText('Salvar estilo').click();
  await leo.waitForURL('**/profile');
  await leo.reload();
  await leo.getByText('Sensei', { exact: true }).first().waitFor();
  check(true, 'plano, destaque e estilo no banco embutido');

  await ana.goto(`${URL}/settings`);
  await ana.getByText('Sair', { exact: true }).click();
  await ana.getByText('Já tenho conta').click();
  await ana.getByText('Esqueci minha senha').click();
  await ana.getByLabel('E-mail da conta').fill('ana@teste.local');
  await ana.getByText('Enviar e-mail').click();
  await ana.getByText(/Use o código 123456/).waitFor();
  await ana.getByLabel('Código recebido').fill('123456');
  await ana.getByLabel('Nova senha', { exact: true }).fill('Outra!2345');
  await ana.getByText('Salvar nova senha').click();
  await ana.waitForURL('**/discover');
  check(true, 'nova senha');
  const before = fs.readdirSync(path.join(data, 'fotos')).length;
  await ana.goto(`${URL}/settings/data`);
  await ana.getByText('Excluir minha conta').click();
  await ana.getByLabel('Sua senha').fill('Outra!2345');
  await ana.getByText('Excluir para sempre').click();
  await ana.getByText('Criar conta').waitFor();
  check(before - fs.readdirSync(path.join(data, 'fotos')).length === 3, 'excluir a conta apaga os arquivos dela');

  // Pelo Wi-Fi o endereço não tem HTTPS e o navegador limita recursos.
  await stop(server.child, 'SIGTERM');
  server = await start('--sem-build', '--rede');
  const lan = server.output.match(/http:\/\/(?!localhost)[\d.]+:4195/)?.[0];
  if (lan) {
    const phone = await open(browser, 'rede', problems);
    await register(phone, lan, { name: 'Nina', gender: 'Mulher', search: 'Homens', email: 'nina@teste.local', password: PASSWORD, photos: photo('nina') }, code);
    await phone.getByLabel('Curtir Leo', { exact: true }).waitFor();
    check(true, 'cadastro por outro aparelho da rede');
  }
} catch (error) {
  failed = true;
  console.log(`  ✗ ${error.message.slice(0, 600)}`);
  for (const page of [ana, leo]) {
    console.log(`--- ${page?.url()}\n${(await page?.innerText('body'))?.slice(0, 500)}`);
  }
}
const real = problems.filter((p) => !/status of 403 POST .*logout|WebSocket|ERR_CONNECTION/.test(p));
console.log('console:', real.length ? [...new Set(real)] : 'sem erros');
await browser.close();
await stop(server.child, 'SIGTERM');
fs.rmSync(data, { recursive: true, force: true });
process.exit(failed || real.length ? 1 : 0);
