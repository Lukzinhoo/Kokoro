import { getSupabase } from '../services/supabase';
import { createDemoApi } from './demoApi';
import { createSupabaseApi } from './supabaseApi';
import type { KokoroApi } from './types';

const client = getSupabase();

/** Com as chaves do Supabase, servidor real; sem elas, demonstração. */
export const api: KokoroApi = client
  ? createSupabaseApi(client)
  : createDemoApi();
