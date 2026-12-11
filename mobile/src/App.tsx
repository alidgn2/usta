import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Image, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import type { Session } from '@supabase/supabase-js';
import { configured, supabase } from './supabase';
import { AccountForm, OfferForm, ProfileForm, RequestDetail, RequestForm } from './Forms';
import { Overview, SentOffers } from './Home';
import { Reviews } from './Reviews';
import { cityLabel, menuText, notificationText, reviewText, statusLabel, text } from './translations';

type Role = 'customer' | 'provider';
type Tab = 'home' | 'requests' | 'offers' | 'messages' | 'reviews' | 'profile';
type Language = 'cnr' | 'en' | 'tr' | 'ru';
type Profile = { id: string; name: string; role: 'customer' | 'provider' | 'admin' };
type Request = { id: string; title: string; description: string; city: string; status: string; budget: number | null; contact_phone: string | null; photo_urls: string[] | null };
type Thread = { offer_id: string; request_id: string; request_title: string; other_name: string; legacy_thread_id: string | null; request_status: string };
type Message = { id: string; sender_id: string; text: string; created_at: string };

const words = {
  tr: { login: 'Giriş yap', email: 'E-posta adresi', password: 'Şifre', requests: 'İlanlar', opportunities: 'İş fırsatları', messages: 'Mesajlar', profile: 'Profil', customer: 'Müşteri', provider: 'Usta', switchCustomer: 'Müşteri paneline geç', switchProvider: 'Usta paneline geç', signOut: 'Çıkış yap', empty: 'Henüz ilan yok.', noChats: 'Henüz sohbet yok.', setup: 'İlanları görmek için usta profilinizi sitede tamamlayın.', send: 'Gönder', placeholder: 'Mesaj yazın', closed: 'Bu iş kapatıldı. Yeni mesaj gönderilemez.', back: 'Geri', error: 'Bir sorun oluştu. Lütfen tekrar deneyin.', retry: 'Tekrar dene', config: 'Uygulama bağlantısı henüz yapılandırılmadı.', loading: 'Yükleniyor…', customerRequests: 'İlanlarım', subtitle: 'İhtiyacınız olan usta, bir adım uzağınızda.', role: 'Aktif panel' },
  en: { login: 'Sign in', email: 'Email address', password: 'Password', requests: 'Requests', opportunities: 'Opportunities', messages: 'Messages', profile: 'Profile', customer: 'Customer', provider: 'Professional', switchCustomer: 'Switch to customer', switchProvider: 'Switch to professional', signOut: 'Sign out', empty: 'No requests yet.', noChats: 'No conversations yet.', setup: 'Complete your professional profile on the website to see requests.', send: 'Send', placeholder: 'Write a message', closed: 'This job is closed. You cannot send new messages.', back: 'Back', error: 'Something went wrong. Please try again.', retry: 'Try again', config: 'The app connection is not configured yet.', loading: 'Loading…', customerRequests: 'My requests', subtitle: 'The right professional is one step away.', role: 'Active panel' },
  cnr: { login: 'Prijavite se', email: 'E-mail adresa', password: 'Lozinka', requests: 'Oglasi', opportunities: 'Poslovi', messages: 'Poruke', profile: 'Profil', customer: 'Korisnik', provider: 'Majstor', switchCustomer: 'Pređi na korisnički profil', switchProvider: 'Pređi na profil majstora', signOut: 'Odjavi se', empty: 'Još nema oglasa.', noChats: 'Još nema razgovora.', setup: 'Popunite profil majstora na sajtu da biste vidjeli oglase.', send: 'Pošalji', placeholder: 'Napišite poruku', closed: 'Posao je zatvoren. Slanje poruka nije moguće.', back: 'Nazad', error: 'Došlo je do greške. Pokušajte ponovo.', retry: 'Pokušaj ponovo', config: 'Veza aplikacije još nije podešena.', loading: 'Učitavanje…', customerRequests: 'Moji oglasi', subtitle: 'Pravi majstor je na korak od vas.', role: 'Aktivni profil' },
  ru: { login: 'Войти', email: 'Электронная почта', password: 'Пароль', requests: 'Заявки', opportunities: 'Заказы', messages: 'Сообщения', profile: 'Профиль', customer: 'Клиент', provider: 'Мастер', switchCustomer: 'Перейти в профиль клиента', switchProvider: 'Перейти в профиль мастера', signOut: 'Выйти', empty: 'Пока нет заявок.', noChats: 'Пока нет диалогов.', setup: 'Заполните профиль мастера на сайте, чтобы видеть заявки.', send: 'Отправить', placeholder: 'Напишите сообщение', closed: 'Работа закрыта. Отправка сообщений недоступна.', back: 'Назад', error: 'Произошла ошибка. Попробуйте ещё раз.', retry: 'Повторить', config: 'Подключение приложения ещё не настроено.', loading: 'Загрузка…', customerRequests: 'Мои заявки', subtitle: 'Нужный мастер рядом.', role: 'Активный профиль' },
} as const;

