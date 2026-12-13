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
