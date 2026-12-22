import { Emergency } from './Emergency';
import { BlockControl, BlockList } from './BlockControl';
import { blockText, useBlocks, fetchLimits } from '../../src/help/blocks';
import { ReportCase } from './ReportCase';
import { ProviderVerification } from './ProviderVerification';
import { ProviderFeedback } from './ProviderFeedback';
import { chatInset } from './keyboard';
import { LaunchIntro } from './LaunchIntro';
import { CodeButton, MailReturn } from './MailReturn';
import { sendRecovery } from './mail';
import { OfferPlans } from './OfferPlans';
import { useInbox, ChatRow, stamp, unreadText } from './Inbox';
import { PushControl, EraseControl } from './AccountControls';
import { logout, usePush, type Notice } from './push';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { copyUI as design } from '../../src/help/design';
import { RecoveryBoundary, recoveryText } from '../../src/help/RecoveryBoundary';
import { reportKey, tally } from '../../src/help/diagnostics';
import { menuText } from './translations';
import { Portfolio, SettingsGroup } from './Portfolio';
import { Icon, TopBar, Tabs, Scene, Welcome, k, type Tab, type Role } from './Kit';
import { HelpSheet } from './HelpSheet';
import { Requests } from './Requests';
import { ui, type Topic } from '../../src/help/topics';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  StatusBar,
  ActivityIndicator,
  AppState,
  Alert,
  BackHandler,
  FlatList,
  Image,
  Keyboard,
  type KeyboardEvent,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import type { Session } from '@supabase/supabase-js';
import { configured, supabase } from './supabase';
import { AccountForm, ProfileForm } from './Forms';
import { Overview, SentOffers } from './Home';
import { Reviews } from './Reviews';
import { notificationText, text } from './translations';

type Language = 'cnr' | 'en' | 'tr' | 'ru';
type Profile = { id: string; name: string; role: 'customer' | 'provider' | 'admin' };
type Thread = {
  offer_id: string;
  request_id: string;
  request_title: string;
  other_name: string;
  legacy_thread_id: string | null;
  request_status: string;
};
type Message = { id: string; sender_id: string; text: string; created_at: string };

const words = {
  tr: {
    earlier: 'Önceki mesajlar',
    login: 'Giriş yap',
    email: 'E-posta adresi',
    password: 'Şifre',
    requests: 'İlanlar',
    opportunities: 'İş fırsatları',
    messages: 'Mesajlar',
    profile: 'Profil',
    customer: 'Müşteri',
    provider: 'Usta',
    switchCustomer: 'Müşteri paneline geç',
    switchProvider: 'Usta paneline geç',
    signOut: 'Çıkış yap',
    empty: 'Henüz ilan yok.',
    noChats: 'Henüz sohbet yok.',
    setup: 'İlanları görmek için usta profilinizi sitede tamamlayın.',
    send: 'Gönder',
    placeholder: 'Mesaj yazın',
    closed: 'Bu iş kapatıldı. Yeni mesaj gönderilemez.',
    back: 'Geri',
    error: 'Bir sorun oluştu. Lütfen tekrar deneyin.',
    retry: 'Tekrar dene',
    config: 'Uygulama bağlantısı henüz yapılandırılmadı.',
    loading: 'Yükleniyor…',
    customerRequests: 'İlanlarım',
    subtitle: 'İhtiyacınız olan usta, bir adım uzağınızda.',
    role: 'Aktif panel',
  },
  en: {
    earlier: 'Earlier messages',
    login: 'Sign in',
    email: 'Email address',
    password: 'Password',
    requests: 'Requests',
    opportunities: 'Opportunities',
    messages: 'Messages',
    profile: 'Profile',
    customer: 'Customer',
    provider: 'Professional',
    switchCustomer: 'Switch to customer',
    switchProvider: 'Switch to professional',
    signOut: 'Sign out',
    empty: 'No requests yet.',
    noChats: 'No conversations yet.',
    setup: 'Complete your professional profile on the website to see requests.',
    send: 'Send',
    placeholder: 'Write a message',
    closed: 'This job is closed. You cannot send new messages.',
    back: 'Back',
    error: 'Something went wrong. Please try again.',
    retry: 'Try again',
    config: 'The app connection is not configured yet.',
    loading: 'Loading…',
    customerRequests: 'My requests',
    subtitle: 'The right professional is one step away.',
    role: 'Active panel',
  },
  cnr: {
    earlier: 'Ranije poruke',
    login: 'Prijavite se',
    email: 'E-mail adresa',
    password: 'Lozinka',
    requests: 'Oglasi',
    opportunities: 'Poslovi',
    messages: 'Poruke',
    profile: 'Profil',
    customer: 'Korisnik',
    provider: 'Majstor',
    switchCustomer: 'Pređi na korisnički profil',
    switchProvider: 'Pređi na profil majstora',
    signOut: 'Odjavi se',
    empty: 'Još nema oglasa.',
    noChats: 'Još nema razgovora.',
    setup: 'Popunite profil majstora na sajtu da biste vidjeli oglase.',
    send: 'Pošalji',
    placeholder: 'Napišite poruku',
    closed: 'Posao je zatvoren. Slanje poruka nije moguće.',
    back: 'Nazad',
    error: 'Došlo je do greške. Pokušajte ponovo.',
    retry: 'Pokušaj ponovo',
    config: 'Veza aplikacije još nije podešena.',
    loading: 'Učitavanje…',
    customerRequests: 'Moji oglasi',
    subtitle: 'Pravi majstor je na korak od vas.',
    role: 'Aktivni profil',
  },
  ru: {
    earlier: 'Предыдущие сообщения',
    login: 'Войти',
    email: 'Электронная почта',
    password: 'Пароль',
    requests: 'Заявки',
    opportunities: 'Заказы',
    messages: 'Сообщения',
    profile: 'Профиль',
    customer: 'Клиент',
    provider: 'Мастер',
    switchCustomer: 'Перейти в профиль клиента',
    switchProvider: 'Перейти в профиль мастера',
    signOut: 'Выйти',
    empty: 'Пока нет заявок.',
    noChats: 'Пока нет диалогов.',
    setup: 'Заполните профиль мастера на сайте, чтобы видеть заявки.',
    send: 'Отправить',
    placeholder: 'Напишите сообщение',
    closed: 'Работа закрыта. Отправка сообщений недоступна.',
    back: 'Назад',
    error: 'Произошла ошибка. Попробуйте ещё раз.',
    retry: 'Повторить',
    config: 'Подключение приложения ещё не настроено.',
    loading: 'Загрузка…',
    customerRequests: 'Мои заявки',
    subtitle: 'Нужный мастер рядом.',
    role: 'Активный профиль',
  },
} as const;