export default function App() { return <SafeAreaProvider><Main /></SafeAreaProvider>; }

function Main() {
  const [language, setLanguage] = useState<Language>('cnr');
  const t = words[language];
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [role, setRole] = useState<Role>('customer');
  const [tab, setTab] = useState<Tab>('home');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [profileError, setProfileError] = useState(false);
  const [authMode, setAuthMode] = useState<'welcome'|'signin'|'signup'|'forgot'>('welcome');
  const [editingProfile,setEditingProfile] = useState(false);
  const [notification,setNotification] = useState<'message'|'offer'|null>(null);
  const [logoUrl,setLogoUrl] = useState<string|null>(null);
  const [profileRevision,setProfileRevision] = useState(0);

  const loadProfile = useCallback(async (userId: string) => {
    if (!supabase) return;
    const { data, error } = await supabase.from('user_profiles').select('id,name,role').eq('id', userId).single();
    if (error || !data) { setProfileError(true); return; }
    setProfile(data as Profile);
    setRole(data.role === 'provider' ? 'provider' : 'customer');
    setTab(data.role === 'provider' ? 'requests' : 'home');
    setProfileError(false);
  }, []);

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    let active = true;
    supabase.auth.getSession().then(({ data }) => { if (active) { setSession(data.session); setLoading(false); } });
    const { data } = supabase.auth.onAuthStateChange((_event, next) => { if (active) { setSession(next); setLoading(false); } });
    return () => { active = false; data.subscription.unsubscribe(); };
  }, []);
  useEffect(() => {
    setProfile(null); setProfileError(false);
    if (session?.user.id) void loadProfile(session.user.id);
  }, [session?.user.id, loadProfile]);
  useEffect(() => {
    if (!supabase || !session?.user.id) return;
    const client=supabase; const id=session.user.id;
    const channel=client.channel(`mobile-notifications-${id}`)
      .on('postgres_changes',{event:'INSERT',schema:'public',table:'messages'},(event)=>{if(event.new.sender_id!==id)setNotification('message');})
      .on('postgres_changes',{event:'*',schema:'public',table:'offers'},(event)=>{if(event.eventType!=='INSERT'||event.new.provider_id!==id)setNotification('offer');})
      .subscribe();
    return ()=>{void client.removeChannel(channel);};
  },[session?.user.id]);
  useEffect(()=>{let active=true;if(!supabase||!profile||role!=='provider'){setLogoUrl(null);return;}const client=supabase;client.from('provider_profiles').select('logo_path').eq('user_id',profile.id).maybeSingle().then(({data})=>{if(active)setLogoUrl(data?.logo_path?client.storage.from('provider-logos').getPublicUrl(data.logo_path).data.publicUrl:null);});return()=>{active=false;};},[profile?.id,role,profileRevision]);

  const login = async () => {
    if (!supabase || !email.trim() || !password || busy) return;
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) Alert.alert(t.error);
    else setPassword('');
  };
  return <SafeAreaView style={styles.safe}>
    <View style={styles.header}><Text style={styles.brand}>PRISKOČI<Text style={styles.accent}>.</Text></Text>
      <View style={styles.languages}>{(['cnr', 'en', 'tr', 'ru'] as Language[]).map((l) => <Pressable accessibilityRole="button" accessibilityState={{ selected: l === language }} key={l} onPress={() => setLanguage(l)} style={[styles.lang, l === language && styles.langActive]}><Text style={styles.langText}>{l === 'cnr' ? 'ME' : l.toUpperCase()}</Text></Pressable>)}</View>
    </View>
    {!configured ? <View style={styles.center}><Text style={styles.body}>{t.config}</Text></View> : loading ? <View style={styles.center}><ActivityIndicator color="#2e6150" /></View> : !session && authMode === 'welcome' ? <ScrollView contentContainerStyle={styles.welcome}><Text style={styles.kicker}>PRISKOČI</Text><Text style={styles.welcomeTitle}>{menuText[language].intro}</Text><Button label={menuText[language].start} onPress={()=>setAuthMode('signin')} /><Pressable onPress={()=>setAuthMode('signup')} style={styles.secondary}><Text style={styles.secondaryText}>{text(language).createAccount}</Text></Pressable><View style={styles.welcomeCard}><Text style={styles.cardTitle}>{menuText[language].how}</Text>{[menuText[language].step1,menuText[language].step2,menuText[language].step3].map((step,index)=><Text key={step} style={styles.body}>{`0${index+1}  ${step}`}</Text>)}</View></ScrollView> : !session && (authMode === 'signup'||authMode === 'forgot') ? <View style={styles.content}><AccountForm lang={language} mode={authMode} onBack={() => setAuthMode('signin')} /></View> : !session ?
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.auth}><Text style={styles.kicker}>PRISKOČI</Text><Text style={styles.title}>{t.login}</Text><Text style={styles.muted}>{t.subtitle}</Text>
        <Text style={styles.label}>{t.email}</Text><TextInput style={styles.input} autoCapitalize="none" keyboardType="email-address" autoComplete="email" value={email} onChangeText={setEmail} />
        <Text style={styles.label}>{t.password}</Text><TextInput style={styles.input} secureTextEntry autoComplete="current-password" value={password} onChangeText={setPassword} />
        <Button label={t.login} onPress={login} disabled={busy} />
        <Pressable onPress={() => setAuthMode('forgot')} style={styles.secondary}><Text style={styles.secondaryText}>{text(language).forgot}</Text></Pressable><Pressable onPress={() => setAuthMode('signup')} style={styles.secondary}><Text style={styles.secondaryText}>{text(language).createAccount}</Text></Pressable>
      </KeyboardAvoidingView> : !profile ? <View style={styles.center}>{profileError ? <><Text style={styles.body}>{t.error}</Text><Button label={t.retry} onPress={() => void loadProfile(session.user.id)} /></> : <ActivityIndicator color="#2e6150" />}</View> :
      <>{notification && <Pressable accessibilityRole="button" style={styles.notice} onPress={()=>{setTab(notification==='message'?'messages':'requests');setNotification(null);}}><Text style={styles.noticeText}>{notificationText[language][notification]}</Text></Pressable>}<View style={styles.content}>
        {tab === 'home' && <Overview userId={profile.id} name={profile.name} role={role} lang={language} navigate={setTab} />}
        {tab === 'requests' && <Requests key={`${role}-${profile.id}`} role={role} userId={profile.id} t={t} lang={language} onProfile={() => { setEditingProfile(true); setTab('profile'); }} />}
        {tab === 'offers' && role === 'provider' && <SentOffers userId={profile.id} lang={language} />}
        {tab === 'reviews' && role === 'customer' && <Reviews userId={profile.id} lang={language} />}
        {tab === 'messages' && <Conversations key={`${role}-${profile.id}`} role={role} userId={profile.id} t={t} />}
        {tab === 'profile' && (editingProfile ? <ProfileForm lang={language} userId={profile.id} role={role} onBack={() => setEditingProfile(false)} onDone={() => {setEditingProfile(false);setProfileRevision(n=>n+1);}} /> : <View><Text style={styles.title}>{t.profile}</Text><View style={styles.card}>{logoUrl&&<Image source={{uri:logoUrl}} style={{width:64,height:64,borderRadius:32,marginBottom:10}}/>}<Text style={styles.cardTitle}>{profile.name}</Text><Text style={styles.muted}>{t.role}: {role === 'provider' ? t.provider : t.customer}</Text></View>
          <Button label={text(language).profile} onPress={() => setEditingProfile(true)} />
          <Pressable style={styles.secondary} onPress={() => { const address = session.user.email; if (!address || !supabase) return; void supabase.auth.resetPasswordForEmail(address, { redirectTo: 'https://usta-navy.vercel.app/?auth_callback=recovery' }).then(({error}) => Alert.alert(error ? text(language).error : text(language).sent)); }}><Text style={styles.secondaryText}>{text(language).changePassword}</Text></Pressable>
          <Button label={role === 'customer' ? t.switchProvider : t.switchCustomer} onPress={() => { setRole(role === 'customer' ? 'provider' : 'customer'); setTab(role === 'customer' ? 'requests' : 'home'); }} />
          <Pressable style={styles.secondary} onPress={() => void supabase?.auth.signOut()}><Text style={styles.secondaryText}>{t.signOut}</Text></Pressable></View>)}
      </View><View style={styles.nav}>{(role === 'provider' ? ['home','requests','offers','messages','profile'] : ['home','requests','reviews','messages','profile'] as Tab[]).map((item) => <Pressable key={item} accessibilityRole="tab" accessibilityState={{ selected: item === tab }} style={[styles.navItem, item === tab && styles.navActive]} onPress={() => setTab(item as Tab)}><Text style={[styles.navText, item === tab && styles.navTextActive]}>{item==='home'?menuText[language].home:item==='offers'?menuText[language].myOffers:item==='requests'?(role==='provider'?t.opportunities:t.requests):item==='reviews'?reviewText[language].title:item==='messages'?t.messages:t.profile}</Text></Pressable>)}</View></>}
  </SafeAreaView>;
}

