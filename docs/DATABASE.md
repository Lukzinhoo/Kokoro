# Dados

## Fase 1 — armazenamento local

| Onde | O quê |
| --- | --- |
| SecureStore | Credenciais locais (e-mail, celular, salt e hash da senha) e sessão ativa |
| AsyncStorage (`kokoro-state-v1`) | Perfil, e-mail da sessão, curtidas, passes, matches e mensagens |
| Pasta de documentos | Fotos do perfil (`profile-photos/`) |

Uma conta local por aparelho: cadastrar de novo substitui a conta e
o perfil anteriores. Apagar a conta (aba Perfil) remove credenciais,
sessão, perfil e interações.

## Fase 2 — banco no servidor

Modelagem prevista: usuários, perfis, fotos, preferências,
curtidas/passes, matches, mensagens, denúncias e bloqueios,
com regras de acesso por usuário (ex.: RLS no Supabase).
