# Changelog

## Melhorias visuais e de uso na web

- Títulos legíveis sobre o fundo; fundo em WebP (2 MB → 113 KB).
- Computador: abas centralizadas, cards de match com tamanho certo,
  setas ← → em Descobrir e Enter para enviar no chat.
- Textos do cadastro com acentuação corrigida; logins ainda não
  disponíveis aparecem como “em breve”.
- Página não encontrada em português; ícone, idioma e descrição do site.

## Correções da versão web e publicação no Vercel

- Build: retratos de demonstração ausentes não quebram mais o app.
- Cadastro na web: adicionar foto funciona e as fotos sobrevivem ao
  recarregar a página.
- Sair, apagar a conta ou abrir uma aba deslogado não deixa mais a tela
  em branco (Descobrir passou a ser `/discover`).
- Conversa em tela própria: recarregar `/chat/<id>` mantém a conversa.
- `vercel.json` com build e rotas.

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
