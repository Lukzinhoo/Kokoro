# Banco de dados

Definido em `supabase/migrations`, para Postgres 15 ou mais novo.

| Tabela | Conteúdo |
| --- | --- |
| `profiles` | Perfil, campos ocultos e situação da conta |
| `photos` | Caminho, ordem e revisão das fotos |
| `settings` | Preferências de descoberta, leitura e avisos |
| `locations` | Posição arredondada (~1 km) |
| `consents` | Aceite dos termos, com versão e data |
| `swipes` | Uma escolha por par (chave `actor, target`) |
| `matches` | Um por par (`user_a < user_b`, único) |
| `messages`, `message_reactions`, `match_reads` | Conversa |
| `blocks`, `reports`, `notifications` | Segurança e avisos |
| `private.memberships`, `private.plan_config` | Plano, estilo e destaque; fase de testes |
| `private.staff`, `private.audit_log`, `private.rate_events` | Equipe, registro e limites |

O esquema `private` não é exposto pela API.

## Planos

`private.plan_of` diz o plano de cada pessoa e o servidor confere cada
benefício. Enquanto `trial_open` for verdadeiro, qualquer pessoa pode
experimentar os planos sem pagar. Para encerrar essa fase:

```sql
update private.plan_config set trial_open = false;
-- Devolve ao grátis quem estava só experimentando:
update private.memberships set plan = 'free';
```

## Desempenho

Com 5 mil perfis compatíveis, `discover` e `explore` responderam em cerca de
0,1 a 0,15 s no ambiente de teste. A pontuação considera as 300 pessoas mais
ativas entre as que combinam.

Com as 20 categorias do Explorar (migração `20261222000400_otaku.sql`), a mesma
medição deu cerca de 0,05 s em `explore` e 0,03 s em `discover`.

## Demonstração

Sem servidor, tudo fica no aparelho: credenciais no SecureStore e o resto em
`kokoro-state-v1`, que migra sozinho os dados de versões antigas.
