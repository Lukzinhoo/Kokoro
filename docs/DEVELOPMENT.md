# Desenvolvimento

## Requisitos

- Node.js 20+ (testes usam o runner nativo do Node 22+)
- Expo Go no celular ou emulador Android/simulador iOS

## Comandos

```bash
npm install
npm start           # servidor de desenvolvimento do Expo
npm run android     # emulador Android
npm run ios         # simulador iOS (macOS)
npm run web         # navegador
npm run typecheck   # tsc --noEmit
npm run lint        # ESLint (configuração oficial do Expo)
npm test            # testes da lógica pura (node --test)
```

## Convenções

- Textos da interface em português brasileiro.
- Rotas em `app/`; componentes e regras fora das rotas, em `src/`.
- Novas dependências com `npx expo install <pacote>` (versões
  compatíveis com o SDK); veja `AGENTS.md`.
- O cadastro em desenvolvimento usa SMS simulado: código `123456`.
- Antes de entregar: `npm run typecheck`, `npm run lint` e `npm test`.
