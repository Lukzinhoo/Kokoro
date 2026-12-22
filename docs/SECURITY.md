# Segurança e privacidade

| Risco | Proteção |
| --- | --- |
| Ler ou alterar dados de outros (IDOR) | Tabelas fechadas; funções usam `auth.uid()` e conferem a relação |
| Conversas de terceiros | Só os dois do match ativo, também no tempo real e nas imagens |
| SQL Injection | Funções com parâmetros, sem SQL montado por texto |
| XSS | React trata tudo como texto; CSP só aceita scripts do próprio site |
| CSRF | Login por cabeçalho `Authorization`, sem cookies |
| Força bruta e enumeração | Limites do Supabase Auth; mensagens que não revelam se o e-mail existe |
| Servidor próprio na internet | Código de 6 dígitos por 15 minutos e 5 tentativas; limites por visitante e por e-mail; sessões guardadas só como resumo; HTTPS obrigatório |
| Spam e robôs | Limites por pessoa em curtidas, mensagens, denúncias e consultas |
| Rastreamento de localização | Posição arredondada no aparelho, distância em faixas de 5 km e 6 mudanças por dia |
| Uploads maliciosos | Só JPEG até 5 MB, na própria pasta; a foto é recriada no aparelho, sem metadados |
| Links de fotos vazados | Armazenamento privado e links que vencem em 1 hora |
| Menores de idade | Bloqueio no app e no banco; data de nascimento travada; denúncia prioritária |

A sessão do servidor fica no armazenamento do app (`localStorage` na web),
como é padrão no Supabase; por isso a CSP restrita importa.

## LGPD

Aceite registrado com versão, cópia dos dados, correção, controle do que
aparece e exclusão completa, com arquivos incluídos.

## Limites conhecidos

- O servidor próprio não tem CAPTCHA; os limites seguram abuso simples, não um
  ataque distribuído.
- A idade é declarada; não há conferência de documento.
- Não existe selo de verificação, porque não existe verificação.
- Fotos aparecem antes da revisão da equipe. Não há análise automática.
- A denúncia de uma imagem guarda o aviso, mas não uma cópia do arquivo.
