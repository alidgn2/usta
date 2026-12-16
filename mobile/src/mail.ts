import AsyncStorage from '@react-native-async-storage/async-storage';
import { callbackUrl, type MailFlow } from '../../src/help/mailLinks';
import { supabase, recoveryClient, signupClient } from './supabase';
import type { Session } from '@supabase/supabase-js';

const pendingKey = 'priskoci:mail-intent';
export async function rememberFlow(flow: MailFlow) {
  const current = (await supabase?.auth.getSession())?.data.session;
  await AsyncStorage.setItem(
    pendingKey,
    JSON.stringify({ flow, user: current?.user.id ?? null, at: Date.now() }),
  );
}
export async function sendRecovery(address: string, lang: string) {
  const { error } = await recoveryClient.auth.resetPasswordForEmail(address, {
    redirectTo: callbackUrl('recovery', lang),
  });
  if (!error) await rememberFlow('recovery');
  return { error, data: null };
}
export async function adoptSignup(session: Session) {
  if (!supabase) throw new Error('Not configured');
  const { error } = await supabase.auth.setSession({
    access_token: session.access_token,
    refresh_token: session.refresh_token,
  });
  if (error) throw error;
}

export async function completeMail(code: string): Promise<MailFlow> {
  if (!supabase) throw new Error('Not configured');
  const pending = await AsyncStorage.getItem(pendingKey);
  if (!pending) throw new Error('No pending request');
  const { flow, user, at } = JSON.parse(pending);
  const current = (await supabase.auth.getSession()).data.session?.user.id ?? null;
  if (
    Date.now() - at > 86400000 ||
    user !== current ||
    !['signup', 'recovery', 'email_change'].includes(flow)
  ) {
    throw new Error('This request is no longer current');
  }
  const client = flow === 'signup' ? signupClient : flow === 'recovery' ? recoveryClient : supabase;
  const { data, error } = await client.auth.exchangeCodeForSession(code);
  if (error || !data.session || (user && data.session.user.id !== user)) throw new Error('Invalid link');
  if (flow === 'signup') await adoptSignup(data.session);
  await AsyncStorage.removeItem(pendingKey);
  return flow;
}