type Translation = typeof words[Language];
function Requests({ role, userId, t, lang, onProfile }: { role: Role; userId: string; t: Translation; lang: Language; onProfile: () => void }) {
  const [rows, setRows] = useState<Request[]>([]);
  const [incomplete, setIncomplete] = useState(false);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [screen,setScreen]=useState<'list'|'create'|'offer'|'detail'>('list');
  const [selected,setSelected]=useState<Request|null>(null);
  const load = useCallback(async () => {
    if (!supabase) return;
    try {
      let query = supabase.from('service_requests').select('id,title,description,city,status,budget,contact_phone,photo_urls').order('created_at', { ascending: false });
      if (role === 'customer') query = query.eq('customer_id', userId);
      else {
        const { data, error } = await supabase.from('provider_profiles').select('categories,coverage_areas').eq('user_id', userId).maybeSingle();
        if (error) throw error;
        if (!data?.categories?.length || !data?.coverage_areas?.length) { setIncomplete(true); setRows([]); setFailed(false); return; }
        setIncomplete(false);
        query = query.eq('status', 'open').neq('customer_id', userId).in('category', data.categories).in('city', data.coverage_areas);
      }
      const { data, error } = await query;
      if (error) throw error;
      setRows((data ?? []) as Request[]); setFailed(false);
    } catch { setFailed(true); } finally { setLoading(false); }
  }, [role, userId]);
  useEffect(() => { void load(); }, [load]);
  const done=()=>{setScreen('list');setSelected(null);void load();};
  if(screen==='create')return <RequestForm lang={lang} userId={userId} onBack={done} onDone={done} />;
  if(screen==='offer'&&selected)return <OfferForm lang={lang} userId={userId} requestId={selected.id} onBack={done} onDone={done} />;
  if(screen==='detail'&&selected)return <RequestDetail lang={lang} requestId={selected.id} title={selected.title} status={selected.status} onBack={done} onDone={done} />;
  return <View style={styles.fill}><Text style={styles.kicker}>PRISKOČI</Text><Text style={styles.title}>{role === 'provider' ? t.opportunities : t.customerRequests}</Text>
    {role==='customer'&&<Button label={text(lang).newRequest} onPress={()=>setScreen('create')} />}
    {loading ? <ActivityIndicator color="#2e6150" /> : failed ? <><Text style={styles.muted}>{t.error}</Text><Button label={t.retry} onPress={() => void load()} /></> : incomplete ? <><Text style={styles.muted}>{text(lang).fullProfile}</Text><Button label={text(lang).profile} onPress={onProfile}/></> :
      <FlatList data={rows} keyExtractor={(item) => item.id} refreshing={false} onRefresh={() => void load()} ListEmptyComponent={<Text style={styles.muted}>{t.empty}</Text>} renderItem={({ item }) => <RequestCard item={item} lang={lang} role={role} onPress={()=>{setSelected(item);setScreen(role==='provider'?'offer':'detail');}} />} />}
  </View>;
}

