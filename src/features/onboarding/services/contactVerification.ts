import { isValidEmail, normalizeBrazilianPhone, normalizeEmail } from '../../../domain/contact';
import { getSupabase, isSupabaseConfigured } from '../../../services/supabase';

export const DEV_CODE = '123456';
export const CODE_TTL_MS = 5 * 60 * 1000;
export const RESEND_COOLDOWN_MS = 60 * 1000;
export const MAX_ATTEMPTS = 5;

export type ContactChannel = 'phone' | 'email';

interface DevSession {
  expiresAt: number;
  attempts: number;
  lastSentAt: number;
}

const devSessions = new Map<string, DevSession>();

function key(channel: ContactChannel, destination: string) {
  return `${channel}:${destination}`;
}

function assertDestination(channel: ContactChannel, destination: string): string {
  if (channel === 'phone') {
    const phone = normalizeBrazilianPhone(destination);
    if (!phone) throw new Error('Informe um número de celular brasileiro válido, com DDD e 9 dígitos.');
    return phone;
  }
  const email = normalizeEmail(destination);
  if (!isValidEmail(email)) throw new Error('Informe um e-mail válido.');
  return email;
}

export function isRealVerificationConfigured(): boolean {
  return isSupabaseConfigured;
}

export async function sendContactCode(channel: ContactChannel, destination: string): Promise<void> {
  const target = assertDestination(channel, destination);
  const supabase = getSupabase();

  if (supabase) {
    const { error } = channel === 'phone'
      ? await supabase.auth.signInWithOtp({ phone: target })
      : await supabase.auth.signInWithOtp({ email: target, options: { shouldCreateUser: true } });
    if (error) throw new Error(error.message);
    return;
  }

  const now = Date.now();
  const existing = devSessions.get(key(channel, target));
  if (existing && now - existing.lastSentAt < RESEND_COOLDOWN_MS) {
    const seconds = Math.ceil((RESEND_COOLDOWN_MS - (now - existing.lastSentAt)) / 1000);
    throw new Error(`Aguarde ${seconds}s para reenviar o código.`);
  }
  devSessions.set(key(channel, target), {
    expiresAt: now + CODE_TTL_MS,
    attempts: 0,
    lastSentAt: now,
  });
}

export async function verifyContactCode(
  channel: ContactChannel,
  destination: string,
  code: string,
): Promise<void> {
  const target = assertDestination(channel, destination);
  const cleanCode = code.replace(/\D/g, '');
  if (cleanCode.length !== 6) throw new Error('Informe o código de 6 dígitos.');

  const supabase = getSupabase();
  if (supabase) {
    const { error } = channel === 'phone'
      ? await supabase.auth.verifyOtp({ phone: target, token: cleanCode, type: 'sms' })
      : await supabase.auth.verifyOtp({ email: target, token: cleanCode, type: 'email' });
    if (error) throw new Error(error.message);
    return;
  }

  const session = devSessions.get(key(channel, target));
  if (!session) throw new Error('Solicite um novo código para continuar.');
  if (Date.now() > session.expiresAt) {
    devSessions.delete(key(channel, target));
    throw new Error('Código expirado. Solicite um novo código.');
  }
  if (session.attempts >= MAX_ATTEMPTS) {
    throw new Error('Muitas tentativas. Solicite um novo código.');
  }
  if (cleanCode !== DEV_CODE) {
    session.attempts += 1;
    const remaining = MAX_ATTEMPTS - session.attempts;
    throw new Error(
      remaining > 0
        ? `Código incorreto. Restam ${remaining} tentativa(s).`
        : 'Código incorreto. Solicite um novo código.',
    );
  }
  devSessions.delete(key(channel, target));
}
