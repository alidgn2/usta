import AsyncStorage from '@react-native-async-storage/async-storage';
import { pushDecision } from './pushPolicy';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { supabase } from './supabase';
import type { Language } from './translations';
import type { Role } from './Kit';

export type Notice = { kind: 'message' | 'offer'; role: Role };
const projectId = Constants.easConfig?.projectId ?? Constants.expoConfig?.extra?.eas?.projectId;
const supported =
  Constants.executionEnvironment !== ExecutionEnvironment.StoreClient &&
  !!projectId &&
  (Platform.OS === 'android' || (Platform.OS === 'ios' && Constants.expoConfig?.extra?.apnsReady === true));
type State = 'off' | 'on' | 'denied' | 'problem' | 'setup';
let queue = Promise.resolve();
function serial(task: () => Promise<void>) {
  const result = queue.then(task);
  queue = result.catch(() => {});
  return result;
}
export async function logout() {
  await serial(async () => {
    if (!supabase) return;
    if (supported) await supabase.rpc('priskoci_disable_push');
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) throw error;
  });
}

export function usePush(user: string | undefined, lang: Language, open: (notice: Notice) => void) {
  const [state, setState] = useState<State>(supported ? 'off' : 'setup');
  const [busy, setBusy] = useState(false);
  const openRef = useRef(open);
  openRef.current = open;
  const run = useRef<(enabled?: boolean) => void>(() => {});
  useEffect(() => {
    const db = supabase;
    if (!db || !user || !supported) {
      setState(supported ? 'off' : 'setup');
      return;
    }
    const storageKey = 'priskoci:push:' + user;
    let live = true;
    let subscription: { remove(): void } | undefined, response: { remove(): void } | undefined;
    let installation: string | null = null;
    let seen = '';
    const apply = (enabled?: boolean) => {
      if (!live) return;
      setBusy(true);
      void serial(async () => {
        if (!live || (await db.auth.getSession()).data.session?.user.id !== user) return;
        const disable = async () => {
          const result = await db.rpc('priskoci_disable_push');
          if (result.error) throw result.error;
          installation = null;
        };
        const choice = await AsyncStorage.getItem(storageKey);
        if (enabled === false || (enabled === undefined && choice === 'off')) {
          await disable();
          await AsyncStorage.setItem(storageKey, 'off');
          if (live) setState('off');
          return;
        }
        const api = await import('expo-notifications');
        if (!live) return;
        if (Platform.OS === 'android') {
          await api.setNotificationChannelAsync('default', {
            name: 'PRISKOČI',
            importance: api.AndroidImportance.HIGH,
            sound: 'default',
            vibrationPattern: [0, 200, 100, 200],
          });
        }
        api.setNotificationHandler({
          handleNotification: async (notification) => ({
            shouldPlaySound: notification.request.content.data?.kind === 'test',
            shouldShowBanner: notification.request.content.data?.kind === 'test',
            shouldShowList: true,
            shouldSetBadge: false,
          }),
        });
        let permission = await api.getPermissionsAsync();
        const decision = pushDecision(choice, enabled, permission.granted, permission.canAskAgain);
        if (live && decision === 'ask' && AppState.currentState === 'active') {
          permission = await api.requestPermissionsAsync();
        }
        if (!permission.granted) {
          if (!live) return;
          if (decision === 'ask' && permission.status === 'undetermined') return;
          await AsyncStorage.setItem(storageKey, 'denied');
          setState('denied');
          await disable();
          return;
        }
        await AsyncStorage.setItem(storageKey, 'on');
        let timeout: ReturnType<typeof setTimeout> | undefined;
        const token = await Promise.race([
          api.getExpoPushTokenAsync({ projectId }).then((value) => value.data),
          new Promise<never>((_, reject) => {
            timeout = setTimeout(() => reject(new Error('Registration timeout')), 18000);
          }),
        ]).finally(() => clearTimeout(timeout));
        if (!live || (await db.auth.getSession()).data.session?.user.id !== user) return;
        const reg = await db.rpc('priskoci_register_push', {
          p_token: token,
          p_platform: Platform.OS,
          p_language: lang,
        });
        if (reg.error || !reg.data) throw new Error('Registration failed');
        installation = reg.data;
        if (live) setState('on');
        const handle = (event: import('expo-notifications').NotificationResponse | null) => {
          if (!live || !event || !installation) return;
          const { content, identifier } = event.notification.request;
          const { device, kind, role } = content.data ?? {};
          if (
            device !== installation ||
            identifier === seen ||
            (kind !== 'offer' && kind !== 'message') ||
            (role !== 'customer' && role !== 'provider')
          )
            return;
          seen = identifier;
          api.clearLastNotificationResponse();
          openRef.current({ kind, role });
        };
        if (!response) response = api.addNotificationResponseReceivedListener(handle);
        handle(api.getLastNotificationResponse());
        if (!subscription) subscription = api.addPushTokenListener(() => apply());
      })
        .catch(() => {
          if (live) setState('problem');
        })
        .finally(() => {
          if (live) setBusy(false);
        });
    };
    run.current = apply;
    apply();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') apply();
    });
    return () => {
      live = false;
      run.current = () => {};
      sub.remove();
      subscription?.remove();
      response?.remove();
    };
  }, [user, lang]);
  return { state, busy, change: (enabled?: boolean) => run.current(enabled) };
}
