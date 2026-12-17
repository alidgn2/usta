import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;

// Supabase's current dashboard calls this the Publishable Key.
// Keep the ANON_KEY fallback for existing deployments and older .env files.
const supabaseKey = (
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY
) as string;

if (!supabaseUrl || !supabaseKey) {
  throw new Error(
    'Missing Supabase env vars. Set VITE_SUPABASE_URL and either VITE_SUPABASE_PUBLISHABLE_KEY or VITE_SUPABASE_ANON_KEY.',
  );
}

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export const confirmationClient = () => createClient(supabaseUrl, supabaseKey, {
  auth: { storageKey: 'priskoci-delete-proof', persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});

export type { User, Session } from '@supabase/supabase-js';
