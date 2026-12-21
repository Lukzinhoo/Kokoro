# API

A Fase 1 não tem API própria: não há servidor do Kokoro.

## AniList GraphQL (consumida pelo app)

- Endpoint: `POST https://graphql.anilist.co`
- Uso: buscar animes por título e listar populares no cadastro.
- Resposta mapeada para `{ id, title, coverImage, year }`
  (título em inglês, com fallback para romaji/nativo).
- Erros tratados: limite de requisições (429) e indisponibilidade.

## Fase 2

Com o backend, esta página passa a documentar os endpoints/serviços
de autenticação, perfis, descoberta, matches e chat.
