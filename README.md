# Kokoro 🌸

Aplicativo de relacionamento para fãs de anime — um “Tinder de anime” com
tema sakura, em português e exclusivo para maiores de 18 anos.

Construído com **Expo / React Native + TypeScript** (Expo Router), com
busca real de animes na [AniList](https://anilist.co) durante o cadastro.

## Estado atual — Fase 1 (protótipo jogável, sem backend)

O fluxo completo funciona **no aparelho**, sem servidor:

- **Cadastro em 21 passos**: celular brasileiro validado (DDD, 9
  dígitos e máscara) com código de confirmação, e-mail validado com
  código de confirmação e senha, termos, perfil, preferências de
  conexão, interesses, animes favoritos (busca real na AniList),
  gêneros, estilo de vida, **fotos**, **revisão do perfil** e tela de
  **perfil criado**.
- **Área logada com abas**:
  - **Descobrir** — cards com swipe (arrastar) ou botões de curtir/passar,
    ordenados por compatibilidade (animes, gêneros e interesses em comum);
  - **Matches** — quem curtiu de volta;
  - **Chat** — conversa simulada com respostas automáticas;
  - **Perfil** — ver e editar nome, bio e intenção; sair; reiniciar a
    demonstração; apagar a conta local.
- **Perfis de demonstração**: os cards são **fictícios e rotulados como
  demonstração** na interface. Curtir um perfil que “curte de volta”
  gera um match simulado de forma determinística.
- **Persistência local**: perfil, sessão, curtidas, matches e mensagens
  sobrevivem ao fechar o app (AsyncStorage + zustand; credenciais e
  sessão no SecureStore). A senha **nunca é salva em texto puro** — é
  guardado um hash SHA-256 com salt (expo-crypto). O login entra com a
  conta criada **neste aparelho** (uma conta local por aparelho).

> ⚠️ Sem as chaves do Supabase (abaixo), nenhum SMS/e-mail real é
> enviado: o app roda em modo de desenvolvimento, com código de teste
> `123456`, expiração de 5 minutos, até 5 tentativas e reenvio após
> 60 segundos. Login com Google/Apple/Facebook ainda não está
> configurado.

## Como rodar

Pré-requisitos: Node.js 20+ e o app **Expo Go** no celular (ou um
emulador Android/iOS).

```bash
npm install
npm start          # abre o servidor do Expo; leia o QR Code com o Expo Go
npm run android    # ou: abrir direto no emulador Android
npm run ios        # ou: abrir direto no simulador iOS (macOS)
npm run web        # ou: rodar no navegador
```

Para testar o cadastro completo: crie a conta com um celular válido,
use o código de teste `123456`, conclua os passos, adicione pelo menos
2 fotos e confirme. Depois, feche e reabra o app: a sessão continua
ativa; ao sair, entre com o mesmo e-mail e senha.

## Qualidade

```bash
npm run typecheck  # TypeScript (tsc --noEmit)
npm run lint       # ESLint com a configuração oficial do Expo
npm test           # testes da lógica pura (runner nativo do Node 22+)
```

## Publicar na web (Vercel)

O arquivo `vercel.json` já traz a configuração (build, pasta `dist` e
rotas). No Vercel: **Add New → Project**, importe este repositório e
toque em **Deploy**, sem mudar nada. Para gerar a mesma versão localmente:

```bash
npx expo export -p web
```

Na web, a conta, o perfil e as fotos ficam salvos **só naquele
navegador**. Para o envio real de códigos, cadastre as variáveis do
`.env.example` em *Settings → Environment Variables* e publique de novo.

Os retratos dos perfis fictícios ficam em `assets/images/demo-avatars/`
(ex.: `demo-yuki.jpg`), gerados por `scripts/demo-portraits.js`; para usar
outra imagem, substitua o arquivo de mesmo nome.

## Estrutura

```
app/                  Rotas do Expo Router
  index.tsx           Boas-vindas + login
  (onboarding)/       Cadastro
  (app)/              Área logada (abas Descobrir/Matches/Chat/Perfil)
  chat/[matchId].tsx  Conversa em tela cheia
src/
  components/         Marca, fundo sakura e animações
  domain/             Tipos do perfil, rótulos e compatibilidade
  features/
    auth/             Boas-vindas e login local
    onboarding/       Etapas do cadastro (+ busca na AniList)
    app/              Telas da área logada e perfis de demonstração
  services/           Conta local (hash/SecureStore) e fotos
  store/              Estado global persistido (zustand + AsyncStorage)
  theme/              Design system (cores, espaçamento, tipografia)
docs/                 Documentação do projeto
tests/                Testes automatizados
```

## Ligar o envio real de SMS e e-mail (Supabase Auth)

O código já está preparado: com as variáveis preenchidas, o app usa
**Supabase Auth** para enviar e verificar o código por SMS e por
e-mail; sem elas, usa o modo de desenvolvimento descrito acima.

1. Crie um projeto gratuito em [supabase.com](https://supabase.com).
2. No painel do projeto, copie **Project URL** e a chave pública
   **anon/publishable** (Settings → API). Nunca use a `service_role`
   no app.
3. Copie `.env.example` para `.env` e preencha:
   `EXPO_PUBLIC_SUPABASE_URL` e `EXPO_PUBLIC_SUPABASE_ANON_KEY`.
4. Em **Authentication → Providers**, ative **Email** e **Phone**.
   Para SMS de verdade, conecte um provedor de SMS no Supabase
   (ex.: Twilio) com as credenciais dele — o Supabase não envia SMS
   sozinho. Para e-mail, configure o SMTP do projeto para produção.
5. Reinicie o Expo (`npm start`) para carregar o `.env` e teste o
   cadastro: os códigos passam a chegar no celular e no e-mail.

## Fase 2 — backend real (pendente de decisão)

Para virar produto, falta ligar um backend (ex.: **Supabase** ou
**Firebase**) e tratar, no mínimo:

- autenticação real (e-mail/senha, Google/Apple) e **SMS de verdade**;
- banco de usuários/perfis, descoberta real e upload de fotos;
- matches e chat em tempo real, com moderação e denúncia/bloqueio;
- verificação de idade, termos de uso, política de privacidade e
  conformidade com a **LGPD**;
- build EAS e publicação nas lojas.

Detalhes em [`docs/ROADMAP.md`](docs/ROADMAP.md) e
[`docs/SECURITY.md`](docs/SECURITY.md).

## Licença

MIT — veja [`LICENSE`](LICENSE).
