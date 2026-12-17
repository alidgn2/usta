import { cases } from '../../src/help/cases';
import { local } from '../../src/help/topics';
import React, { useState, useEffect } from 'react';
import { Alert, Linking, Pressable, Text, TextInput, Switch, View, ScrollView } from 'react-native';
import { preferences as c } from './preferences';
import { k, Sheet } from './Kit';
import { supabase, createConfirmationClient } from './supabase';
import type { Language } from './translations';
import type { usePush } from './push';

export function PushControl({ push, lang }: { push: ReturnType<typeof usePush>; lang: Language }) {
  const [testing, setTesting] = useState(false);
  const [report, setReport] = useState<'queued' | 'slow' | 'failed'>();
  const test = async () => {
    if (!supabase || testing) return;
    setTesting(true);
    const { data, error } = await supabase.rpc('priskoci_test_push');
    setReport(error ? 'failed' : data ? 'queued' : 'slow');
    setTesting(false);
  };
  return (
    <View style={{ marginVertical: 14 }}>
      <View style={[k.row, { justifyContent: 'space-between' }]}>
        <Text style={k.heading}>{c.push[lang]}</Text>
        <Switch
          accessibilityLabel={c.push[lang]}
          disabled={push.busy || push.state === 'setup'}
          value={push.state === 'on'}
          onValueChange={push.change}
        />
      </View>
      <Text style={k.body}>{(push.state === 'setup' ? c.setup : c.notes)[lang]}</Text>

      {push.state === 'on' && (
        <>
          <Pressable
            style={[k.touch, { alignSelf: 'flex-start' }]}
            accessibilityRole="button"
            onPress={() => void test()}
            disabled={testing || push.busy}
          >
            <Text style={[k.label, { textDecorationLine: 'underline' }]}>
              {testing
                ? '…'
                : local(
                    'Pošalji test obavještenje',
                    'Test bildirimi gönder',
                    'Send a test notification',
                    'Отправить тестовое уведомление',
                  )[lang]}
            </Text>
          </Pressable>
          {!!report && (
            <Text style={k.body}>
              {report === 'failed'
                ? c.problem[lang]
                : report === 'slow'
                  ? local(
                      'Sačekajte jedan minut.',
                      'Bir dakika bekleyin.',
                      'Please wait a minute.',
                      'Подождите минуту.',
                    )[lang]
                  : local(
                      'Test je u redu za slanje.',
                      'Bildirim gönderim sırasına alındı.',
                      'Test notification queued.',
                      'Уведомление поставлено в очередь.',
                    )[lang]}
            </Text>
          )}
        </>
      )}
      {push.state === 'denied' && (
        <Pressable style={k.touch} accessibilityRole="button" onPress={() => void Linking.openSettings()}>
          <Text style={k.label}>
            {c.denied[lang]} {c.settings[lang]}
          </Text>
        </Pressable>
      )}
      {push.state === 'problem' && (
        <Pressable style={k.touch} accessibilityRole="button" onPress={() => push.change(true)}>
          <Text style={k.label}>{c.problem[lang]}</Text>
        </Pressable>
      )}
    </View>
  );
}
export function EraseControl({
  user,
  email,
  admin,
  lang,
}: {
  user: string;
  email?: string;
  admin: boolean;
  lang: Language;
}) {
  const [show, setShow] = useState(false);
  const [pending, setPending] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [password, setPassword] = useState('');
  const [failed, setFailed] = useState(false);
  const [revision, refresh] = useState(0);
  useEffect(() => {
    if (!show || !supabase || admin) return;
    let live = true;
    setBusy(true);
    setFailed(false);
    supabase.rpc('priskoci_erasure_state').then(({ data, error }) => {
      if (!live) return;
      setBusy(false);
      setFailed(!!error || !['ready', 'pending', 'processing'].includes(data));
      setProcessing(data === 'processing');
      setPending(data === 'pending');
    });
    return () => {
      live = false;
    };
  }, [show, user, admin, revision]);
  const close = () => {
    if (!busy) {
      setShow(false);
      setPassword('');
    }
  };
  const submit = async () => {
    if (!supabase || busy || !email) return;
    setBusy(true);
    const client = createConfirmationClient();
    try {
      if (pending) {
        const result = await supabase.rpc('priskoci_account_erasure', { p_action: 'cancel' });
        if (result.error || result.data !== 'ready') throw new Error();
        setPending(false);
        setShow(false);
        return;
      }
      const proof = await client.auth.signInWithPassword({ email, password });
      if (proof.error || proof.data.user?.id !== user) {
        Alert.alert(c.invalid[lang]);
        return;
      }
      const result = await client.rpc('priskoci_account_erasure', { p_action: 'delete_both_roles' });
      if (result.error) throw new Error();
      if (result.data === 'pending') {
        setPending(true);
        return;
      }
      if (result.data !== 'deleted') throw new Error();
      setShow(false);
      await supabase.auth.signOut({ scope: 'local' });
      Alert.alert(c.deleted[lang]);
    } catch {
      Alert.alert(c.problem[lang]);
      refresh((n) => n + 1);
    } finally {
      setPassword('');
      setBusy(false);
      void client.auth.signOut({ scope: 'local' }).catch(() => {});
    }
  };
  const danger = '#9e3434';
  return (
    <>
      <Pressable accessibilityRole="button" onPress={() => setShow(true)} style={k.touch}>
        <Text style={[k.label, { color: danger }]}>{c.erase[lang]}</Text>
      </Pressable>
      {show && (
        <Sheet title={c.erase[lang]} label={c.cancel[lang]} close={close}>
          <ScrollView
            automaticallyAdjustKeyboardInsets
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 26, gap: 15 }}
          >
            <Text style={k.label}>{email}</Text>
            <Text style={k.body}>
              {(admin ? c.admin : failed ? c.problem : processing ? cases.processing : pending ? c.pending : c.impact)[lang]}
            </Text>
            {failed && !admin && (
              <Pressable style={k.touch} onPress={() => refresh((n) => n + 1)}>
                <Text style={k.label}>{c.erase[lang]}</Text>
              </Pressable>
            )}
            {!admin && !failed && !processing && (
              <>
                {!pending && (
                  <TextInput
                    style={[
                      k.field,
                      {
                        flex: 0,
                        borderWidth: 1,
                        borderColor: '#c9dbd0',
                        paddingHorizontal: 12,
                        borderRadius: 12,
                      },
                    ]}
                    secureTextEntry
                    accessibilityLabel={c.password[lang]}
                    placeholder={c.password[lang]}
                    autoComplete="current-password"
                    value={password}
                    editable={!busy}
                    onChangeText={setPassword}
                  />
                )}
                <Pressable
                  accessibilityRole="button"
                  disabled={busy || !email || (!pending && !password)}
                  onPress={() => {
                    if (pending) {
                      void submit();
                      return;
                    }
                    Alert.alert(c.confirm[lang], c.impact[lang], [
                      { text: c.cancel[lang], style: 'cancel' },
                      { text: c.confirm[lang], style: 'destructive', onPress: () => void submit() },
                    ]);
                  }}
                  style={[
                    k.action,
                    {
                      backgroundColor: pending ? '#245443' : danger,
                      opacity: busy || (!pending && !password) ? 0.4 : 1,
                    },
                  ]}
                >
                  <Text style={k.actionText}>
                    {busy ? '…' : pending ? c.withdraw[lang] : c.confirm[lang]}
                  </Text>
                </Pressable>
              </>
            )}
            <Pressable style={k.touch} accessibilityRole="button" disabled={busy} onPress={close}>
              <Text style={k.label}>{c.cancel[lang]}</Text>
            </Pressable>
          </ScrollView>
        </Sheet>
      )}
    </>
  );
}
