# Kokoro 🌸

Aplicativo de relacionamento para fãs de anime — um “Tinder de anime” com
tema sakura, em português e exclusivo para maiores de 18 anos.

Construído com **Expo / React Native + TypeScript** (Expo Router), com
busca real de animes na [AniList](https://anilist.co) durante o cadastro.

## Três modos

| | Demonstração | Local | Servidor |
| --- | --- | --- | --- |
| Quando | `npm run web` | `npm run local` | com o banco ligado |
| Pessoas | 36 perfis fictícios, sempre rotulados | contas que você criar | só contas reais |
| Dados | neste aparelho ou navegador | Postgres embutido, na pasta do projeto | Postgres, com regras de acesso |
| Confirmação | código `123456` | código `123456` | por e-mail |

As telas são as mesmas: as duas implementações seguem a interface de
`src/data/types.ts`.

## Testar com banco próprio, sem instalar nada

[![Abrir no GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/Lukzinhoo/Kokoro?quickstart=1)

O GitHub abre o projeto no navegador, instala, inicia e mostra o Kokoro em
outra aba, com o banco que vem no código. Só quem criou o ambiente acessa.
Ele pausa sozinho quando fica sem uso e, ao reabrir, os dados continuam lá.
Para guardar de vez, não conte com ele: ambientes parados por muito tempo são
apagados pelo GitHub.

## Testar com banco próprio, no seu computador

Precisa só do [Node.js 22+](https://nodejs.org). O banco vem junto, sem criar
conta em nenhum serviço:

```bash
npm install
npm run local
```

No Windows, dá para só abrir o arquivo **`iniciar-kokoro.bat`** com dois
cliques: ele instala, inicia e abre o navegador.

Abra `http://localhost:4190`. Crie duas contas, uma em janela normal e outra
em janela anônima, para testar match e conversa em tempo real. O código de
confirmação é sempre `123456` e nenhum e-mail é enviado.

| Opção | Para quê |
| --- | --- |
| `npm run local -- --rede` | Abrir também em celulares do mesmo Wi-Fi |
| `npm run local -- --moderador=email` | Dar acesso à moderação a uma conta já criada |
| `npm run local -- --porta=5000` | Usar outra porta |
| `npm run local -- --sem-build` | Iniciar mais rápido, sem gerar o app de novo |

Contas, conversas e fotos ficam na pasta `.kokoro-local`, que não vai para o
GitHub. Para recomeçar do zero, pare o servidor e apague essa pasta.

É só para testes: com o código fixo, não use `--rede` em redes públicas.

## Abrir ao público com este mesmo banco

O Vercel não guarda arquivos entre acessos, então este banco precisa de uma
hospedagem com disco permanente. O `Dockerfile` já traz tudo, com códigos por
e-mail, limites e cópias diárias: veja [docs/HOSPEDAGEM.md](docs/HOSPEDAGEM.md).

## Outras formas de rodar

```bash
npm run web        # demonstração com perfis fictícios
npm start          # Expo, para abrir no celular
```

## Opcional, para o futuro: servidor na internet (Supabase pelo Vercel)

O Kokoro não depende disto. Serve para quando quiser que pessoas de fora usem
o site publicado.

1. No projeto do Vercel, abra **Storage → Create Database → Supabase**,
   escolha o plano **Free** e ligue ao projeto, em *Production* e *Preview*.
2. Em *Settings → Environment Variables*, crie `KOKORO_BANCO` com o valor
   `supabase` e publique de novo (*Deployments → Redeploy*). O build
   (`scripts/build-web.mjs`) lê as chaves que o Vercel criou e instala o
   banco sozinho. Nas próximas vezes, aplica só o que for novo, e apenas na
   publicação da `main`.
3. No Supabase, em *Authentication → URL Configuration*, ponha o endereço do
   site em **Site URL**, para os links de e-mail voltarem ao lugar certo.
4. Em *Authentication → Providers → Email*, deixe a confirmação ligada e a
   senha mínima em 8 caracteres.
5. Para dar acesso à moderação (`/admin`), rode no *SQL Editor*:

   ```sql
   insert into private.staff (user_id)
   select id from auth.users where email = 'pessoa@exemplo.com';
   ```

### E-mails

O envio incluído no Supabase é só para testes: poucas mensagens por hora e
**apenas para quem é da equipe do projeto**. Para aceitar outras pessoas,
configure um SMTP próprio em *Authentication → Emails → SMTP Settings*.

O texto padrão traz um link, que o app aceita. Com SMTP próprio dá para usar
os modelos de `supabase/templates`, que mostram um código de 6 dígitos.

### Sem o Vercel

Defina `EXPO_PUBLIC_SUPABASE_URL` e `EXPO_PUBLIC_SUPABASE_ANON_KEY` (só a
chave pública, nunca a secreta) e envie o banco com
`npx supabase link` e `npx supabase db push`.

Antes de abrir ao público, veja [`docs/PRODUCAO.md`](docs/PRODUCAO.md).

## Publicar na web (Vercel)

O `vercel.json` já traz build, rotas, cache e cabeçalhos de segurança. Cada
envio para a `main` publica uma versão nova. O site publicado é a
demonstração, a menos que o servidor (seção opcional acima) esteja ligado.

## Qualidade

```bash
npm run typecheck
npm run lint
npm test                 # regras puras
npm run test:backend     # banco e permissões, contra um Supabase local
npm run test:e2e         # app inteiro no navegador, modo demonstração
npm run test:e2e:local   # duas contas no banco embutido
npm run test:e2e:live    # duas pessoas reais, contra um Supabase local
npm run test:e2e:links   # confirmação e nova senha por link
```

Os quatro últimos usam o pacote `playwright`. As variáveis de cada um estão
no começo dos arquivos em `tests/`.

## Estrutura

```
app/                  Rotas (Expo Router)
  (onboarding)/       Cadastro
  (app)/(tabs)/       Descobrir, Explorar, Curtidas, Conversas, Perfil
  (app)/              Conversa, perfil de alguém, configurações, moderação
src/
  data/               Servidor e demonstração, atrás da mesma interface
  store/              Conta, caixa de entrada e avisos na tela
  features/           Telas
  domain/             Regras puras, rótulos e textos legais
  theme/              Cores dos temas claro e escuro
supabase/
  migrations/         Banco: tabelas, funções, permissões
  rollback/           Desfaz tudo (apaga dados; nunca roda sozinho)
scripts/              Build, servidor local e gerador dos retratos fictícios
tests/                Unitários, integração e ponta a ponta
```

## Licença

MIT — veja [`LICENSE`](LICENSE).
