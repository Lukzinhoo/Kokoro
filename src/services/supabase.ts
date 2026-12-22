import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const configured = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();

/** `npm run local`: servidor e banco no próprio computador, sem e-mails. */
export const isLocalServer = configured === 'local';

// O servidor do Kokoro (local ou na internet) atende no endereço do app.
const sameAddress = isLocalServer || configured === 'mesmo-endereco';
const url = sameAddress ? window.location.origin : configured;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim();

/** Só o Supabase manda um link além do código. */
export const emailHasLink = Boolean(configured) && !sameAddress;

export const isSupabaseConfigured = Boolean(url && anonKey);

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  if (!client) {
    client = createClient(url as string, anonKey as string, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        // Links de e-mail só valem no navegador que os pediu (PKCE) e são
        // tratados pela tela /confirm.
        flowType: 'pkce',
        detectSessionInUrl: false,
      },
    });
  }
  return client;
}
