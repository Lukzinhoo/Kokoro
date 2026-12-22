/**
 * E-mails padrão do Supabase, que trazem só um link (plano gratuito sem
 * SMTP próprio). Mesmo preparo de live.mjs, com os modelos originais.
 */
import { check, chromium, open, register, serve } from './lib.mjs';

const BACKEND = process.env.SUPABASE_URL;
const MAIL = process.env.MAILPIT_URL ?? 'http://127.0.0.1:54324';
if (!/localhost|127\.0\.0\.1/.test(BACKEND ?? '')) {
  throw new Error('Este teste só roda contra um Supabase local.');
}
const URL = 'http://localhost:4181';
const server = await serve('dist-live', 4181, BACKEND);
const browser = await chromium.launch();
const problems = [];
const photos = ['assets/images/demo-avatars/demo-mei.jpg', 'assets/images/demo-avatars/demo-mei-2.jpg'];
const stamp = Date.now();

async function linkFor(email) {
  for (let i = 0; i < 40; i++) {
    const { messages } = await (await fetch(`${MAIL}/api/v1/search?query=to:${email}`)).json();
    if (messages[0]) {
      const mail = await (await fetch(`${MAIL}/api/v1/message/${messages[0].ID}`)).json();
      await fetch(`${MAIL}/api/v1/messages`, { method: 'DELETE', body: JSON.stringify({ IDs: [messages[0].ID] }) });
      return mail.HTML.match(/href="([^"]+verify[^"]+)"/)[1].replaceAll('&amp;', '&');
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`nenhum e-mail para ${email}`);
}

/** `register` com o código trocado por abrir o link em `where`. */
function signUp(page, person, where) {
  return register(page, URL, { ...person, photos }, async () => {
    const link = await linkFor(person.email);
    await where(link);
    return null;
  });
}

let failed = false;
let page;
try {
  page = await open(browser, 'mesmo navegador', problems);
  const lia = { name: 'Lia', email: `lia${stamp}@teste.local`, password: 'Senha!2345' };
  let link;
  await signUp(page, lia, async (url) => {
    link = url;
    const tab = await page.context().newPage();
    await tab.goto(url);
    await tab.getByText('Bem-vindo ao nosso universo').waitFor();
    check(!/code=|token/.test(tab.url()), 'link confirma, entra e some do endereço');
    await tab.close();
  });
  check(true, 'cadastro segue sozinho na aba original');

  const used = await open(browser, 'link usado', problems);
  await used.goto(link);
  await used.getByText('Este link não vale mais').waitFor();
  check(true, 'link usado de novo é recusado com explicação');

  const rui = { name: 'Rui', gender: 'Homem', email: `rui${stamp}@teste.local`, password: 'Senha!2345' };
  const computer = await open(browser, 'computador', problems);
  const phone = await open(browser, 'celular', problems);
  page = computer;
  await signUp(computer, rui, async (url) => {
    await computer.getByText('Já toquei no link do e-mail').click();
    await computer.getByText('Confirme seu e-mail antes de entrar.').waitFor();
    check(true, 'sem abrir o link, não entra');
    await phone.goto(url);
    await phone.getByText('E-mail confirmado', { exact: true }).waitFor();
    await computer.getByText('Já toquei no link do e-mail').click();
  });
  check(true, 'link aberto no celular libera o cadastro no computador');

  page = phone;
  await phone.goto(URL);
  await phone.getByText('Entrar', { exact: true }).click();
  await phone.getByText('Esqueci minha senha').click();
  await phone.getByLabel('E-mail da conta').fill(rui.email);
  await phone.getByText('Enviar e-mail').click();
  await phone.goto(await linkFor(rui.email));
  await phone.getByLabel('Nova senha').fill('Outra!2345');
  await phone.getByText('Salvar nova senha').click();
  await phone.waitForURL('**/discover');
  check(true, 'nova senha pelo link');
} catch (error) {
  failed = true;
  console.log(`  ✗ ${error.message.slice(0, 500)}\n  em ${page.url()}\n${(await page.innerText('body')).slice(0, 500)}`);
}
// Recusas esperadas: senha antes de confirmar e link aberto em outro navegador.
const real = problems.filter((p) => !/status of (400|404|403) (POST|GET) .*\/auth\/v1\/token/.test(p));
console.log('console:', real.length ? [...new Set(real)] : 'sem erros');
await browser.close();
server.close();
process.exit(failed || real.length ? 1 : 0);
