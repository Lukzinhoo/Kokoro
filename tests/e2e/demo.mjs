/** Demonstração local: `npx expo export -p web && npm run test:e2e`. */
import { check, chromium, noSideScroll, open, register, serve } from './lib.mjs';

const URL = 'http://localhost:4180';
const server = await serve('dist', 4180);
const browser = await chromium.launch();
const problems = [];
const page = await open(browser, 'demo', problems);
const state = () => page.evaluate(() =>
  JSON.parse(localStorage.getItem('kokoro-state-v1')).state);
const person = {
  demo: true, name: 'Teste', email: 'teste@example.com', password: 'Senha!2345',
  photos: ['assets/images/demo-avatars/demo-yuna.jpg', 'assets/images/demo-avatars/demo-yuna-2.jpg'],
};
let failed = false;

try {
  await register(page, URL, person, async () => '123456');
  check(true, 'cadastro completo');
  await page.getByLabel(/^Passar /).waitFor();
  await page.shot('descobrir');

  await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(600);
  check((await state()).swipes[0].kind === 'pass', 'seta passa');
  await page.getByLabel('Desfazer última escolha').click();
  await page.waitForTimeout(300);
  check((await state()).swipes.length === 0, 'desfazer devolve o card');

  const first = await page.getByLabel(/^Curtir /).getAttribute('aria-label');
  await page.mouse.click(320, 300);
  await page.waitForTimeout(200);
  check((await state()).swipes.length === 0, 'tocar na foto troca de foto sem decidir');
  await page.getByLabel(/^Ver detalhes/).click();
  await page.getByText('Gêneros', { exact: true }).waitFor();
  await page.shot('detalhes');
  await page.getByLabel('Fechar detalhes').click();

  await page.mouse.move(200, 400);
  await page.mouse.down();
  await page.mouse.move(60, 400, { steps: 8 });
  await page.shot('arrastando');
  await page.mouse.move(20, 400, { steps: 4 });
  await page.mouse.up();
  await page.waitForTimeout(600);
  check((await state()).swipes.length === 1, 'arrastar para a esquerda passa');
  check((await page.getByLabel(/^Curtir /).getAttribute('aria-label')) !== first, 'próximo perfil entra sozinho');

  await page.mouse.move(200, 480);
  await page.mouse.down();
  await page.mouse.move(200, 200, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(700);
  check((await state()).swipes[1].kind === 'super', 'arrastar para cima supercurte');
  if (await page.getByText('É um match!').count()) {
    await page.getByText('Continuar descobrindo').click();
    await page.waitForTimeout(400);
  }

  // Cliques em rajada no mesmo card contam uma vez.
  const before = (await state()).swipes.length;
  const like = page.getByLabel(/^Curtir /);
  await like.evaluate((el) => { for (let i = 0; i < 6; i++) el.click(); });
  await page.waitForTimeout(700);
  check((await state()).swipes.length === before + 1, 'cliques repetidos não duplicam');

  for (let i = 0; i < 12 && !(await page.getByText('É um match!').count()); i++) {
    await page.getByLabel(/^Curtir /).click();
    await page.waitForTimeout(600);
  }
  await page.waitForTimeout(600);
  await page.shot('match');
  await page.getByText('Enviar mensagem').click();
  await page.waitForURL('**/chat/**');
  const box = page.getByLabel('Escrever mensagem');
  // A ideia vai para o campo, sem ser enviada sozinha, e some em seguida.
  await page.getByText('Ideias para começar').waitFor();
  await page.getByRole('button', { name: /indicaria|Também amo|mais gosta/ }).first().click();
  if ((await box.inputValue()).length < 10) throw new Error('ideia não foi para o campo');
  if (await page.getByText('Ideias para começar').count()) throw new Error('ideias continuam na tela');
  await box.fill('');
  await box.fill('Olá');
  await box.press('Enter');
  await page.getByText('Me conta: qual anime').waitFor();
  check(true, 'conversa com resposta simulada');
  await page.getByLabel(/^Você: Olá/).click();
  await page.getByLabel('Reagir com 🌸').click();
  await page.getByText('🌸', { exact: true }).waitFor();
  await page.getByLabel(/^Recebida: Me conta/).click();
  await page.getByText('Responder').click();
  await box.fill('Frieren!');
  await page.getByLabel('Enviar mensagem').click();
  await page.waitForTimeout(1800);
  check(true, 'reage e responde');
  await page.getByLabel(/^Você: Olá/).click();
  await page.getByText('Apagar para os dois').click();
  await page.getByRole('button', { name: 'Apagar', exact: true }).click();
  await page.getByText('Mensagem apagada').waitFor();
  check(true, 'apaga mensagem');
  await page.shot('chat');
  await page.reload();
  await page.getByText('Mensagem apagada').waitFor();
  check(true, 'conversa sobrevive ao recarregar');
  await page.getByLabel('Voltar').last().click();

  await page.goto(`${URL}/explore`);
  await page.getByLabel(/^Games e RPG, \d+ pessoas/).click();
  await page.waitForURL('**/explore/games');
  await page.getByLabel(/^Curtir /).waitFor();
  check(true, 'explorar por categoria');
  await page.goto(`${URL}/explore`);
  await page.getByRole('button', { name: /^Mesmos animes que você, [1-9]/ }).click();
  await page.waitForURL('**/explore/same_anime');
  await page.getByLabel(/^Curtir /).waitFor();
  check(true, 'explorar por animes em comum');
  await page.goto(`${URL}/profile`);
  await page.getByText(/Rank (Aprendiz|Aventureiro)/).waitFor();
  await page.getByText('Legendado ou dublado? Escolha um lado').click();
  await page.waitForURL('**/edit-profile?parte=ficha');
  await page.getByRole('checkbox', { name: 'Legendado' }).click();
  await page.getByLabel('Personagem favorito (opcional)').fill('Capitã Lua');
  await page.getByText('Salvar', { exact: true }).click();
  await page.waitForURL('**/profile');
  if (await page.getByText('Legendado ou dublado? Escolha um lado').count()) throw new Error('missão não foi concluída');
  await page.goto(`${URL}/person/me`);
  await page.getByText('Capitã Lua').waitFor();
  check(true, 'missão abre a parte certa e a ficha aparece no perfil');

  await page.goto(`${URL}/style`);
  await page.getByRole('radio', { name: 'Neon' }).click();
  await page.getByText('Ver planos').waitFor();
  if (await page.getByText('Salvar estilo').count()) throw new Error('estilo sem plano');
  await page.goto(`${URL}/plans`);
  await page.getByText(/não pedimos cartão nem Pix/).waitFor();
  if (await page.getByText('Preço em breve').count() !== 2) throw new Error('preço inesperado');
  await page.getByText('Experimentar Sensei').click();
  await page.getByText('Usar destaque agora').click();
  await page.getByText(/^Próximo destaque:/).waitFor();
  await page.getByText('Mudar meu estilo').click();
  await page.waitForURL('**/style');
  await page.getByRole('radio', { name: 'Neon' }).click();
  await page.getByRole('radio', { name: 'Mar aberto' }).click();
  await page.getByText('Salvar estilo').click();
  await page.waitForURL('**/profile');
  await page.goto(`${URL}/person/me`);
  await page.getByText('Em destaque').waitFor();
  await page.getByText('Sensei', { exact: true }).waitFor();
  await page.shot('estilo');
  check(true, 'experimentar plano, destaque e estilo, sem cobrança');
  await page.goto(`${URL}/settings/discovery`);
  await page.getByRole('checkbox', { name: 'Kuudere' }).click();
  await page.getByText('Salvar', { exact: true }).click();
  await page.waitForURL('**/discover');
  await page.getByLabel(/^Curtir /).waitFor();
  await page.getByText('Kuudere', { exact: true }).first().waitFor();
  await page.goto(`${URL}/plans`);
  await page.getByText('Voltar para o Otaku', { exact: true }).click();
  await page.getByText('Experimentar Senpai').waitFor();
  await page.goto(`${URL}/settings/discovery`);
  await page.getByText('Ver planos').waitFor();
  check(true, 'filtro por arquétipo vale só com plano, e voltar ao grátis funciona');

  await page.goto(`${URL}/matches`);
  await page.waitForURL('**/likes?tab=matches');
  await page.getByLabel(/^Conversar com/).filter({ visible: true }).first().waitFor();
  await page.getByRole('tab', { name: /Recebidas/ }).click();
  await page.getByLabel(/^Ver perfil de/).filter({ visible: true }).first().click();
  await page.waitForURL('**/person/**');
  await page.getByRole('button', { name: 'Curtir' }).click();
  await page.getByText('É um match!').waitFor();
  check(true, 'curtir de volta vira match');
  await page.getByText('Continuar descobrindo').click();
  await page.waitForURL('**/likes*');

  await page.goto(`${URL}/edit-profile`);
  await page.getByLabel('Profissão (opcional)').fill('Ilustradora');
  await page.getByLabel('Mover foto 2 para antes').click();
  await page.getByRole('switch', { name: 'Idade', exact: true }).click();
  await page.shot('editar');
  await page.getByRole('button', { name: 'Salvar' }).click();
  await page.getByText('Perfil atualizado.').waitFor();
  const { profile } = await state();
  check(profile.job === 'Ilustradora' && profile.hiddenFields.includes('age'), 'edição salva');
  await page.goto(`${URL}/person/me`);
  await page.getByText('Ilustradora').waitFor();
  check((await page.getByText(/^ ?26$/).count()) === 0, 'idade escondida na prévia');

  await page.goto(`${URL}/settings/discovery`);
  await page.getByRole('radio', { name: 'Mulheres' }).click();
  await page.getByRole('button', { name: 'Salvar' }).click();
  await page.waitForURL('**/discover');
  check((await state()).settings.showMe === 'women', 'preferências salvas');

  await page.goto(`${URL}/settings`);
  await page.getByRole('radio', { name: 'Claro' }).click();
  await page.waitForTimeout(300);
  const shade = () => page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
  check((await shade()) === 'rgb(255, 255, 255)', 'tema claro');
  await page.shot('configuracoes-claro');
  await page.goto(`${URL}/discover`, { waitUntil: 'commit' });
  await page.waitForFunction(() => document.documentElement.className === 'light');
  check(true, 'tema aplicado antes de o app carregar');
  await page.getByLabel(/^Curtir /).waitFor();
  await page.shot('descobrir-claro');

  const matched = (await state()).matches[0].profileId;
  await page.goto(`${URL}/chat/${matched}`);
  await page.getByLabel(/^Mais opções/).click();
  await page.getByText('Bloquear', { exact: true }).click();
  await page.getByRole('button', { name: 'Bloquear', exact: true }).last().click();
  await page.getByText('foi bloqueado').waitFor();
  await page.goto(`${URL}/settings/blocked`);
  await page.getByText('Desbloquear').click();
  await page.getByText('Ninguém bloqueado').waitFor();
  check(true, 'bloqueia e desbloqueia');

  for (const [name, width, height] of [['celular pequeno', 320, 568], ['iPhone', 390, 844],
    ['Android', 412, 915], ['tablet', 820, 1180], ['notebook', 1280, 720], ['monitor', 1920, 1080]]) {
    await page.setViewportSize({ width, height });
    for (const route of ['discover', 'explore', 'likes', 'chats', 'profile', 'settings',
      'settings/discovery', 'edit-profile', 'notifications', 'legal/privacy', 'nada']) {
      await page.goto(`${URL}/${route}`);
      await page.waitForTimeout(250);
      await noSideScroll(page, `${name} /${route}`);
    }
  }
  check(true, 'sem rolagem horizontal em 6 telas × 11 páginas');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${URL}/settings/security`);
  await page.getByLabel('Senha atual').fill(person.password);
  await page.getByLabel('Nova senha').fill('Outra!2345');
  await page.getByText('Salvar nova senha').click();
  await page.getByText('Senha alterada').waitFor();
  await page.goto(`${URL}/settings`);
  await page.getByText('Sair', { exact: true }).click();
  await page.getByText('Criar conta').waitFor();
  await page.goto(`${URL}/discover`);
  await page.getByText('Criar conta').waitFor();
  check(true, 'sem login, volta ao início');
  await page.getByText('Já tenho conta').click();
  await page.getByLabel('E-mail', { exact: true }).fill(person.email);
  await page.getByLabel('Senha', { exact: true }).fill(person.password);
  await page.getByText('Entrar', { exact: true }).last().click();
  await page.getByText(/incorretos/).waitFor();
  await page.getByLabel('Senha', { exact: true }).fill('Outra!2345');
  await page.getByText('Entrar', { exact: true }).last().click();
  await page.waitForURL('**/discover');
  check(true, 'senha antiga recusada, nova aceita');
  await page.goto(`${URL}/settings/data`);
  await page.getByText('Excluir minha conta').click();
  await page.getByLabel('Sua senha').fill('Outra!2345');
  await page.getByText('Excluir para sempre').click();
  await page.getByText('Criar conta').waitFor();
  check((await state()).profile === null, 'conta excluída');

  // Parar no meio do cadastro não prende ninguém na conta.
  const half = await open(browser, 'meio', problems);
  const step = (n) => half.locator(`[role=progressbar][aria-valuenow="${n}"]`).waitFor();
  await half.goto(`${URL}/register`);
  await half.getByLabel('E-mail', { exact: true }).fill('meio@example.com');
  await half.getByLabel('Senha', { exact: true }).fill(person.password);
  await half.getByLabel('Confirmar senha').fill(person.password);
  await half.getByText('Continuar', { exact: true }).click();
  await half.getByLabel('Código de verificação').fill('123456');
  await half.getByText('Confirmar código').click();
  await step(2);
  for (const box of await half.getByRole('checkbox').all()) await box.click();
  await half.getByText('Concordar e continuar').click();
  await step(3);
  await half.getByLabel('Primeiro nome').fill('Segredo');
  await half.waitForTimeout(300);
  const kept = () => half.evaluate(() => JSON.stringify(localStorage).includes('Segredo'));
  if (!(await kept())) throw new Error('rascunho não foi guardado');
  await half.getByText('Sair desta conta', { exact: true }).click();
  await half.shot('sair-do-cadastro');
  await half.getByText('Sair', { exact: true }).click();
  await half.getByText('Já tenho conta').click();
  await half.waitForTimeout(300);
  if (await kept()) throw new Error('rascunho ficou no aparelho depois de sair');
  await half.getByLabel('E-mail', { exact: true }).fill('meio@example.com');
  await half.getByLabel('Senha', { exact: true }).fill(person.password);
  await half.getByText('Entrar', { exact: true }).last().click();
  await step(2);
  check(true, 'sai no meio do cadastro sem deixar respostas e volta depois');
  await half.context().close();

  // Dados salvos por uma versão antiga continuam valendo.
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('kokoro.session.v1', JSON.stringify({ email: 'a@b.com' }));
    const photo = { uri: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=', width: 1, height: 1, size: 1, mimeType: 'image/jpeg' };
    localStorage.setItem('kokoro-state-v1', JSON.stringify({ version: 0, state: {
      profile: { firstName: 'Antiga', birthDate: '1999-01-01', gender: 'bisexual', orientation: '', searchPreference: 'men',
        intention: 'serious', bio: 'Oi', interests: ['anime'], favoriteGenres: [], favoriteAnimes: [], exercise: '',
        drinking: '', smoking: '', pets: [], photos: [{ id: '1', ...photo }, { id: '2', ...photo }] },
      sessionEmail: 'a@b.com', likes: ['demo-ren'], passes: ['demo-aoi'],
      matches: [{ profileId: 'demo-ren', matchedAt: new Date().toISOString() }],
      messages: { 'demo-ren': [{ id: 'x', from: 'me', text: 'mensagem antiga', sentAt: new Date().toISOString() }] },
    } }));
  });
  await page.goto(`${URL}/chat/demo-ren`);
  await page.getByText('mensagem antiga', { exact: true }).waitFor();
  const migrated = await state();
  check(migrated.profile.orientation === 'bisexual' && migrated.settings.showMe === 'men', 'dados antigos migrados');
} catch (error) {
  failed = true;
  console.log(`  ✗ ${error.message.slice(0, 700)}\n  em ${page.url()}`);
  console.log((await page.innerText('body')).slice(0, 700));
  await page.shot('falha');
}
console.log('console:', problems.length ? [...new Set(problems)] : 'sem erros');
await browser.close();
server.close();
process.exit(failed || problems.length ? 1 : 0);
