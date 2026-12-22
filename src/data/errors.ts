const MESSAGES: Record<string, string> = {
  under_age: 'O Kokoro é exclusivo para maiores de 18 anos.',
  invalid_birth_date: 'Confira a data de nascimento.',
  birth_date_locked: 'A data de nascimento não pode ser alterada.',
  invalid_photos: 'Escolha de 2 a 6 fotos válidas.',
  invalid_image: 'Não foi possível enviar esta imagem.',
  empty_message: 'Escreva uma mensagem.',
  rate_limited: 'Muitas ações em pouco tempo. Aguarde um pouco.',
  not_available: 'Este conteúdo não está mais disponível.',
  invalid_swipe: 'Não foi possível registrar a escolha.',
  nothing_to_undo: 'Não há nada para desfazer.',
  plan_required: 'Este recurso faz parte de um plano. Veja em Perfil, Planos.',
  plans_closed: 'Este plano ainda não está disponível.',
  boost_used: 'Você já usou o destaque desta semana.',
  profile_paused: 'Reative seu perfil antes de usar o destaque.',
  account_suspended: 'Sua conta está suspensa.',
  profile_required: 'Conclua seu perfil para continuar.',
  not_authenticated: 'Sua sessão terminou. Entre de novo.',
  forbidden: 'Você não tem acesso a esta área.',
  invalid_credentials: 'E-mail ou senha incorretos.',
  email_not_confirmed: 'Confirme seu e-mail antes de entrar.',
  otp_expired: 'Código incorreto ou expirado. Peça um novo.',
  email_address_not_authorized:
    'O envio de e-mails do Kokoro ainda está em teste e não aceita este endereço.',
  weak_password:
    'Use 8 ou mais caracteres, com maiúscula, minúscula, número e símbolo.',
  same_password: 'A nova senha precisa ser diferente da atual.',
  email_send_failed:
    'Não foi possível enviar o e-mail agora. Tente de novo em instantes.',
  over_email_send_rate_limit:
    'Muitos e-mails em pouco tempo. Aguarde alguns minutos.',
  over_request_rate_limit: 'Muitas tentativas. Aguarde alguns minutos.',
  offline: 'Sem conexão. Verifique sua internet e tente de novo.',
  unknown: 'Algo deu errado. Tente de novo.',
};

/** Erro com código conhecido e mensagem pronta para a tela. */
export class AppError extends Error {
  readonly code: string;

  constructor(code: string, message?: string) {
    super(message ?? MESSAGES[code] ?? MESSAGES.unknown);
    this.name = 'AppError';
    this.code = code;
  }
}

/** Traduz erros do servidor sem mostrar detalhes técnicos à pessoa. */
export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) {
    return error;
  }
  const { code, message, status } = (error ?? {}) as {
    code?: string;
    message?: string;
    status?: number;
  };
  if (message && MESSAGES[message]) {
    return new AppError(message);
  }
  if (code && MESSAGES[code]) {
    return new AppError(code);
  }
  if (code === '28000' || code === 'PGRST301' || code === 'PGRST303') {
    return new AppError('not_authenticated');
  }
  if (code === '42501') {
    return new AppError('forbidden');
  }
  if (
    status === 0 ||
    /fetch|network|load failed|timeout/i.test(message ?? '')
  ) {
    return new AppError('offline');
  }
  console.warn('Kokoro: erro inesperado', code ?? '', message ?? error);
  return new AppError('unknown');
}

export function messageOf(error: unknown): string {
  return toAppError(error).message;
}
