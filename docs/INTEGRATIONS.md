# Integrações

## AniList (ativa)

Busca de animes favoritos no cadastro, via GraphQL público
(`https://graphql.anilist.co`), sem chave de API.
Implementação em `src/features/onboarding/services/anilist.ts`,
com tratamento de limite de requisições (HTTP 429).

## Pendentes (Fase 2)

- Backend (Supabase ou Firebase): autenticação, banco, storage
  de fotos e tempo real.
- Provedores de login social: Google, Apple e Facebook
  (botões já existem no cadastro, ainda sem configuração).
- Serviço de SMS para verificação do celular.
- Push notifications para matches e mensagens.
