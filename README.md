# Kokoro 🌸

Aplicativo de relacionamento para fãs de anime — um “Tinder de anime” com
tema sakura, em português e exclusivo para maiores de 18 anos.

Construído com **Expo / React Native + TypeScript** (Expo Router), com
busca real de animes na [AniList](https://anilist.co) durante o cadastro.

## Estado atual — Fase 1 (protótipo jogável, sem backend)

O fluxo completo funciona **no aparelho**, sem servidor:

- **Cadastro em 21 passos**: celular (verificação simulada em
  desenvolvimento), e-mail e senha, termos, perfil, preferências de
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

> ⚠️ Não há backend nesta fase: nada sai do aparelho, não existe
> recuperação de senha por e-mail, o SMS é simulado (código `123456`,
> apenas em desenvolvimento) e login com Google/Apple/Facebook ainda
> não está configurado.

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

## Estrutura

```
app/                  Rotas do Expo Router
  index.tsx           Boas-vindas + login
  (onboarding)/       Cadastro
  (app)/              Área logada (abas Descobrir/Matches/Chat/Perfil)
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