let lastRenderReport = 0;
async function sendRenderFailure() {
  if (!supabase || Date.now() - lastRenderReport < 60000) return;
  lastRenderReport = Date.now();
  if ((await supabase.auth.getSession()).data.session) {
    await supabase.rpc('priskoci_record_error', { platform_name: Platform.OS, failure_code: 'render' });
  }
}

export default function App() {
  const [language, setLanguage] = useState<Language>('cnr');
  const report = () => {
    void sendRenderFailure().catch(() => {});
    void AsyncStorage.getItem('priskoci-language').then(value => {
      if (value === 'tr' || value === 'en' || value === 'ru' || value === 'cnr') setLanguage(value);
    }).catch(() => {});
    void AsyncStorage.getItem(reportKey)
      .then(raw => AsyncStorage.setItem(reportKey, JSON.stringify(tally(raw, 'render'))))
      .catch(() => {});
  };
  return (
    <SafeAreaProvider>
      <RecoveryBoundary report={report} fallback={retry => (
        <SafeAreaView style={styles.center}>
          <Text style={styles.title}>PRISKOČI</Text>
          <Text accessibilityRole="alert" style={styles.muted}>{recoveryText.title[language]}</Text>
          <Button label={recoveryText.retry[language]} onPress={retry} />
        </SafeAreaView>
      )}>
        <Main />
        <LaunchIntro />
      </RecoveryBoundary>
    </SafeAreaProvider>
  );
}

