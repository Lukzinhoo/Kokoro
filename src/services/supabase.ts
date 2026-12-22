import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const configured = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();

/** `npm run local`: servidor e banco no próprio computador. */
export const isLocalServer = configured === 'local';

// O servidor local fica no mesmo endereço do app, seja qual for.
const url = isLocalServer ? window.location.origin : configured;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim();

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
