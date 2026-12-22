# API

Funções do Postgres chamadas por `POST /rest/v1/rpc/<nome>`, sempre com
login. Os erros chegam como códigos, traduzidos em `src/data/errors.ts`.

- **Conta:** `my_account`, `save_profile`, `set_photos`, `save_settings`,
  `set_paused`, `set_location`, `clear_location`, `accept_terms`,
  `export_my_data`, `delete_account`
- **Descoberta:** `discover`, `explore`, `get_profile`, `swipe`,
  `undo_swipe`, `reset_passes`, `likes`
- **Planos:** `choose_plan`, `save_style`, `boost_profile`
- **Conversas:** `connections`, `messages_page`, `send_message`,
  `delete_message`, `react`, `mark_read`, `unmatch`
- **Segurança:** `block_user`, `unblock_user`, `blocked_users`, `report_user`
- **Avisos:** `my_notifications`, `read_notifications`
- **Equipe:** `admin_overview`, `admin_queue`, `admin_set_status`,
  `admin_resolve`, `admin_review_photo`

## Tempo real

- Mudanças em `messages`, `message_reactions` e `notifications`, filtradas
  pelas regras de acesso.
- Canal privado `match:<id>`: `typing` e `read`.

## AniList

`POST https://graphql.anilist.co`: busca de animes. Recebe só o texto
pesquisado.
