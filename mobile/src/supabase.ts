import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import { createClient } from '@supabase/supabase-js';
import { projectUrl, publishableKey } from './publicConfig';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL || projectUrl;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY || publishableKey;

export const configured = Boolean(url && key);
export const supabase = configured
  ? createClient(url!, key!, {
      auth: {
        flowType: 'pkce',
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    })
  : null;

AppState.addEventListener('change', (state) => {
  if (!supabase) return;
  if (state === 'active') supabase.auth.startAutoRefresh();
  else supabase.auth.stopAutoRefresh();
});

// Isolate the fresh password proof from the user's normal persisted session.
export const createConfirmationClient = () =>
  createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
      storageKey: 'priskoci-erase-verification',
    },
  });

// Keep the PKCE verifier across restarts. A reset session stays in memory and
// cannot replace the normal login or be restored by the app on the next launch.
function createMailClient(flow: 'signup' | 'recovery') {
  const memory = new Map<string, string>();
  return createClient(url, key, {
    auth: {
      flowType: 'pkce',
      storageKey: 'priskoci-link-' + flow,
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: true,
      storage: {
        getItem: async (k) =>
          k.endsWith('-code-verifier') ? AsyncStorage.getItem(k) : (memory.get(k) ?? null),
        setItem: async (k, v) => {
          if (k.endsWith('-code-verifier')) await AsyncStorage.setItem(k, v);
          else memory.set(k, v);
        },
        removeItem: async (k) => {
          if (k.endsWith('-code-verifier')) await AsyncStorage.removeItem(k);
          else memory.delete(k);
        },
      },
    },
  });
}
export const signupClient = createMailClient('signup');
export const recoveryClient = createMailClient('recovery');
