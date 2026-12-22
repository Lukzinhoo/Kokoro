/**
 * Apoio dos testes ponta a ponta. Precisa do pacote `playwright`
 * (NODE_PATH apontando para onde ele estiver instalado).
 */
import fs from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
export const { chromium } = require('playwright');

const root = path.resolve(import.meta.dirname, '../..');
export const SHOTS = process.env.SHOTS_DIR ?? '';
const TYPES = {
  '.js': 'text/javascript', '.html': 'text/html', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon',
  '.json': 'application/json', '.txt': 'text/plain',
};

/** Serve o build com as mesmas rotas e cabeçalhos do vercel.json. */
export function serve(folder, port, backend = '') {
  const dist = path.join(root, folder);
  const { headers } = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json')));
  const extra = headers[0].headers
    .filter(({ key }) => key !== 'Strict-Transport-Security')
    .map(({ key, value }) => [key, backend
      ? value
          .replaceAll('wss://*.supabase.co', backend.replace('http', 'ws'))
          .replaceAll('https://*.supabase.co', backend)
      : value]);
  const server = http.createServer((request, response) => {
    let file = path.join(dist, decodeURIComponent(request.url.split('?')[0]));
    if (!file.startsWith(dist) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      file = path.join(dist, 'index.html');
    }
    response.writeHead(200, {
      'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream',
      ...Object.fromEntries(extra),
    });
    fs.createReadStream(file).pipe(response);
  });
  return new Promise((resolve) => server.listen(port, () => resolve(server)));
}

const ANIMES = ['Frieren', 'Naruto', 'One Piece', 'Your Name', 'Death Note'];

/** Página nova, com a AniList simulada e os erros do console anotados. */
export async function open(browser, name, problems, options = {}) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, locale: 'pt-BR',
    colorScheme: 'dark', reducedMotion: 'reduce', ...options,
  });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  page.on('pageerror', (e) => problems.push(`${name}: ${e.message}`));
  page.on('response', (r) => {
    if (r.status() >= 400) problems.push(`${name}: status of ${r.status()} ${r.request().method()} ${r.url().split('?')[0]}`);
  });
  page.on('console', (m) => {
    // Respostas com erro já entram pelo aviso acima, com o endereço.
    if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) problems.push(`${name}: ${m.text().slice(0, 300)}`);
  });
  await page.route('https://graphql.anilist.co/**', (route) => route.fulfill({
    json: { data: { Page: { media: ANIMES.map((title, id) => ({
      id: id + 1, title: { english: title }, coverImage: null, seasonYear: 2020,
    })) } } },
  }));
  page.shot = async (label) => {
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${label}.png`) });
  };
  return page;
}

const text = (page, value) =>
  page.getByText(new RegExp(`^\\W*${value}$`, 'i')).last().click();
const next = (page) =>
  page.getByText(/^(Continuar|Próximo capítulo|Avançar|Concluir|Finalizar)/i).last().click();

/** Cadastro completo, passo a passo, como uma pessoa faria. */
export async function register(page, url, person, readCode) {
  const step = (n) => page.getByText(`${String(n).padStart(2, '0')}/21`).waitFor();
  await page.goto(url);
  await page.getByText('Criar conta').click();
  await step(1);
  if (person.demo) {
    await text(page, 'Continuar com celular');
    await step(2);
    await page.getByLabel('Número de celular').fill('81987654321');
    await page.getByText('Enviar código').click();
    await step(3);
    await page.getByLabel('Código de verificação').fill('123456');
    await page.getByText('Confirmar código').click();
  } else {
    await text(page, 'Continuar com e-mail');
  }
  await step(4);
  await page.getByLabel('E-mail', { exact: true }).fill(person.email);
  await page.getByLabel('Senha', { exact: true }).fill(person.password);
  await page.getByLabel('Confirmar senha').fill(person.password);
  await next(page);
  await page.getByLabel('Código de verificação').waitFor();
  const code = await readCode();
  // Sem código, quem chamou confirmou pelo link do e-mail.
  if (code) {
    await page.getByLabel('Código de verificação').fill(code);
    await page.getByText('Confirmar código').click();
  }
  await step(5);
  for (const box of await page.getByRole('checkbox').all()) await box.click();
  await page.getByText('Concordar e continuar').click();
  await step(6);
  await page.getByLabel('Primeiro nome').fill(person.name);
  await next(page);
  await step(7);
  const birth = page.getByLabel('Data de nascimento');
  await birth.pressSequentially('10052015');
  if (await page.getByText('08/21').count()) throw new Error('aceitou menor de idade');
  await birth.fill('');
  await birth.pressSequentially('10052000');
  await next(page);
  await step(8);
  await text(page, person.gender ?? 'Mulher');
  await next(page);
  await step(9);
  await text(page, person.search ?? 'Todos');
  await next(page);
  await step(10);
  await text(page, 'Ainda estou descobrindo');
  await next(page);
  await step(11);
  for (const item of ['Animes', 'Games', 'Cosplay', 'Música']) await text(page, item);
  // Voltar e avançar não perde o que já foi preenchido.
  await page.getByLabel('Voltar').last().click();
  await step(10);
  await next(page);
  await step(11);
  await next(page);
  await step(12);
  for (const item of ['Frieren', 'Naruto', 'One Piece']) await text(page, item);
  await next(page);
  await step(13);
  for (const item of ['Romance', 'Drama']) await text(page, item);
  await next(page);
  for (const [n, item] of [[14, 'Às vezes'], [15, 'Não bebo'], [16, 'Não fumo'], [17, 'Gato']]) {
    await step(n);
    await text(page, item);
    await next(page);
  }
  await step(18);
  await page.getByLabel('Sobre mim').fill(`Oi, sou ${person.name} e amo anime.`);
  await next(page);
  await step(19);
  for (const [index, file] of person.photos.entries()) {
    const chooser = page.waitForEvent('filechooser');
    await text(page, 'Escolher da galeria');
    await (await chooser).setFiles(path.resolve(root, file));
    await page.getByText(new RegExp(`^${index + 1}/6 fotos`)).waitFor({ timeout: 20000 });
  }
  await next(page);
  await step(20);
  await page.getByText('Criar meu perfil').click();
  await page.getByText('Entrar no Kokoro').waitFor({ timeout: 30000 });
  await page.getByText('Entrar no Kokoro').click();
  await page.waitForURL('**/discover');
}

export function check(condition, message) {
  if (!condition) throw new Error(message);
  console.log(`  ✓ ${message}`);
}

/** Largura do conteúdo maior que a tela significa rolagem horizontal. */
export async function noSideScroll(page, label) {
  const extra = await page.evaluate(() =>
    document.documentElement.scrollWidth - window.innerWidth);
  if (extra > 1) throw new Error(`${label}: ${extra}px de rolagem horizontal`);
}