function RequestCard({item,lang,role,onPress}:{item:Request;lang:Language;role:Role;onPress:()=>void}) {
 const [photos,setPhotos]=useState<string[]>([]);
 useEffect(()=>{let active=true;if(!supabase||!item.photo_urls?.length)return;supabase.storage.from('request-photos').createSignedUrls(item.photo_urls,3600).then(({data})=>{if(active)setPhotos((data??[]).flatMap(x=>x.signedUrl?[x.signedUrl]:[]));});return()=>{active=false;};},[item.id,item.photo_urls]);
 return <View style={styles.card}><Text style={styles.cardTitle}>{item.title}</Text><Text style={styles.muted}>{cityLabel(item.city)} · {statusLabel(lang,item.status)}</Text><Text style={styles.body}>{item.description}</Text>{item.budget != null && <Text style={styles.price}>€{Number(item.budget).toFixed(2)}</Text>}{item.contact_phone&&<Pressable accessibilityRole="link" onPress={()=>void Linking.openURL(`tel:${item.contact_phone!.replace(/[^+0-9]/g,'')}`)}><Text style={styles.price}>{text(lang).phone}: {item.contact_phone}</Text></Pressable>}<ScrollView horizontal>{photos.map((uri,index)=><Image key={index} source={{uri}} style={{width:100,height:100,borderRadius:10,marginTop:10,marginRight:8}} />)}</ScrollView><Button label={role==='provider'?text(lang).offer:text(lang).offers} onPress={onPress}/></View>;
}