function Main() {
  const [language, setLanguage] = useState<Language>('cnr');
  const t = words[language];
  const [emergency, setEmergency] = useState(false);
  const [topic, setTopic] = useState<Topic | null>(null);
  const [category, setCategory] = useState<string>();
  const [languageReady, setLanguageReady] = useState(false);
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem('priskoci-language')
      .then((value) => {
        if (active && (value === 'tr' || value === 'cnr' || value === 'ru' || value === 'en'))
          setLanguage(value);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLanguageReady(true);
      });
    return () => {
      active = false;
    };
  }, []);
  const changeLanguage = (next: Language) => {
    setLanguage(next);
    void AsyncStorage.setItem('priskoci-language', next).catch(() => {});
  };
  const [manualMail, setManualMail] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [role, setRole] = useState<Role>('customer');
  const [tab, setTab] = useState<Tab>('home');
  const [typing, setTyping] = useState(false);
  const compactChat = tab === 'messages' && typing;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const passwordInput = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [profileError, setProfileError] = useState(false);
  const [authMode, setAuthMode] = useState<'welcome' | 'signin' | 'signup' | 'forgot'>('welcome');
  useEffect(() => {
    if (authMode !== 'signin') setShowPassword(false);
  }, [authMode]);
  const [editingProfile, setEditingProfile] = useState(false);
  const [notification, setNotification] = useState<{ kind: 'message' | 'offer'; role: Role } | null>(null);
  const inbox = useInbox(session?.user.id);
  const refreshInbox = inbox.refresh;
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [business, setBusiness] = useState<{
    business_name: string;
    rating: number;
    verification: string;
    review_count: number;
    jobs_completed: number;
    bio: string;
  } | null>(null);
  const [targetOffer, target] = useState<string>();
  const [profileRevision, setProfileRevision] = useState(0);

  const go = (next: Tab) => {
    if (next !== 'messages') target(undefined);
    if (next !== tab) {
      setEditingProfile(false);
      setCategory(undefined);
    }
    setTab(next);
  };
  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!session && authMode !== 'welcome') {
        setAuthMode(authMode === 'signin' ? 'welcome' : 'signin');
        setPassword('');
        return true;
      }
      if (editingProfile) {
        setEditingProfile(false);
        return true;
      }
      const root = role === 'provider' ? 'requests' : 'home';
      if (session && tab !== root) {
        setTab(root);
        setCategory(undefined);
        return true;
      }
      return false;
    });
    return () => back.remove();
  }, [session, authMode, editingProfile, role, tab]);
  const activeProfile = useRef(0);
  const loadProfile = useCallback(async (userId: string) => {
    if (!supabase) return;
    const request = ++activeProfile.current;
    const { data, error } = await supabase
      .from('user_profiles')
      .select('id,name,role')
      .eq('id', userId)
      .single();
    if (request !== activeProfile.current) return;
    if (error || !data) {
      setProfileError(true);
      return;
    }
    setProfile(data as Profile);
    setRole(data.role === 'provider' ? 'provider' : 'customer');
    setTab(data.role === 'provider' ? 'requests' : 'home');
    setProfileError(false);
  }, []);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active) {
        setSession(data.session);
        setLoading(false);
      }
    });
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      if (active) {
        setSession(next);
        if (event === 'SIGNED_OUT') setAuthMode('signin');
        setLoading(false);
      }
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);
  useEffect(() => {
    activeProfile.current++;
    setProfile(null);
    setProfileError(false);
    setEditingProfile(false);
    setNotification(null);
    target(undefined);
    setCategory(undefined);
    setLogoUrl(null);
    setTopic(null);
    setPassword('');
    setShowPassword(false);
    if (!session) setEmail('');
    if (session?.user.id) void loadProfile(session.user.id);
  }, [session?.user.id, loadProfile]);
  useEffect(() => {
    if (!supabase || !session?.user.id) return;
    const client = supabase;
    const id = session.user.id;
    let live = true,
      eventId = 0;
    const channel = client
      .channel(`mobile-notifications-${id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, async (event) => {
        void refreshInbox();
        if (event.new.sender_id === id) return;
        const seq = ++eventId;
        // A person may have two panels. Resolve offer and legacy request threads
        // through the participant-scoped RPC instead of assuming the open panel.
        const { data, error } = await client.rpc('priskoci_conversations_by_role', { p_role: 'customer' });
        if (!live || error || seq !== eventId) return;
        const customer = (data as Thread[] | null)?.some(
          (thread) =>
            thread.offer_id === event.new.thread_id || thread.legacy_thread_id === event.new.thread_id,
        );
        setNotification({ kind: 'message', role: customer ? 'customer' : 'provider' });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'offers' }, async (event) => {
        if (!live || event.eventType === 'DELETE') return;
        const own = event.new.provider_id === id;
        if ((event.eventType === 'INSERT' && !own) || (event.eventType === 'UPDATE' && own)) {
          const seq = ++eventId;
          const limits = await fetchLimits(client).catch(() => null);
          if (!live || seq !== eventId || !limits || limits.some((item) => item.offer_id === event.new.id))
            return;
          setNotification({ kind: 'offer', role: own ? 'provider' : 'customer' });
        }
      })
      .subscribe();
    return () => {
      live = false;
      void client.removeChannel(channel);
    };
  }, [session?.user.id, refreshInbox]);
  useEffect(() => {
    let active = true;
    setBusiness(null);
    if (!supabase || !profile || role !== 'provider') {
      setLogoUrl(null);
      return;
    }
    const client = supabase;
    client
      .from('provider_profiles')
      .select('logo_path,business_name,bio,verification,rating,review_count,jobs_completed')
      .eq('user_id', profile.id)
      .maybeSingle()
      .then(({ data }) => {
        if (active) setBusiness(data);
        if (active)
          setLogoUrl(
            data?.logo_path
              ? client.storage.from('provider-logos').getPublicUrl(data.logo_path).data.publicUrl
              : null,
          );
      });
    return () => {
      active = false;
    };
  }, [profile?.id, role, profileRevision, tab]);

  const openNotice = (notice: Notice) => {
    setRole(notice.role);
    setCategory(undefined);
    setEditingProfile(false);
    setTopic(null);
    go(notice.kind === 'message' ? 'messages' : notice.role === 'provider' ? 'offers' : 'requests');
    setNotification(null);
  };
  const push = usePush(profile?.id === session?.user.id ? profile?.id : undefined, language, openNotice);
  const signOut = () => void logout().catch(() => Alert.alert(t.error));
  const login = async () => {
    if (!supabase || busy) return;
    if (!email.trim() || !password) {
      Alert.alert(text(language).required);
      return;
    }
    setBusy(true);
    setShowPassword(false);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) Alert.alert(t.error);
      else setPassword('');
    } catch {
      Alert.alert(t.error);
    } finally {
      setBusy(false);
    }
  };
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      {!compactChat && <TopBar emergency={()=>setEmergency(true)} lang={language} change={changeLanguage} help={() => setTopic('help')} />}
      <MailReturn
        lang={language}
        manual={manualMail}
        closeManual={() => setManualMail(false)}
        done={() => {
          setAuthMode('signin');
          setPassword('');
          setEditingProfile(false);
          setTopic(null);
        }}
      />
      {emergency && <Emergency lang={language} close={()=>setEmergency(false)} />}
      {topic && <HelpSheet lang={language} initial={topic} close={() => setTopic(null)} />}
      {!configured ? (
        <View style={styles.center}>
          <Text style={styles.body}>{t.config}</Text>
        </View>
      ) : loading || !languageReady ? (
        <View style={styles.center}>
          <ActivityIndicator color="#2e6150" />
        </View>
      ) : !session && authMode === 'welcome' ? (
        <Welcome lang={language} login={() => setAuthMode('signin')} signup={() => setAuthMode('signup')} />
      ) : !session && (authMode === 'signup' || authMode === 'forgot') ? (
        <View style={styles.content}>
          <AccountForm help={setTopic} lang={language} mode={authMode} onBack={() => setAuthMode('signin')} />
        </View>
      ) : !session ? (
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.fill}>
          <ScrollView contentContainerStyle={styles.auth} keyboardShouldPersistTaps="handled">
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setPassword('');
                setAuthMode('welcome');
              }}
              style={[k.touch, k.row, { alignSelf: 'flex-start', gap: 6 }]}
            >
              <Icon name="back" size={18} />
              <Text style={k.label}>{t.back}</Text>
            </Pressable>
            <View style={styles.authCard}>
              <Text accessibilityRole="header" style={styles.title}>{t.login}</Text>
              <Text style={styles.muted}>{design.welcome[language]}</Text>
              <Text style={styles.label}>{t.email}</Text>
              <TextInput
                style={styles.input}
                accessibilityLabel={t.email}
                autoCapitalize="none"
                keyboardType="email-address"
                autoComplete="email"
                placeholder="name@example.com"
                placeholderTextColor="#64796f"
                autoCorrect={false}
                returnKeyType="next"
                onSubmitEditing={() => passwordInput.current?.focus()}
                value={email}
                onChangeText={setEmail}
              />
              <View style={[k.row, { justifyContent: 'space-between', marginTop: 6 }]}>
                <Text style={k.label}>{t.password}</Text>
                <Pressable style={k.touch} accessibilityRole="button" disabled={busy}
                  accessibilityLabel={(showPassword ? design.hide : design.show)[language] + ' · ' + t.password}
                  onPress={() => setShowPassword(v => !v)}>
                  <Text style={styles.secondaryText}>{(showPassword ? design.hide : design.show)[language]}</Text>
                </Pressable>
              </View>
              <TextInput
                ref={passwordInput}
                style={styles.input}
                accessibilityLabel={t.password}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="go"
                onSubmitEditing={() => void login()}
                autoComplete="current-password"
                value={password}
                onChangeText={setPassword}
              />
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setPassword('');
                  setAuthMode('forgot');
                }}
                style={[k.touch, { alignSelf: 'flex-end' }]}
              >
                <Text style={styles.secondaryText}>{text(language).forgot}</Text>
              </Pressable>
              <Pressable accessibilityRole="button" disabled={busy} onPress={login}
                style={({ pressed }) => [styles.button, { marginTop: 2 }, pressed && k.pressed]}>
                {busy ? <ActivityIndicator color="white" /> : <Text style={styles.buttonText}>{t.login}</Text>}
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setPassword('');
                  setAuthMode('signup');
                }}
                style={styles.secondary}
              >
                <Text style={styles.secondaryText}>{text(language).createAccount}</Text>
              </Pressable>
            </View>
            <CodeButton lang={language} onPress={() => setManualMail(true)} />
          </ScrollView>
        </KeyboardAvoidingView>
      ) : !profile || profile.id !== session.user.id ? (
        <View style={styles.center}>
          {profileError ? (
            <>
              <Text style={styles.body}>{t.error}</Text>
              <Button label={t.retry} onPress={() => void loadProfile(session.user.id)} />
              <Button label={t.signOut} onPress={signOut} />
            </>
          ) : (
            <ActivityIndicator color="#2e6150" />
          )}
        </View>
      ) : (
        <>
          {notification &&
            (notification.kind === 'offer' ||
              (notification.role !== role && inbox.total(notification.role) > 0)) && (
              <Pressable
                accessibilityRole="button"
                style={styles.notice}
                onPress={() => openNotice(notification)}
              >
                <Text style={styles.noticeText}>{notificationText[language][notification.kind]}</Text>
              </Pressable>
            )}
          <Scene page={role + tab}>
            <View style={[styles.content, compactChat && { paddingTop: 2 }]}>
              {tab === 'home' && (
                <Overview
                  userId={profile.id}
                  name={profile.name}
                  role={role}
                  lang={language}
                  navigate={go}
                  create={(value) => {
                    setCategory(value);
                    setTab('requests');
                  }}
                />
              )}
              {tab === 'requests' && (
                <Requests
                  message={(id) => {
                    target(id);
                    go('messages');
                  }}
                  key={`${role}-${profile.id}`}
                  role={role}
                  userId={profile.id}
                  lang={language}
                  title={role === 'provider' ? t.opportunities : t.customerRequests}
                  retry={t.retry}
                  empty={t.empty}
                  startCategory={category}
                  onCreated={() => setCategory(undefined)}
                  onOffers={() => go('offers')}
                  onProfile={() => {
                    setEditingProfile(true);
                    setTab('profile');
                  }}
                />
              )}
              {tab === 'wallet' && role === 'provider' && (
                <ScrollView>
                  <Text style={styles.title}>{design.wallet[language]}</Text>
                  <OfferPlans lang={language} />
                </ScrollView>
              )}
              {tab === 'offers' && role === 'provider' && <SentOffers userId={profile.id} lang={language} />}
              {tab === 'reviews' && role === 'customer' && <Reviews userId={profile.id} lang={language} />}
              {tab === 'messages' && (
                <Conversations
                  initialOffer={targetOffer}
                  setTyping={setTyping}
                  inbox={inbox}
                  lang={language}
                  key={`${role}-${profile.id}`}
                  role={role}
                  userId={profile.id}
                  t={t}
                />
              )}
              {tab === 'profile' &&
                (editingProfile ? (
                  <ProfileForm
                    lang={language}
                    userId={profile.id}
                    role={role}
                    onBack={() => setEditingProfile(false)}
                    onDone={() => {
                      setEditingProfile(false);
                      setProfileRevision((n) => n + 1);
                    }}
                  />
                ) : (
                  <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
                    <Text style={styles.title}>{t.profile}</Text>
                    <View
                      style={[
                        {
                          backgroundColor: '#194637',
                          borderRadius: 24,
                          padding: 18,
                          marginBottom: 10,
                          gap: 15,
                        },
                      ]}
                    >
                      <View style={k.row}>
                        {logoUrl ? (
                          <Image
                            source={{ uri: logoUrl }}
                            style={{ width: 64, height: 64, borderRadius: 32 }}
                          />
                        ) : (
                          <View
                            style={{
                              width: 60,
                              height: 60,
                              borderRadius: 30,
                              backgroundColor: '#f6eadb',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            <Text style={{ fontWeight: '800', fontSize: 23, color: '#854527' }}>
                              {(business?.business_name || profile.name).trim().slice(0, 1).toUpperCase()}
                            </Text>
                          </View>
                        )}
                        <View style={{ flex: 1, gap: 6 }}>
                          <Text style={{ color: 'white', fontWeight: '800', fontSize: 20 }}>
                            {business?.business_name || profile.name}
                          </Text>
                          <Text style={{ fontSize: 14, color: '#c0dfd0' }}>
                            {role === 'provider'
                              ? business?.verification === 'verified'
                                ? '✓ ' + design.badge[language]
                                : t.provider
                              : t.customer}
                          </Text>
                        </View>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={text(language).profile}
                          onPress={() => setEditingProfile(true)}
                          style={k.touch}
                        >
                          <Icon name="right" color="white" />
                        </Pressable>
                      </View>
                      {role === 'provider' && business && (
                        <View
                          style={[k.row, { borderTopWidth: 1, borderTopColor: '#487060', paddingTop: 15 }]}
                        >
                          {[
                            [design.score[language], '★ ' + Number(business.rating ?? 0).toFixed(1)],
                            [design.reviews[language], business.review_count],
                            [design.done[language], business.jobs_completed],
                          ].map(([label, value]) => (
                            <View key={label} style={{ flex: 1, alignItems: 'center', gap: 3 }}>
                              <Text style={{ fontSize: 20, fontWeight: '800', color: 'white' }}>
                                {value ?? 0}
                              </Text>
                              <Text style={{ color: '#e1f2e9', fontSize: 13 }}>{label}</Text>
                            </View>
                          ))}
                        </View>
                      )}
                    </View>
                    {role === 'provider' && (
                      <>
                        {business && <Portfolio key={profile.id} user={profile.id} lang={language} />}
                        {!!business?.bio && (
                          <View style={styles.card}>
                            <Text style={k.heading}>{design.about[language]}</Text>
                            <Text style={k.body}>{business.bio}</Text>
                          </View>
                        )}
                        <ProviderFeedback key={'feedback-' + profile.id} user={profile.id} lang={language} />
                      </>
                    )}
                    <Text style={[k.heading, { marginTop: 18, marginBottom: 10 }]}>
                      {design.settings[language]}
                    </Text>
                    <SettingsGroup title={design.account[language]} icon="profile">
                      <Button label={text(language).profile} onPress={() => setEditingProfile(true)} />
                      {role === 'provider' && (
                        <>
                          <ProviderVerification
                            key={'verification-' + profile.id}
                            user={profile.id}
                            lang={language}
                            privacy={() => setTopic('privacy')}
                          />
                          <Pressable style={styles.secondary} onPress={() => go('home')}>
                            <Text style={k.label}>{menuText[language].home}</Text>
                          </Pressable>
                        </>
                      )}
                    </SettingsGroup>
                    <SettingsGroup title={design.security[language]} icon="check">
                      <Pressable
                        style={styles.secondary}
                        onPress={() => {
                          const address = session.user.email;
                          if (!address || !supabase) return;
                          void sendRecovery(address, language).then(({ error }) =>
                            Alert.alert(error ? text(language).error : text(language).sent),
                          );
                        }}
                      >
                        <Text style={styles.secondaryText}>{text(language).changePassword}</Text>
                      </Pressable>
                      <CodeButton lang={language} onPress={() => setManualMail(true)} />
                    </SettingsGroup>
                    <View style={[styles.card, { paddingVertical: 0 }]}>
                      <PushControl lang={language} push={push} />
                    </View>
                    <SettingsGroup title={blockText.list[language]} icon="profile">
                      <BlockList lang={language} />
                    </SettingsGroup>
                    <SettingsGroup title={design.privacy[language]} icon="book">
                      <EraseControl
                        key={profile.id}
                        lang={language}
                        user={profile.id}
                        email={session.user.email}
                        admin={profile.role === 'admin'}
                      />
                    </SettingsGroup>
                    <Button
                      label={role === 'customer' ? t.switchProvider : t.switchCustomer}
                      onPress={() => {
                        setRole(role === 'customer' ? 'provider' : 'customer');
                        setTab(role === 'customer' ? 'requests' : 'home');
                      }}
                    />
                    <Pressable
                      style={({ pressed }) => [styles.secondary, styles.signOut, pressed && k.pressed]}
                      accessibilityRole="button"
                      onPress={signOut}
                    >
                      <Text style={[styles.secondaryText, styles.signOutText]}>{t.signOut}</Text>
                    </Pressable>
                    <Pressable
                      style={({ pressed }) => [styles.secondary, pressed && k.pressed]}
                      accessibilityRole="button"
                      onPress={() => setTopic('help')}
                    >
                      <Text style={styles.secondaryText}>{ui.center[language]}</Text>
                    </Pressable>
                  </ScrollView>
                ))}
            </View>
          </Scene>
          {!compactChat && <Tabs unread={inbox.total(role)} lang={language} role={role} tab={tab} go={go} />}
        </>
      )}
    </SafeAreaView>
  );
}

type Translation = (typeof words)[Language];
function Conversations({
  initialOffer,
  setTyping,
  role,
  userId,
  t,
  inbox,
  lang,
}: {
  initialOffer?: string;
  setTyping: (visible: boolean) => void;
  inbox: ReturnType<typeof useInbox>;
  lang: Language;
  role: Role;
  userId: string;
  t: Translation;
}) {
  const requested = useRef<string | undefined>(initialOffer);
  const [threads, setThreads] = useState<Thread[]>([]);
  const [selected, setSelected] = useState<Thread | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [pageSize, setPageSize] = useState(100);
  const [hasEarlier, setHasEarlier] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const draft = selected ? drafts[selected.offer_id] ?? '' : '';
  const setDraft = (value: string) => {
    if (selected) setDrafts(prev => ({ ...prev, [selected.offer_id]: value }));
  };
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [logos, setLogos] = useState<Record<string, string>>({});
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const nearBottom = useRef(true);
  const version = useRef(0);
  const chatId = useRef<string | null>(null);
  const activeThread = selected?.offer_id;
  const blocks = useBlocks(supabase);
  const limit = activeThread ? blocks.forOffer(activeThread) : undefined;
  const frame = useRef<React.ComponentRef<typeof View>>(null);
  const [keyboardTop, setKeyboardTop] = useState<number | null>(null);
  const [inset, setInset] = useState(0);
  const measurement = useRef(0);
  const fitKeyboard = useCallback(() => {
    const version = ++measurement.current;
    if (keyboardTop === null) {
      setInset(0);
      return;
    }
    frame.current?.measureInWindow((_x, y, _width, height) => {
      if (version === measurement.current) setInset(chatInset(y, height, keyboardTop));
    });
  }, [keyboardTop]);
  useEffect(() => {
    if (!activeThread) return;
    const show = (event: KeyboardEvent) => {
      setKeyboardTop(event.endCoordinates.screenY);
      setTyping(true);
    };
    const hide = () => {
      setKeyboardTop(null);
      setTyping(false);
    };
    const listeners = [
      Keyboard.addListener('keyboardDidShow', show),
      Keyboard.addListener('keyboardDidHide', hide),
    ];
    if (Platform.OS === 'ios') {
      listeners.push(
        Keyboard.addListener('keyboardWillShow', show),
        Keyboard.addListener('keyboardWillHide', hide),
      );
    }
    return () => {
      listeners.forEach((sub) => sub.remove());
      hide();
    };
  }, [activeThread, setTyping]);
  useEffect(() => {
    const id = requestAnimationFrame(fitKeyboard);
    return () => cancelAnimationFrame(id);
  }, [fitKeyboard]);
  useEffect(() => {
    if (!activeThread || !nearBottom.current) return;
    const id = requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: false }));
    return () => cancelAnimationFrame(id);
  }, [activeThread, keyboardTop, inset]);
  const last = messages[messages.length - 1]?.id;
  const unread = activeThread ? inbox.rows[activeThread]?.unread : 0;
  const mark = inbox.read;
  const visible = useCallback(() => {
    if (activeThread && chatId.current === activeThread && last && nearBottom.current && unread)
      void mark(activeThread, last);
  }, [activeThread, last, mark, unread]);
  useEffect(() => {
    const frame = requestAnimationFrame(visible);
    const listener = AppState.addEventListener('change', (v) => {
      if (v === 'active') visible();
    });
    return () => {
      cancelAnimationFrame(frame);
      listener.remove();
    };
  }, [visible]);
  const sorted = [...threads].sort((a, b) =>
    (inbox.rows[b.offer_id]?.sent_at ?? '').localeCompare(inbox.rows[a.offer_id]?.sent_at ?? ''),
  );
  const count = inbox.total(role);
  const openThread = useCallback((thread: Thread | null) => {
    version.current++;
    chatId.current = thread?.offer_id ?? null;
    nearBottom.current = true;
    setPageSize(100);
    setHasEarlier(false);
    setFailed(false);
    setMessages([]);
    setBusy(false);
    setSelected(thread);
  }, []);
  useEffect(() => {
    if (!activeThread) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      openThread(null);
      return true;
    });
    return () => sub.remove();
  }, [activeThread, openThread]);
  const load = useCallback(async () => {
    if (!supabase) return;
    const generation = ++version.current;
    const { data, error } = await supabase.rpc('priskoci_conversations_by_role', { p_role: role });
    if (generation !== version.current) return;
    if (error) {
      setFailed(true);
      return;
    }
    const current = (data ?? []) as Thread[];
    setThreads(current);
    if (requested.current) {
      const choice = current.find((x) => x.offer_id === requested.current);
      requested.current = undefined;
      if (choice) {
        openThread(choice);
        return;
      }
    }
    setFailed(false);
    if (role === 'customer' && !activeThread) {
      const client = supabase;
      const displays = await Promise.all(
        [...new Set(current.map((thread) => thread.request_id))].map((requestId) =>
          client.rpc('usta_offer_display', { p_request_id: requestId }),
        ),
      );
      if (generation !== version.current) return;
      setLogos(
        Object.fromEntries(
          displays.flatMap((result) =>
            result.error
              ? []
              : (result.data ?? []).flatMap((entry: { offer_id: string; logo_path: string | null }) =>
                  entry.logo_path
                    ? [
                        [
                          entry.offer_id,
                          client.storage.from('provider-logos').getPublicUrl(entry.logo_path).data.publicUrl,
                        ],
                      ]
                    : [],
                ),
          ),
        ),
      );
    }
    if (activeThread) {
      const updated = current.find((x) => x.offer_id === activeThread);
      if (!updated) {
        openThread(null);
        return;
      }
      setSelected(updated);
      const ids = [updated.offer_id, ...(updated.legacy_thread_id ? [updated.legacy_thread_id] : [])];
      const history: Message[] = [];
      for (let offset = 0; offset < pageSize; offset += 100) {
        const result = await supabase
          .from('messages')
          .select('id,sender_id,text,created_at')
          .in('thread_id', ids)
          .order('created_at', { ascending: false })
          .order('id', { ascending: false })
          .range(offset, offset + 100);
        if (generation !== version.current) return;
        if (result.error) {
          setFailed(true);
          return;
        }
        history.push(...(result.data.slice(0, 100) as Message[]));
        setHasEarlier(result.data.length > 100);
        if (result.data.length <= 100) break;
      }
      setMessages(history.reverse());
    }
  }, [role, activeThread, openThread, pageSize]);
  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      await load();
      if (!stopped) timer = setTimeout(poll, 12000);
    };
    void poll();
    const client = supabase;
    const channel = client
      ?.channel('chat:' + userId + ':' + role + ':' + (activeThread ?? 'list'))
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, () => void load())
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'service_requests' },
        () => void load(),
      )
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'offers' }, () => void load())
      .subscribe();
    return () => {
      stopped = true;
      version.current++;
      clearTimeout(timer);
      if (client && channel) void client.removeChannel(channel);
    };
  }, [load, role, userId, activeThread]);
  const send = async () => {
    if (
      !supabase ||
      !selected ||
      !blocks.ready ||
      !!limit ||
      blocks.busy ||
      !['open', 'in_progress'].includes(selected.request_status) ||
      !draft.trim() ||
      busy
    )
      return;
    setBusy(true);
    const { error } = await supabase
      .from('messages')
      .insert({ thread_id: selected.offer_id, sender_id: userId, text: draft.trim() });
    if (!error) {
      setDrafts(prev => prev[selected.offer_id] === draft ? { ...prev, [selected.offer_id]: '' } : prev);
      void inbox.refresh();
    }
    if (chatId.current !== selected.offer_id) return;
    setBusy(false);
    if (error) {
      Alert.alert(t.error);
      void blocks.refresh();
      await load();
      return;
    }
    nearBottom.current = true;
    await load();
  };
  return (
    <View
      style={[styles.fill, { paddingBottom: inset }]}
      ref={frame}
      onLayout={fitKeyboard}
      collapsable={false}
    >
      {selected ? (
        <>
          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
            <Pressable
              accessibilityLabel={t.back}
              style={k.touch}
              accessibilityRole="button"
              onPress={() => {
                Keyboard.dismiss();
                openThread(null);
              }}
            >
              <Text style={{ fontSize: 30, color: '#245443' }}>‹</Text>
            </Pressable>
            {logos[selected.offer_id] ? (
              <Image
                source={{ uri: logos[selected.offer_id] }}
                style={{ height: 42, width: 42, borderRadius: 21 }}
              />
            ) : (
              <View
                style={{
                  width: 40,
                  height: 40,
                  backgroundColor: '#dcebe3',
                  borderRadius: 20,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={k.label}>{selected.other_name?.[0]}</Text>
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text style={k.heading} numberOfLines={1}>
                {selected.other_name}
              </Text>
              <Text numberOfLines={1} style={styles.muted}>
                {selected.request_title}
              </Text>
            </View>
          </View>
          <View style={[k.row, { justifyContent: 'flex-end', flexWrap: 'wrap' }]}>
            <BlockControl
              blocks={blocks}
              name={selected.other_name}
              lang={lang}
              offer={selected.offer_id}
              after={() => {
                setDraft('');
                void inbox.refresh();
              }}
            />
            <ReportCase key={selected.offer_id} offer={selected.offer_id} user={userId} lang={lang} />
          </View>
          {failed && <Text style={styles.error}>{t.error}</Text>}
          <ScrollView
            ref={scrollRef}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            maintainVisibleContentPosition={{ minIndexForVisible: 0 }}
            style={styles.chat}
            contentContainerStyle={styles.chatContent}
            onScroll={(event) => {
              const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
              const wasNear = nearBottom.current;
              nearBottom.current = contentSize.height - contentOffset.y - layoutMeasurement.height < 100;
              if (!wasNear && nearBottom.current) visible();
            }}
            scrollEventThrottle={100}
            onLayout={() => {
              if (nearBottom.current) scrollRef.current?.scrollToEnd({ animated: false });
            }}
            onContentSizeChange={() => {
              if (nearBottom.current) scrollRef.current?.scrollToEnd({ animated: true });
            }}
          >
            {hasEarlier && (
              <Pressable
                accessibilityRole="button"
                style={k.touch}
                onPress={() => {
                  nearBottom.current = false;
                  setPageSize((size) => size + 100);
                }}
              >
                <Text style={k.label}>{t.earlier}</Text>
              </Pressable>
            )}
            {messages.map((message) => (
              <View
                key={message.id}
                style={[styles.bubble, message.sender_id === userId ? styles.mine : styles.theirs]}
              >
                <Text style={message.sender_id === userId ? styles.mineText : styles.body}>
                  {message.text}
                </Text>
                <Text
                  style={{
                    alignSelf: 'flex-end',
                    marginTop: 4,
                    fontSize: 11,
                    color: message.sender_id === userId ? '#d2e9dd' : '#527362',
                  }}
                >
                  {stamp(message.created_at, lang)}
                </Text>
              </View>
            ))}
          </ScrollView>
          {limit || !blocks.ready ? (
            <Text style={[styles.muted, { textAlign: 'center', paddingVertical: 12 }]}>
              {blocks.error
                ? blockText.error[lang]
                : limit
                  ? limit.block_id
                    ? blockText.blocked[lang]
                    : blockText.unavailable[lang]
                  : '…'}
            </Text>
          ) : ['open', 'in_progress'].includes(selected.request_status) ? (
            <View style={styles.composer}>
              <TextInput
                style={[styles.input, styles.messageInput]}
                onFocus={() => {
                  nearBottom.current = true;
                  scrollRef.current?.scrollToEnd({ animated: false });
                }}
                value={draft}
                onChangeText={setDraft}
                placeholder={t.placeholder}
                maxLength={4000}
                accessibilityLabel={t.placeholder}
              />
              <Pressable
                accessibilityRole="button"
                disabled={busy || !draft.trim()}
                style={[styles.send, (busy || !draft.trim()) && { opacity: 0.6 }]}
                onPress={() => void send()}
              >
                <Text style={styles.buttonText}>{t.send}</Text>
              </Pressable>
            </View>
          ) : (
            <Text style={styles.muted}>{t.closed}</Text>
          )}
        </>
      ) : (
        <>
          <View style={[k.row, { justifyContent: 'space-between', marginBottom: 16 }]}>
            <Text style={styles.title}>{t.messages}</Text>
            {count > 0 && (
              <View style={[k.chip, { minHeight: 32 }]}>
                <Text style={k.label}>
                  {unreadText[lang]} · {count}
                </Text>
              </View>
            )}
          </View>
          {failed ? (
            <>
              <Text style={styles.error}>{t.error}</Text>
              <Button label={t.retry} onPress={() => void load()} />
            </>
          ) : (
            <FlatList
              data={sorted}
              keyExtractor={(item) => item.offer_id}
              ListEmptyComponent={<Text style={styles.muted}>{t.noChats}</Text>}
              renderItem={({ item }) => (
                <ChatRow
                  lang={lang}
                  name={item.other_name}
                  title={
                    blocks.forOffer(item.offer_id)
                      ? blocks.forOffer(item.offer_id)?.block_id
                        ? blockText.blocked[lang]
                        : blockText.unavailable[lang]
                      : item.request_title
                  }
                  info={blocks.forOffer(item.offer_id) ? undefined : inbox.rows[item.offer_id]}
                  logo={logos[item.offer_id]}
                  open={() => openThread(item)}
                />
              )}
            />
          )}
        </>
      )}
    </View>
  );
}

function Button({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && k.pressed, disabled && { opacity: 0.5 }]}
    >
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f8faf8' },
  fill: { flex: 1 },
  notice: { backgroundColor: '#d9ebe1', padding: 12 },
  noticeText: { color: '#173d31', fontWeight: '700', textAlign: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  auth: { padding: 16, flexGrow: 1, justifyContent: 'center', width: '100%', maxWidth: 520, alignSelf: 'center' },
  authCard: {
    backgroundColor: 'white', padding: 22, borderRadius: 24, borderWidth: 1, borderColor: '#dce8e0',
    shadowColor: '#173d31', shadowOpacity: 0.06, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2,
  },
  content: { flex: 1, paddingHorizontal: 17, paddingTop: 19, paddingBottom: 4 },
  kicker: { color: '#568c74', fontSize: 12, fontWeight: '700', letterSpacing: 2, marginBottom: 8 },
  title: { color: '#173d31', letterSpacing: -0.9, fontSize: 28, fontWeight: '800', marginBottom: 12 },
  muted: { color: '#466658', fontSize: 14, lineHeight: 21 },
  body: { color: '#234b3e', fontSize: 15, lineHeight: 22 },
  label: { color: '#234b3e', fontWeight: '600', marginTop: 18, marginBottom: 7 },
  input: {
    backgroundColor: '#fff',
    borderColor: '#cfe2d7',
    borderWidth: 1,
    borderRadius: 12,
    minHeight: 50,
    paddingHorizontal: 14,
    color: '#173d31',
  },
  button: {
    marginTop: 20,
    minHeight: 50,
    borderRadius: 14,
    backgroundColor: '#245443',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  secondary: {
    marginTop: 12,
    minHeight: 50,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#cfe2d7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: { color: '#2e6150', fontWeight: '700' },
  signOut: { backgroundColor: '#fff5f5', borderColor: '#f3bfbe' },
  signOutText: { color: '#b4232a' },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e0ede6',
    padding: 17,
    marginVertical: 7,
  },
  cardTitle: { color: '#173d31', fontSize: 17, fontWeight: '700', marginBottom: 5 },
  price: { color: '#2e6150', fontWeight: '700', marginTop: 10 },
  back: { color: '#2e6150', fontWeight: '700', fontSize: 16, marginBottom: 12 },
  error: { color: '#a33131', marginVertical: 8 },
  chat: { flex: 1, marginTop: 14 },
  chatContent: { gap: 8, paddingVertical: 8 },
  bubble: { borderRadius: 19, paddingHorizontal: 15, paddingVertical: 10, maxWidth: '85%' },
  mine: { backgroundColor: '#245443', borderBottomRightRadius: 5, alignSelf: 'flex-end' },
  theirs: { backgroundColor: '#e7efe9', borderBottomLeftRadius: 5, alignSelf: 'flex-start' },
  mineText: { color: '#fff', fontSize: 15 },
  composer: { flexDirection: 'row', gap: 8, marginTop: 8 },
  messageInput: { flex: 1, borderRadius: 24 },
  send: { backgroundColor: '#2e6150', paddingHorizontal: 18, borderRadius: 24, justifyContent: 'center' },
});
