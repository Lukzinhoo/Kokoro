# Segurança e privacidade

## Fase 1 (local, sem backend)

- Nenhum dado sai do aparelho, exceto a busca de animes na AniList
  (somente o texto pesquisado).
- A senha nunca é salva em texto puro: guarda-se hash SHA-256 com
  salt aleatório e iterações (expo-crypto), no SecureStore
  (Keychain/Keystore). Na web, sem SecureStore, usa-se o
  armazenamento local do navegador — só para demonstração.
- Perfil, curtidas, matches e mensagens ficam no AsyncStorage.
- Fotos são copiadas para a pasta de documentos do app.
- Sem servidor, não há recuperação de senha nem sincronização.
- SMS é simulado (código fixo) apenas em desenvolvimento; em build
  de produção o envio lança erro até o serviço real ser configurado.

## Antes de publicar (Fase 2)

- Autenticação e autorização no servidor; nunca confiar no cliente.
- Verificação de idade (18+), moderação de fotos/textos, denúncia
  e bloqueio desde o lançamento.
- Política de privacidade, termos de uso e direitos do titular
  conforme a LGPD (acesso, correção, exclusão da conta e dos dados).
- Segredos fora do app: variáveis `EXPO_PUBLIC_*` são públicas.