function Conversations({ role, userId, t }: { role: Role; userId: string; t: Translation }) {
  const [threads, setThreads] = useState<Thread[]>([]);
  const [selected, setSelected] = useState<Thread | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [logos,setLogos]=useState<Record<string,string>>({});
  const scrollRef=useRef<React.ComponentRef<typeof ScrollView>>(null);
  const nearBottom=useRef(true);
  const load = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase.rpc('priskoci_conversations_by_role', { p_role: role });
    if (error) { setFailed(true); return; }
    const current = (data ?? []) as Thread[];
    setThreads(current); setFailed(false);
    if(role==='customer'){
      const client=supabase;
      const displays=await Promise.all([...new Set(current.map(thread=>thread.request_id))].map(requestId=>client.rpc('usta_offer_display',{p_request_id:requestId})));
      setLogos(Object.fromEntries(displays.flatMap(result=>result.error?[]:(result.data??[]).flatMap((entry:{offer_id:string;logo_path:string|null})=>entry.logo_path?[[entry.offer_id,client.storage.from('provider-logos').getPublicUrl(entry.logo_path).data.publicUrl]]:[]))));
    }
    if (selected) {
      const updated = current.find((x) => x.offer_id === selected.offer_id);
      if (!updated) { setSelected(null); return; }
      setSelected(updated);
      const ids = [updated.offer_id, ...(updated.legacy_thread_id ? [updated.legacy_thread_id] : [])];
      const result = await supabase.from('messages').select('id,sender_id,text,created_at').in('thread_id', ids).order('created_at');
      if (result.error) { setFailed(true); return; }
      setMessages((result.data ?? []) as Message[]);
    }
  }, [role, selected?.offer_id]);
  useEffect(() => { void load(); const timer = setInterval(() => void load(), 5000); return () => clearInterval(timer); }, [load]);
  const send = async () => {
    if (!supabase || !selected || !['open', 'in_progress'].includes(selected.request_status) || !draft.trim() || busy) return;
    setBusy(true);
    const { error } = await supabase.from('messages').insert({ thread_id: selected.offer_id, sender_id: userId, text: draft.trim() });
    setBusy(false);
    if (error) { Alert.alert(t.error); await load(); return; }
    setDraft(''); nearBottom.current=true; await load();
  };
  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.fill} keyboardVerticalOffset={30}>
    {selected ? <><Pressable onPress={() => { setSelected(null); setMessages([]); }}><Text style={styles.back}>‹ {t.back}</Text></Pressable><Text style={styles.title}>{selected.other_name}</Text><Text style={styles.muted}>{selected.request_title}</Text>
      {failed && <Text style={styles.error}>{t.error}</Text>}
      <ScrollView ref={scrollRef} style={styles.chat} contentContainerStyle={styles.chatContent} onScroll={(event)=>{const {contentOffset,contentSize,layoutMeasurement}=event.nativeEvent;nearBottom.current=contentSize.height-contentOffset.y-layoutMeasurement.height<100;}} scrollEventThrottle={100} onContentSizeChange={()=>{if(nearBottom.current)scrollRef.current?.scrollToEnd({animated:true});}}>
        {messages.map((message) => <View key={message.id} style={[styles.bubble, message.sender_id === userId ? styles.mine : styles.theirs]}><Text style={message.sender_id === userId ? styles.mineText : styles.body}>{message.text}</Text></View>)}
      </ScrollView>
      {['open', 'in_progress'].includes(selected.request_status) ? <View style={styles.composer}><TextInput style={[styles.input, styles.messageInput]} value={draft} onChangeText={setDraft} placeholder={t.placeholder} maxLength={4000} /><Pressable accessibilityRole="button" disabled={busy} style={styles.send} onPress={() => void send()}><Text style={styles.buttonText}>{t.send}</Text></Pressable></View> : <Text style={styles.muted}>{t.closed}</Text>}</> :
      <><Text style={styles.title}>{t.messages}</Text>{failed ? <><Text style={styles.error}>{t.error}</Text><Button label={t.retry} onPress={() => void load()} /></> : <FlatList data={threads} keyExtractor={(item) => item.offer_id} ListEmptyComponent={<Text style={styles.muted}>{t.noChats}</Text>} renderItem={({ item }) => <Pressable style={styles.card} onPress={() => { nearBottom.current=true;setSelected(item);setDraft(''); }}>{logos[item.offer_id]&&<Image source={{uri:logos[item.offer_id]}} style={{width:44,height:44,borderRadius:22,marginBottom:8}}/>}<Text style={styles.cardTitle}>{item.other_name}</Text><Text style={styles.muted}>{item.request_title}</Text></Pressable>} />}</>}
  </KeyboardAvoidingView>;
}

