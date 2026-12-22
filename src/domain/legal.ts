/** Mude a versão sempre que o texto mudar: o aceite é registrado com ela. */
export const TERMS_VERSION = '2026-12-rascunho';

export interface LegalDocument {
  title: string;
  sections: { heading: string; text: string }[];
}

/**
 * Textos provisórios, fiéis ao que o app faz hoje. Antes de abrir ao
 * público, precisam de revisão jurídica e dos dados do responsável.
 */
export const LEGAL: Record<'terms' | 'privacy' | 'community', LegalDocument> = {
  terms: {
    title: 'Termos de uso',
    sections: [
      {
        heading: 'Quem pode usar',
        text: 'O Kokoro é só para maiores de 18 anos. Você declara que a data de nascimento informada é verdadeira. Contas de menores são removidas.',
      },
      {
        heading: 'Sua conta',
        text: 'Use uma conta por pessoa, com informações e fotos suas. Não compartilhe sua senha nem os códigos que enviamos.',
      },
      {
        heading: 'O que não é permitido',
        text: 'Assédio, ameaças, discriminação, golpes, pedidos de dinheiro, propaganda, conteúdo sexual ou violento e uso automatizado do serviço.',
      },
      {
        heading: 'Moderação',
        text: 'Denúncias são analisadas pela equipe, que pode remover fotos, suspender ou encerrar contas que descumpram estes termos.',
      },
      {
        heading: 'Encontros',
        text: 'Não verificamos a identidade nem os antecedentes de quem usa o Kokoro. Tenha cuidado ao compartilhar dados e ao marcar encontros.',
      },
    ],
  },
  privacy: {
    title: 'Política de privacidade',
    sections: [
      {
        heading: 'O que guardamos',
        text: 'E-mail, dados do perfil, fotos, preferências, curtidas, matches, mensagens, bloqueios e denúncias. A senha é guardada de forma cifrada e não pode ser lida por nós.',
      },
      {
        heading: 'Localização',
        text: 'É opcional. Seu aparelho arredonda a posição para cerca de 1 km antes de enviar. As outras pessoas veem apenas uma distância aproximada, em faixas de 5 km, e você pode escondê-la.',
      },
      {
        heading: 'O que os outros veem',
        text: 'Só o que está no seu perfil público. Data de nascimento, e-mail e posição nunca são mostrados. Em Editar perfil você escolhe o que esconder.',
      },
      {
        heading: 'Mensagens',
        text: 'Apenas as duas pessoas do match leem a conversa. Se uma mensagem for denunciada, a equipe recebe somente aquele trecho.',
      },
      {
        heading: 'Seus direitos (LGPD)',
        text: 'Você pode corrigir seus dados, baixar uma cópia deles e excluir a conta em Configurações. A exclusão apaga perfil, fotos, curtidas, matches e mensagens.',
      },
      {
        heading: 'Serviços de terceiros',
        text: 'A busca de animes envia à AniList apenas o texto pesquisado.',
      },
    ],
  },
  community: {
    title: 'Diretrizes da comunidade',
    sections: [
      {
        heading: 'Seja você',
        text: 'Use fotos suas e informações verdadeiras.',
      },
      {
        heading: 'Respeite',
        text: 'Um “não” ou a falta de resposta encerram o assunto. Ofensas e insistência levam à suspensão.',
      },
      {
        heading: 'Desconfie de pressa',
        text: 'Nunca envie dinheiro, senhas, códigos ou fotos íntimas. Quem pede isso deve ser denunciado.',
      },
      {
        heading: 'No primeiro encontro',
        text: 'Marque em lugar público, vá e volte por conta própria e avise alguém de confiança.',
      },
    ],
  },
};
