/**
 * lib/supabase/client.ts
 * Browser-side Supabase client (singleton).
 *
 * Dual-mode: when NEXT_PUBLIC_SUPABASE_URL / _ANON_KEY are absent the app
 * runs in DEMO MODE (localStorage auth & storage, like the original dev copy).
 * When present, auth + documents are backed by Supabase.
 */
import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

let browserClient: SupabaseClient | null = null;

/** Returns the singleton browser client, or null in demo mode / on the server. */
export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured || typeof window === 'undefined') return null;
  if (!browserClient) {
    browserClient = createBrowserClient(SUPABASE_URL!, SUPABASE_ANON_KEY!);
  }
  return browserClient;
}