function Button({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) { return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[styles.button, disabled && { opacity: 0.5 }]}><Text style={styles.buttonText}>{label}</Text></Pressable>; }

const styles = StyleSheet.create({
  welcome: { flexGrow:1, justifyContent:'center', padding:24 }, welcomeTitle:{color:'#173d31',fontSize:38,lineHeight:44,fontWeight:'800'},welcomeCard:{backgroundColor:'#fff',borderWidth:1,borderColor:'#e0ede6',borderRadius:18,padding:20,marginTop:26},
  safe: { flex: 1, backgroundColor: '#f7faf8' }, fill: { flex: 1 }, notice:{backgroundColor:'#d9ebe1',padding:12},noticeText:{color:'#173d31',fontWeight:'700',textAlign:'center'}, header: { paddingHorizontal: 20, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#fff', borderBottomWidth: 1, borderColor: '#e0ede6' }, brand: { fontSize: 22, fontWeight: '800', color: '#173d31', letterSpacing: -0.5 }, accent: { color: '#b87854' }, languages: { flexDirection: 'row', gap: 2 }, lang: { paddingVertical: 10, paddingHorizontal: 6, borderRadius: 8 }, langActive: { backgroundColor: '#e5f0ea' }, langText: { color: '#2e6150', fontSize: 11, fontWeight: '700' }, center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }, auth: { padding: 24, flex: 1, justifyContent: 'center' }, content: { flex: 1, padding: 20 }, kicker: { color: '#568c74', fontSize: 12, fontWeight: '700', letterSpacing: 2, marginBottom: 8 }, title: { color: '#173d31', fontSize: 28, fontWeight: '800', marginBottom: 12 }, muted: { color: '#67867a', fontSize: 14, lineHeight: 21 }, body: { color: '#234b3e', fontSize: 15, lineHeight: 22, marginTop: 8 }, label: { color: '#234b3e', fontWeight: '600', marginTop: 18, marginBottom: 7 }, input: { backgroundColor: '#fff', borderColor: '#cfe2d7', borderWidth: 1, borderRadius: 12, minHeight: 50, paddingHorizontal: 14, color: '#173d31' }, button: { marginTop: 20, minHeight: 50, borderRadius: 12, backgroundColor: '#2e6150', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16 }, buttonText: { color: '#fff', fontWeight: '700', fontSize: 15 }, secondary: { marginTop: 12, minHeight: 50, borderRadius: 12, borderWidth: 1, borderColor: '#cfe2d7', alignItems: 'center', justifyContent: 'center' }, secondaryText: { color: '#2e6150', fontWeight: '700' }, card: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#e0ede6', padding: 17, marginVertical: 7 }, cardTitle: { color: '#173d31', fontSize: 17, fontWeight: '700', marginBottom: 5 }, price: { color: '#2e6150', fontWeight: '700', marginTop: 10 }, nav: { flexDirection: 'row', backgroundColor: '#fff', padding: 8, borderTopWidth: 1, borderColor: '#e0ede6' }, navItem: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 12 }, navActive: { backgroundColor: '#e5f0ea' }, navText: { color: '#67867a', fontSize: 12, fontWeight: '600', textAlign: 'center' }, navTextActive: { color: '#234b3e' }, back: { color: '#2e6150', fontWeight: '700', fontSize: 16, marginBottom: 12 }, error: { color: '#a33131', marginVertical: 8 }, chat: { flex: 1, marginTop: 14 }, chatContent: { gap: 8, paddingVertical: 8 }, bubble: { borderRadius: 14, padding: 12, maxWidth: '85%' }, mine: { backgroundColor: '#2e6150', alignSelf: 'flex-end' }, theirs: { backgroundColor: '#e5f0ea', alignSelf: 'flex-start' }, mineText: { color: '#fff', fontSize: 15 }, composer: { flexDirection: 'row', gap: 8, marginTop: 8 }, messageInput: { flex: 1 }, send: { backgroundColor: '#2e6150', paddingHorizontal: 15, borderRadius: 12, justifyContent: 'center' },
});
