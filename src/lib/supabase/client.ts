import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let client: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient {
  if (client) return client;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    const missing = ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY']
      .filter(k => !process.env[k]).join(', ');
    console.warn(`[Supabase] Missing: ${missing}. Using placeholder.`);

    client = createClient(
      'https://placeholder.supabase.co',
      'placeholder',
      { auth: { persistSession: false, autoRefreshToken: false } }
    ) as SupabaseClient;
    return client;
  }

  client = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  return client;
}

export const supabase = getSupabaseClient();