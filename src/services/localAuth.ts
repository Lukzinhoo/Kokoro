import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

/**
 * Conta local da Fase 1 — sem backend.
 *
 * A conta criada no cadastro fica salva apenas neste aparelho: o e-mail
 * e o hash da senha (SHA-256 com salt aleatório e iterações, via
 * expo-crypto) vão para o SecureStore; a senha em si nunca é gravada.
 * Na web o SecureStore não existe, então cai para o AsyncStorage
 * (localStorage) — apenas para a demonstração funcionar no navegador.
 *
 * Isto NÃO substitui autenticação real: na Fase 2, login, cadastro e
 * sessão passam a ser responsabilidade do backend (Supabase/Firebase).
 */

const CREDENTIALS_KEY = 'kokoro.credentials.v1';
const SESSION_KEY = 'kokoro.session.v1';
const HASH_ITERATIONS = 1000;

interface LocalCredentials {
  email: string;
  phone: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
}

async function secureGet(key: string): Promise<string | null> {
  if (await SecureStore.isAvailableAsync()) {
    return SecureStore.getItemAsync(key);
  }
  return AsyncStorage.getItem(key);
}

async function secureSet(key: string, value: string): Promise<void> {
  if (await SecureStore.isAvailableAsync()) {
    await SecureStore.setItemAsync(key, value);
    return;
  }
  await AsyncStorage.setItem(key, value);
}

async function secureDelete(key: string): Promise<void> {
  if (await SecureStore.isAvailableAsync()) {
    await SecureStore.deleteItemAsync(key);
    return;
  }
  await AsyncStorage.removeItem(key);
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

async function hashPassword(
  password: string,
  salt: string,
): Promise<string> {
  let hash = `${salt}:${password}`;

  for (let round = 0; round < HASH_ITERATIONS; round += 1) {
    hash = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      hash,
    );
  }

  return hash;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

async function readCredentials(): Promise<LocalCredentials | null> {
  const raw = await secureGet(CREDENTIALS_KEY);
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as LocalCredentials;
  } catch {
    return null;
  }
}

/** Cria (ou substitui) a conta local deste aparelho. */
export async function createLocalAccount(
  email: string,
  phone: string,
  password: string,
): Promise<void> {
  const salt = bytesToHex(await Crypto.getRandomBytesAsync(16));
  const credentials: LocalCredentials = {
    email: normalizeEmail(email),
    phone,
    salt,
    passwordHash: await hashPassword(password, salt),
    createdAt: new Date().toISOString(),
  };

  await secureSet(CREDENTIALS_KEY, JSON.stringify(credentials));
  await saveSession(credentials.email);
}

export type LoginResult =
  | { ok: true; email: string }
  | { ok: false; message: string };

/** Confere e-mail/senha contra a conta local salva neste aparelho. */
export async function loginLocal(
  email: string,
  password: string,
): Promise<LoginResult> {
  const credentials = await readCredentials();

  if (!credentials) {
    return {
      ok: false,
      message:
        'Nenhuma conta foi criada neste aparelho ainda. Toque em “Criar conta” para começar.',
    };
  }

  if (credentials.email !== normalizeEmail(email)) {
    return {
      ok: false,
      message: 'E-mail ou senha incorretos para a conta deste aparelho.',
    };
  }

  const candidate = await hashPassword(password, credentials.salt);

  if (candidate !== credentials.passwordHash) {
    return {
      ok: false,
      message: 'E-mail ou senha incorretos para a conta deste aparelho.',
    };
  }

  await saveSession(credentials.email);
  return { ok: true, email: credentials.email };
}

export async function saveSession(email: string): Promise<void> {
  await secureSet(
    SESSION_KEY,
    JSON.stringify({ email, issuedAt: new Date().toISOString() }),
  );
}

/** E-mail da sessão ativa, se houver uma salva neste aparelho. */
export async function readSession(): Promise<string | null> {
  const raw = await secureGet(SESSION_KEY);
  if (!raw) {
    return null;
  }

  try {
    const session = JSON.parse(raw) as { email?: string };
    return session.email ?? null;
  } catch {
    return null;
  }
}

export async function clearSession(): Promise<void> {
  await secureDelete(SESSION_KEY);
}

/** Apaga conta local e sessão (o perfil/interações são limpos na store). */
export async function deleteLocalAccount(): Promise<void> {
  await secureDelete(CREDENTIALS_KEY);
  await secureDelete(SESSION_KEY);
}
