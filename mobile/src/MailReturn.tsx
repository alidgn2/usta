import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
} from 'react-native';
import { local, type Locale } from '../../src/help/topics';
import { appCallback, mailCode, parseMailLink, siteCallback } from '../../src/help/mailLinks';
import { completeMail } from './mail';
import { recoveryClient } from './supabase';
import { k, Sheet } from './Kit';
import { text } from './translations';

const enter = local('Unesi kôd', 'Kod gir', 'Enter code', 'Ввести код');
const hint = local(
  'Zalijepite kôd sa stranice koju ste otvorili iz e-pošte.',
  'E-postadaki bağlantıyı açıp sayfadan kopyaladığın kodu yapıştır.',
  'Paste the code from the page opened by your email link.',
  'Вставьте код со страницы, открытой по ссылке в письме.',
);
const next = local('Nastavi', 'Devam et', 'Continue', 'Продолжить');
const invalid = local(
  'Otvorite najnoviji link na uređaju na kojem ste ga zatražili ili zatražite novi.',
  'İşlemi başlattığın telefonda en son bağlantıyı aç veya yeni bağlantı iste.',
  'Open the latest link on the device where you requested it, or request another one.',
  'Откройте последнюю ссылку на исходном устройстве или запросите новую.',
);
const changed = local(
  'E-pošta je potvrđena.',
  'E-posta adresin doğrulandı.',
  'Email confirmed.',
  'Электронная почта подтверждена.',
);
const another = local(
  'Provjerite obje adrese da biste potvrdili promjenu.',
  'Değişikliği tamamlamak için iki e-posta adresini de kontrol et.',
  'Check both inboxes to confirm the change.',
  'Проверьте оба почтовых ящика для подтверждения.',
);
const password = local('Nova lozinka', 'Yeni şifre', 'New password', 'Новый пароль');
const repeat = local(
  'Ponovite novu lozinku',
  'Yeni şifreyi tekrarla',
  'Confirm new password',
  'Повторите новый пароль',
);
const mismatch = local(
  'Unesite istu lozinku od najmanje 8 znakova u oba polja.',
  'İki alana da aynı şifreyi gir. En az 8 karakter kullan.',
  'Enter matching passwords with at least 8 characters.',
  'Введите одинаковые пароли длиной не менее 8 символов.',
);
const savePassword = local(
  'Sačuvaj novu lozinku',
  'Yeni şifreyi kaydet',
  'Save new password',
  'Сохранить новый пароль',
);
const saved = local(
  'Lozinka je promijenjena.',
  'Şifren güncellendi.',
  'Password updated.',
  'Пароль обновлён.',
);
const fail = local(
  'Provjerite novu lozinku ili zatražite novi link.',
  'Farklı bir şifre dene veya yeni bağlantı iste.',
  'Try a different password or request a new link.',
  'Попробуйте другой пароль или запросите новую ссылку.',
);
export function CodeButton({ lang, onPress }: { lang: Locale; onPress: () => void }) {
  return (
    <Pressable style={k.touch} accessibilityRole="button" onPress={onPress}>
      <Text style={k.label}>{enter[lang]}</Text>
    </Pressable>
  );
}
export function MailReturn({
  lang,
  manual,
  closeManual,
  done,
}: {
  lang: Locale;
  manual: boolean;
  closeManual: () => void;
  done: () => void;
}) {
  const [mode, setMode] = useState<'waiting' | 'reset' | 'idle'>('idle');
  const [code, setCode] = useState('');
  const [first, setFirst] = useState('');
  const [last, setLast] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const lock = useRef(false);
  const recent = useRef('');
  const context = useRef({ lang, closeManual, done });
  context.current = { lang, closeManual, done };
  const accept = useCallback(async (value: string | null) => {
    if (lock.current || (value && recent.current === value)) return;
    const { lang, closeManual, done } = context.current;
    if (!value) {
      Alert.alert(invalid[lang]);
      return;
    }
    lock.current = true;
    setMode('waiting');
    setCode('');
    setError('');
    closeManual();
    try {
      const flow = await completeMail(value);
      recent.current = value;
      if (flow === 'recovery') {
        setFirst('');
        setLast('');
        setMode('reset');
      } else {
        setMode('idle');
        done();
        Alert.alert(changed[lang]);
      }
    } catch {
      setMode('idle');
      Alert.alert(invalid[lang]);
    } finally {
      lock.current = false;
    }
  }, []);
  useEffect(() => {
    let active = true;
    const open = (url: string | null | undefined) => {
      if (!active || !url || ![appCallback, siteCallback].includes(url.split(/[?#]/, 1)[0])) return;
      const parsed = parseMailLink(url);
      if (!parsed && url.includes('flow=email_change') && !url.includes('error=')) {
        Alert.alert(another[context.current.lang]);
        return;
      }
      void accept(parsed);
    };
    const sub = Linking.addEventListener('url', (event) => open(event.url));
    void Linking.getInitialURL()
      .then(open)
      .catch(() => {});
    return () => {
      active = false;
      sub.remove();
    };
  }, [accept]);
  const close = () => {
    if (busy || mode === 'waiting') return;
    if (mode === 'reset') void recoveryClient.auth.signOut({ scope: 'local' }).catch(() => {});
    setFirst('');
    setLast('');
    setCode('');
    setError('');
    setMode('idle');
    closeManual();
  };
  const submit = async () => {
    if (busy || lock.current) return;
    if (mode !== 'reset') return accept(mailCode(code.trim()));
    if (first.length < 8 || first !== last) {
      setError(mismatch[lang]);
      return;
    }
    setBusy(true);
    lock.current = true;
    try {
      const { error } = await recoveryClient.auth.updateUser({ password: first });
      if (error) throw error;
      await recoveryClient.auth.signOut({ scope: 'local' }).catch(() => {});
      setFirst('');
      setLast('');
      setError('');
      setMode('idle');
      done();
      Alert.alert(saved[lang]);
    } catch {
      setError(fail[lang]);
    } finally {
      setBusy(false);
      lock.current = false;
    }
  };
  if (!manual && mode === 'idle') return null;
  const inputStyle = {
    borderWidth: 1,
    borderColor: '#a7c8b6',
    borderRadius: 14,
    padding: 14,
    minHeight: 52,
    fontSize: 16,
    color: '#163c31',
  };
  return (
    <Sheet title={(mode === 'reset' ? password : enter)[lang]} close={close} label={text(lang).back}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, gap: 12 }}>
          {mode === 'waiting' ? (
            <ActivityIndicator color="#245443" />
          ) : (
            <>
              {mode === 'reset' ? (
                <>
                  <Text style={k.label}>{password[lang]}</Text>
                  <TextInput
                    accessibilityLabel={password[lang]}
                    autoCapitalize="none"
                    secureTextEntry
                    autoComplete="new-password"
                    value={first}
                    onChangeText={setFirst}
                    style={inputStyle}
                  />
                  <Text style={k.label}>{repeat[lang]}</Text>
                  <TextInput
                    accessibilityLabel={repeat[lang]}
                    autoCapitalize="none"
                    secureTextEntry
                    autoComplete="new-password"
                    value={last}
                    onChangeText={setLast}
                    style={inputStyle}
                  />
                </>
              ) : (
                <>
                  <Text style={k.body}>{hint[lang]}</Text>
                  <TextInput
                    accessibilityLabel={enter[lang]}
                    autoCapitalize="none"
                    autoCorrect={false}
                    maxLength={160}
                    value={code}
                    onChangeText={setCode}
                    style={inputStyle}
                  />
                </>
              )}
              {!!error && (
                <Text accessibilityRole="alert" style={{ color: '#923f27' }}>
                  {error}
                </Text>
              )}
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                style={k.action}
                onPress={() => void submit()}
              >
                {busy ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text style={k.actionText}>{mode === 'reset' ? savePassword[lang] : next[lang]}</Text>
                )}
              </Pressable>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Sheet>
  );
}
