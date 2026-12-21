# Changelog

## Fase 1 — protótipo jogável

- Cadastro fechado: fotos (2–6, com foto principal), revisão do
  perfil e tela de perfil criado (passos 19–21).
- Área logada com abas Descobrir (swipe curtir/passar), Matches,
  Chat simulado e Perfil (ver/editar, sair, apagar conta local).
- Perfis fictícios de demonstração, rotulados na interface, com
  compatibilidade por animes/gêneros/interesses e match simulado.
- Persistência local (AsyncStorage + zustand) e login com a conta
  criada no aparelho; senha com hash + salt no SecureStore.
- Limpeza: template morto e componentes órfãos removidos, README e
  documentação preenchidos, scripts de typecheck/lint/teste.

## Antes da Fase 1

- Boas-vindas, login (visual) e cadastro em 18 passos com busca de
  animes na AniList e serviço de fotos.
