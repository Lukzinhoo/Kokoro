# Kokoro 🌸

Aplicativo de relacionamento para fãs de anime — um “Tinder de anime” com
tema sakura, em português e exclusivo para maiores de 18 anos.

Construído com **Expo / React Native + TypeScript** (Expo Router), com
busca real de animes na [AniList](https://anilist.co) durante o cadastro.

## Dois modos

| | Demonstração | Servidor |
| --- | --- | --- |
| Quando | sem as variáveis do Supabase | com `EXPO_PUBLIC_SUPABASE_URL` e `EXPO_PUBLIC_SUPABASE_ANON_KEY` |
| Pessoas | 36 perfis fictícios, sempre rotulados | só contas reais |
| Dados | neste aparelho ou navegador | Postgres, com regras de acesso |
| Códigos | `123456` | enviados por e-mail |

As telas são as mesmas: as duas implementações seguem a interface de
`src/data/types.ts`.

## Como rodar

Precisa de Node.js 22+.

```bash
npm install
npm run web        # ou: npm start, npm run android, npm run ios
```

## Ligar o servidor (Supabase)

1. Crie um projeto em [supabase.com](https://supabase.com) e instale a
   [CLI](https://supabase.com/docs/guides/local-development/cli/getting-started).
2. Na pasta do projeto, envie o banco (tabelas, regras, tempo real e fotos):

   ```bash
   npx supabase link --project-ref SEU_PROJETO
   npx supabase db push
   ```

3. Em *Authentication → Email Templates*, use os modelos de
   `supabase/templates` em **Confirm signup** e **Reset password**. O app
   confirma por código, então o e-mail precisa mostrar `{{ .Token }}`.
4. Em *Authentication*, deixe a confirmação de e-mail ligada, senha mínima
   de 8 caracteres com maiúscula, minúscula, número e símbolo, e configure
   um SMTP próprio (o envio padrão é limitado a poucos e-mails por hora).
5. No Vercel, em *Settings → Environment Variables*, cadastre as duas
   variáveis do `.env.example` e publique de novo. **Nunca** use a
   `service_role` no app.
6. Para dar acesso à moderação (`/admin`), rode no *SQL Editor*:

   ```sql
   insert into private.staff (user_id)
   select id from auth.users where email = 'pessoa@exemplo.com';
   ```

Antes de abrir ao público, veja [`docs/PRODUCAO.md`](docs/PRODUCAO.md).

## Publicar na web (Vercel)

O `vercel.json` já traz build, rotas, cache e cabeçalhos de segurança. Cada
envio para a `main` publica uma versão nova.

## Qualidade

```bash
npm run typecheck
npm run lint
npm test                 # regras puras
npm run test:backend     # banco e permissões, contra um Supabase local
npm run test:e2e         # app inteiro no navegador, modo demonstração
npm run test:e2e:live    # duas pessoas reais, contra um Supabase local
```

Os dois últimos usam o pacote `playwright`. As variáveis de cada um estão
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
scripts/              Gerador dos retratos fictícios
tests/                Unitários, integração e ponta a ponta
```

## Licença

MIT — veja [`LICENSE`](LICENSE).
