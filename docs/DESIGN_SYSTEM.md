# Design system

- **Temas:** claro, escuro e igual ao aparelho, em `src/theme/index.ts`.
  Use `useColors()` e `makeStyles()`; não fixe cores nas telas.
- **Boas-vindas e cadastro** ficam sempre no fundo sakura escuro.
- **Destaque:** rosa. Botão principal com fundo `accentStrong` e texto
  branco; `accent` só para texto e ícones.
- **Sobre fotos** o texto é claro nos dois temas (`ON_PHOTO`).
- **Componentes:** `src/features/app/components.tsx`. Ícones em
  `src/components/icons`, um traço só, sem emojis no lugar de ícones.
- **Toque:** áreas de 44 px ou mais. Respeite `useReducedMotion()`.
- Perfis fictícios exibem sempre o selo de demonstração.
