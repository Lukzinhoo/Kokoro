/**
 * Duas pessoas de verdade contra um Supabase local.
 *
 *   EXPO_PUBLIC_SUPABASE_URL=… EXPO_PUBLIC_SUPABASE_ANON_KEY=… \
 *     npx expo export -p web --clear --output-dir dist-live
 *   SUPABASE_URL, SUPABASE_DB_URL, MAILPIT_URL → npm run test:e2e:live
 */
import { execFileSync } from 'node:child_process';

import { check, chromium, open, register, serve } from './lib.mjs';

const BACKEND = process.env.SUPABASE_URL;
const MAIL = process.env.MAILPIT_URL ?? 'http://127.0.0.1:54324';
if (!/localhost|127\.0\.0\.1/.test(BACKEND ?? '')) {
  throw new Error('Este teste só roda contra um Supabase local.');
}
const sql = (query) => execFileSync('psql', [process.env.SUPABASE_DB_URL, '-Atqc', query])
  .toString().trim();
// Só estas duas contas existem no banco de teste durante a execução.
sql('delete from auth.users');
await fetch(`${MAIL}/api/v1/messages`, { method: 'DELETE' });

const URL = 'http://localhost:4181';
const server = await serve('dist-live', 4181, BACKEND);
const browser = await chromium.launch();
const problems = [];
const stamp = Date.now();
const PASSWORD = 'Senha!2345';
const photo = (name) => [`assets/images/demo-avatars/demo-${name}.jpg`, `assets/images/demo-avatars/demo-${name}-2.jpg`];
const people = {
  ana: { name: 'Ana', gender: 'Mulher', search: 'Homens', email: `ana${stamp}@teste.local`, password: PASSWORD, photos: photo('mika') },
  leo: { name: 'Leo', gender: 'Homem', search: 'Mulheres', email: `leo${stamp}@teste.local`, password: PASSWORD, photos: photo('theo') },
};

