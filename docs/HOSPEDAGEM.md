# Kokoro na internet, com o banco do próprio código

Um servidor só, sempre ligado, guarda o app, as contas, as conversas e as
fotos. Não usa Supabase nem Vercel. O site do Vercel continua sendo a
demonstração.

## O que contratar

| Item | Para quê | Observação |
| --- | --- | --- |
| Servidor com disco permanente | Rodar o Kokoro | 1 GB de memória. Com 512 MB a primeira abertura falha |
| Gmail ou Brevo | Enviar os códigos por e-mail | Grátis: 100 por dia no Gmail, 300 no Brevo |
| Domínio | Endereço próprio e e-mails fora do spam | Recomendado antes de divulgar |

Sem disco permanente (volume), cada atualização apaga todas as contas.

## Passo a passo no Railway

1. Crie o projeto com **Deploy from GitHub repo** e escolha `Kokoro`.
2. Crie um **volume** no serviço, com o caminho `/dados`.
3. Em **Variables**, preencha:

   | Variável | Valor |
   | --- | --- |
   | `KOKORO_GMAIL_URL` | endereço do script do Gmail (veja abaixo) |
   | `KOKORO_GMAIL_SENHA` | senha que o script mostrou (secreta: só no Railway) |
   | `PORT` | `4190` |
   | `KOKORO_MODERADOR` | e-mail da conta que modera (opcional) |

4. Em **Settings → Networking**, gere o endereço público.
5. Abra o endereço e crie uma conta. O código precisa chegar por e-mail.

O servidor não inicia se faltar o volume ou uma variável obrigatória; o motivo
aparece no registro (*Deploy Logs*). `KOKORO_MODERADOR` só vale para conta que
já existe: crie a conta e reinicie.

## Enviar os códigos pelo seu Gmail

Serve para testar sem criar outra conta. Quem recebe vê o seu endereço do
Gmail como remetente.

1. Abra <https://script.google.com>, crie um projeto e troque todo o conteúdo
   pelo de [gmail.gs](gmail.gs). Salve.
2. Escolha a função `preparar`, clique em **Executar** e autorize. O registro
   mostra a `KOKORO_GMAIL_SENHA`.
3. Em **Implantar → Nova implantação → App da Web**, use *Executar como: eu* e
   *Quem pode acessar: qualquer pessoa*. O endereço que termina em `/exec` é a
   `KOKORO_GMAIL_URL`.

O endereço é aberto, mas o script só envia para quem tem a senha.

Para usar o Brevo, preencha `BREVO_API_KEY` e `KOKORO_EMAIL` (remetente
confirmado lá) no lugar das duas variáveis do Gmail. Prefira o Brevo com
domínio próprio ao abrir para o público.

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
