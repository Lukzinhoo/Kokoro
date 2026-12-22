# Arquitetura

Expo / React Native + TypeScript, com Expo Router. O servidor é o Supabase:
Postgres, login, arquivos e tempo real.

```
telas → src/store → src/data (KokoroApi) ┬ supabaseApi → funções no Postgres
                                         └ demoApi → armazenamento local
```

- **Regras no banco.** O app nunca escreve em tabelas: chama funções que
  identificam a pessoa por `auth.uid()` e fazem tudo em uma transação. É o
  que impede matches duplicados, mesmo com curtidas simultâneas.
- **Conta** (`store/account.ts`): decide se a pessoa vê o início, o
  cadastro, o app ou o aviso de suspensão.
- **Caixa de entrada** (`store/inbox.ts`): conversas, curtidas e avisos em
  um lugar só, atualizados pelo tempo real.
- **Fila de Descobrir** (`features/app/Deck.tsx`): a escolha aparece na hora
  e segue para o servidor; se falhar, o card volta.
- **Mensagens:** o id nasce no aparelho, então reenviar não duplica.
- **Computador** (1000 px ou mais): barra lateral com conversas no lugar das
  abas.
- **Servidor local** (`scripts/local`): PGlite com as mesmas migrações e um
  servidor pequeno que fala o protocolo do supabase-js. O app é o mesmo do
  modo servidor.