async function codeFor(email) {
  for (let i = 0; i < 40; i++) {
    const { messages } = await (await fetch(`${MAIL}/api/v1/search?query=to:${email}`)).json();
    if (messages[0]) {
      const mail = await (await fetch(`${MAIL}/api/v1/message/${messages[0].ID}`)).json();
      await fetch(`${MAIL}/api/v1/messages`, { method: 'DELETE', body: JSON.stringify({ IDs: [messages[0].ID] }) });
      return mail.HTML.match(/\b\d{6}\b/)[0];
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`nenhum e-mail para ${email}`);
}

const recife = { permissions: ['geolocation'], geolocation: { latitude: -8.0578, longitude: -34.8829 } };
const [ana, leo] = await Promise.all([
  open(browser, 'ana', problems, { viewport: { width: 1280, height: 800 }, ...recife }),
  open(browser, 'leo', problems, { ...recife, geolocation: { latitude: -8.12, longitude: -34.9 } }),
]);
let failed = false;

try {
  await Promise.all([
    register(ana, URL, people.ana, () => codeFor(people.ana.email)),
    register(leo, URL, people.leo, () => codeFor(people.leo.email)),
  ]);
  check(sql("select count(*) from public.profiles where completed_at is not null") === '2', 'duas contas criadas com código por e-mail');
  check(sql("select string_agg(gender, ',' order by gender) from public.profiles") === 'man,woman', 'gênero e busca gravados');
  check(sql('select count(*) from public.consents') === '6', 'aceite dos termos registrado');

  await Promise.all([ana, leo].map(async (page) => {
    await page.goto(`${URL}/settings/location`);
    await page.getByText('Ativar localização').click();
    await page.getByText('Localização atualizada.').waitFor();
  }));
  check(sql("select string_agg(lat || ' ' || lng, '|' order by lat) from public.locations") === '-8.12 -34.90|-8.06 -34.88', 'posição arredondada antes de gravar');

  await Promise.all([ana, leo].map((page) => page.goto(`${URL}/discover`)));
  await ana.getByLabel('Curtir Leo', { exact: true }).waitFor();
  await leo.getByLabel('Curtir Ana', { exact: true }).waitFor();
  await leo.getByText('a cerca de 10 km').waitFor();
  check(true, 'um aparece para o outro, com distância em faixa');
  await ana.waitForTimeout(600);
  await ana.shot('desktop-descobrir');

  await leo.getByLabel('Supercurtir Ana').click();
  await ana.getByRole('link', { name: /Notificações/ }).getByText('1').waitFor();
  check(true, 'supercurtida chega em tempo real');
  await ana.getByRole('link', { name: /Curtidas/ }).click();
  await ana.getByLabel('Ver perfil de Leo').click();
  await ana.waitForURL('**/person/**');
  await ana.getByRole('button', { name: 'Curtir', exact: true }).click();
  await ana.getByText('É um match!').waitFor();
  await ana.waitForTimeout(700);
  await ana.shot('desktop-match');
  await ana.getByText('Enviar mensagem').click();
  await ana.waitForURL('**/chat/**');
  const match = ana.url().split('/').pop();

  await leo.goto(`${URL}/chats`);
  await leo.getByLabel('Conversar com Ana').click();
  await leo.waitForURL('**/chat/**');
  const [anaBox, leoBox] = [ana, leo].map((page) => page.getByLabel('Escrever mensagem'));
  await leoBox.waitFor();
  await leo.waitForTimeout(1500);
  await anaBox.pressSequentially('Oi Leo! <b>tudo bem?</b>', { delay: 30 });
  await leo.getByText('digitando…').waitFor();
  check(true, 'indicador de digitação');
  await anaBox.press('Enter');
  await leo.getByLabel(/^Recebida: Oi Leo! <b>tudo bem/).waitFor();
  check(true, 'mensagem chega em tempo real, como texto puro');
  await ana.getByText('Lida', { exact: true }).waitFor();
  check(true, 'confirmação de leitura');
  await leo.getByLabel(/^Recebida: Oi Leo/).click();
  await leo.getByLabel('Reagir com ❤️').click();
  await ana.getByText('❤️', { exact: true }).waitFor();
  check(true, 'reação chega em tempo real');

  const chooser = ana.waitForEvent('filechooser');
  await ana.getByLabel('Enviar imagem').click();
  await (await chooser).setFiles('assets/images/demo-avatars/demo-luna.jpg');
  await leo.getByText('Toque para ver a imagem').click({ timeout: 20000 });
  await leo.getByAltText('Imagem da conversa').waitFor();
  check(true, 'imagem só abre quando a pessoa toca');

  // Sem conexão: a mensagem espera, avisa e segue ao tentar de novo.
  await leo.context().setOffline(true);
  await leo.getByText(/^Sem conexão\. Vamos/).waitFor();
  await leoBox.fill('mandei offline');
  await leoBox.press('Enter');
  await leo.getByText(/Não enviada/).waitFor({ timeout: 20000 });
  await leo.context().setOffline(false);
  await leo.getByText(/Não enviada/).click();
  await ana.getByLabel(/^Recebida: mandei offline/).waitFor({ timeout: 20000 });
  check(sql("select count(*) from public.messages where body = 'mandei offline'") === '1', 'reenvio após queda não duplica');
  problems.splice(0, problems.length, ...problems.filter((p) => !/ERR_INTERNET_DISCONNECTED|WebSocket/.test(p)));
  await ana.shot('desktop-chat');
  await leo.shot('celular-chat');

  // Eva entra depois e tenta abrir a conversa dos dois pelo endereço.
  const eva = await open(browser, 'eva', problems);
  await register(eva, URL, { name: 'Eva', gender: 'Mulher', search: 'Todos', email: `eva${stamp}@teste.local`, password: PASSWORD, photos: photo('hina') }, () => codeFor(`eva${stamp}@teste.local`));
  await eva.goto(`${URL}/chat/${match}`);
  await eva.getByText('Conversa não encontrada').waitFor();
  check(!(await eva.innerText('body')).includes('Oi Leo'), 'terceira pessoa não abre a conversa');
  await eva.goto(`${URL}/admin`);
  await eva.getByText('Você não tem acesso a esta área.').waitFor();
  check(true, 'moderação fechada para quem não é da equipe');
  problems.splice(0, problems.length, ...problems.filter((p) => !/^eva: status of (400|403)/.test(p)));

  await ana.getByLabel(/^Recebida: mandei offline/).click();
  await ana.getByText('Denunciar mensagem').click();
  await ana.getByRole('radio', { name: /Assédio/ }).click();
  await ana.getByRole('button', { name: 'Enviar denúncia' }).click();
  await ana.getByText('Denúncia enviada e pessoa bloqueada.').waitFor();
  await leo.getByText('Conversa não encontrada').waitFor({ timeout: 15000 });
  check(true, 'denunciar e bloquear encerra a conversa dos dois lados');

  sql(`insert into private.staff (user_id) select id from auth.users where email = 'eva${stamp}@teste.local'`);
  await eva.goto(`${URL}/admin`);
  await eva.getByText('mandei offline').waitFor();
  await eva.shot('moderacao');
  await eva.getByRole('button', { name: 'Suspender' }).click();
  await eva.getByLabel('Motivo (fica no registro)').fill('assédio em mensagem');
  await eva.getByRole('button', { name: 'Confirmar' }).click();
  await eva.getByText('Registrado.').waitFor();
  await leo.reload();
  await leo.getByText('Conta suspensa').waitFor();
  check(true, 'equipe analisa o trecho e suspende');

  const anaId = sql(`select id from auth.users where email = '${people.ana.email}'`);
  check(sql(`select count(*) from storage.objects where name like '%${anaId}%'`) === '3', 'arquivos da conta no armazenamento');

  // Recuperação de senha pelo e-mail.
  await ana.goto(`${URL}/settings`);
  await ana.getByText('Sair', { exact: true }).click();
  await ana.getByText('Entrar', { exact: true }).click();
  await ana.getByText('Esqueci minha senha').click();
  await ana.getByLabel('E-mail da conta').fill(people.ana.email);
  await ana.getByText('Enviar código').click();
  await ana.getByLabel('Código recebido').fill(await codeFor(people.ana.email));
  await ana.getByLabel('Nova senha', { exact: true }).fill('Outra!2345');
  await ana.getByText('Salvar nova senha').click();
  await ana.waitForURL('**/discover');
  check(true, 'recuperação de senha por e-mail');

  await ana.goto(`${URL}/settings/data`);
  const download = ana.waitForEvent('download');
  await ana.getByText('Baixar meus dados').last().click();
  check((await download).suggestedFilename() === 'meus-dados-kokoro.json', 'baixa os próprios dados');
  await ana.getByText('Excluir minha conta').click();
  await ana.getByLabel('Sua senha').fill('Outra!2345');
  await ana.getByText('Excluir para sempre').click();
  await ana.getByText('Criar conta').waitFor();
  check(sql(`select count(*) from auth.users where email = '${people.ana.email}'`) === '0', 'conta excluída do servidor');
  check(sql(`select count(*) from storage.objects where name like '%${anaId}%'`) === '0', 'fotos e imagens da conta apagadas do armazenamento');
} catch (error) {
  failed = true;
  console.log(`  ✗ ${error.message.slice(0, 600)}`);
  for (const [name, page] of [['ana', ana], ['leo', leo]]) {
    console.log(`--- ${name} em ${page.url()}\n${(await page.innerText('body')).slice(0, 500)}`);
    await page.shot(`falha-${name}`);
  }
}
// O Supabase responde 403 ao sair de uma conta que acabou de ser excluída.
problems.splice(0, problems.length, ...problems.filter((p) => !/status of 403 POST .*logout/.test(p)));
console.log('console:', problems.length ? [...new Set(problems)] : 'sem erros');
await browser.close();
server.close();
process.exit(failed || problems.length ? 1 : 0);
