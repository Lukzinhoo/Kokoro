# Changelog

## Pronto para hospedar

- O servidor com banco próprio pode ser aberto na internet: códigos sorteados
  e enviados por e-mail, limites por visitante e por e-mail, cópias diárias e
  restauração (docs/HOSPEDAGEM.md).
- Os códigos podem sair pelo Gmail de quem administra, sem outra conta.
- Correções: um endereço malformado derrubava o servidor local; o tempo real
  aceitava conexões sem login; a chave de sessão era guardada sem proteção.

## Planos (sem cobrança)

- Tela de planos: Otaku, Senpai e Sensei, com preço “em breve” e opção de
  experimentar sem pagar.
- Molduras, temas da página do perfil e emblema Sensei.
- Filtros por arquétipo e por legendado ou dublado.
- Destaque semanal de 24 horas, sempre identificado no cartão.

## Visual otaku

- Explorar por universo de anime (shounen, romance, isekai, mecha...) e
  “Mesmos animes que você”.
- Ficha de personagem: arquétipo, legendado ou dublado e personagem favorito.
- Rank e missões do perfil, que abrem a parte certa da edição.
- Match com linhas de mangá, carimbos em japonês e gostos em comum no cartão.

## Banco local

- `npm run local`: app completo no computador, com Postgres embutido,
  login, fotos e tempo real, sem depender de serviço externo.

## Plataforma completa

- Servidor no Supabase: contas, perfis, curtidas, matches, mensagens,
  avisos, bloqueios, denúncias e moderação.
- Explorar, Curtidas, Notificações, Configurações e barra lateral.
- Supercurtida, tema claro/escuro, busca de conversas, reações, respostas,
  imagens, leitura e digitação.
- Recuperação de senha, cópia dos dados e exclusão de conta.
- Banco criado pelo Vercel é instalado sozinho no build.
- E-mails aceitam código ou link de confirmação.
- Correções: o cadastro com servidor criava duas contas e não salvava a
  senha; o campo “gênero” guardava a orientação sexual.
- Botões de Google, Apple e Facebook removidos até funcionarem.

## Carrossel de fotos

- Perfil: deslize, toque ou use as setas para ver todas as suas fotos.
- Descobrir: toque nos lados do card para trocar de foto; cada perfil
  fictício passou a ter três retratos.

## Novo visual da área logada

- Descobrir com card em tela cheia, detalhes do perfil, botões
  redondos, desfazer a última escolha e saída animada.
- Retratos ilustrados originais para os 36 perfis fictícios, gerados
  por `scripts/demo-portraits.js`.
- Matches em grade, conversas com “Novos matches” e “Sua vez”, chat e
  perfil redesenhados; ícones vetoriais no lugar de emojis.
- Cadastro e boas-vindas com a mesma tipografia e cores.
- Correções: a tela “Perfil criado” volta a aparecer no fim do cadastro
  e o logo não perde mais o coração ao trocar de aba.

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
