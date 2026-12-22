# Kokoro na internet, com o banco do próprio código

Um servidor só, sempre ligado, guarda o app, as contas, as conversas e as
fotos. Não usa Supabase nem Vercel. O site do Vercel continua sendo a
demonstração.

## O que contratar

| Item | Para quê | Observação |
| --- | --- | --- |
| Servidor com disco permanente | Rodar o Kokoro | 1 GB de memória. Com 512 MB a primeira abertura falha |
| Brevo | Enviar os códigos por e-mail | O plano grátis envia 300 e-mails por dia |
| Domínio | Endereço próprio e e-mails fora do spam | Recomendado antes de divulgar |

Sem disco permanente (volume), cada atualização apaga todas as contas.

## Passo a passo no Railway

1. Crie o projeto com **Deploy from GitHub repo** e escolha `Kokoro`.
2. Crie um **volume** no serviço, com o caminho `/dados`.
3. Em **Variables**, preencha:

   | Variável | Valor |
   | --- | --- |
   | `BREVO_API_KEY` | chave da API do Brevo (secreta: só no Railway) |
   | `KOKORO_EMAIL` | remetente confirmado no Brevo |
   | `KOKORO_MODERADOR` | e-mail da conta que modera (opcional) |

4. Em **Settings → Networking**, gere o endereço público.
5. Abra o endereço e crie uma conta. O código precisa chegar por e-mail.

O servidor não inicia se faltar o volume ou uma variável obrigatória; o motivo
aparece no registro (*Deploy Logs*). `KOKORO_MODERADOR` só vale para conta que
já existe: crie a conta e reinicie.

## Conferir na primeira vez

- O registro não mostra "cabeçalho x-real-ip ausente". Se mostrar, defina
  `KOKORO_IP_HEADER` com o cabeçalho que a hospedagem usa. Sem ele, os limites
  por visitante juntam todo mundo.
- Use um cabeçalho que a hospedagem sempre sobrescreva; se o visitante puder
  escolher o valor, ele escapa dos limites.
- Rode um único servidor por volume. O banco não aceita dois ao mesmo tempo.

## Cópias e restauração

Uma cópia do banco por dia fica em `/dados/copias`, com as últimas 7. Para
voltar a uma delas, defina `KOKORO_RESTAURAR` com o nome do arquivo e
reinicie. Cada nome é restaurado uma vez só, e o banco anterior fica guardado
como `banco-antes-...`.

As cópias ficam no mesmo disco e não incluem as fotos. Contra a perda do
disco, ligue também os *backups* do volume na hospedagem.

## Limites medidos

Com 1 GB de memória, 60 pessoas usando ao mesmo tempo tiveram metade das
respostas em menos de 10 ms e 95% em menos de 0,3 s, sem erros, com cerca de
400 MB. Em 4 quedas bruscas, nenhuma gravação confirmada se perdeu. Quando o
Kokoro crescer além de um servidor, as tabelas e regras servem em qualquer
Postgres 15+.
