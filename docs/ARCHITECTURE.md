# Arquitetura

Expo / React Native + TypeScript, navegação com Expo Router.

- `app/` — rotas: boas-vindas/login (`index`), cadastro
  (`(onboarding)/register`) e área logada (`(app)/` com abas
  Descobrir, Matches, Chat e Perfil; conversa em `chat/[matchId]`, fora das abas).
- `src/features/` — telas por funcionalidade (auth, onboarding, app).
- `src/domain/` — tipos do perfil, rótulos em pt-BR e a regra de
  compatibilidade (animes/gêneros/interesses em comum).
- `src/store/useKokoroStore.ts` — estado global (zustand) persistido
  com AsyncStorage: perfil, curtidas, passes, matches e mensagens.
- `src/services/localAuth.ts` — conta local: hash da senha com salt
  (expo-crypto) e sessão no SecureStore. Sem backend na Fase 1.
- `src/services/photoService.ts` — seleção, tratamento e persistência
  das fotos do perfil no aparelho.
- `src/theme/` — design system (cores, espaçamento, raio, tipografia).

Na Fase 2, `localAuth` e os perfis de demonstração
(`src/features/app/demoProfiles.ts`) são substituídos pelo backend;
as telas consomem a mesma store.
