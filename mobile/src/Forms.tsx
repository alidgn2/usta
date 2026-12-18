import { BlockControl } from './BlockControl';
import { blockText, useBlocks } from '../../src/help/blocks';
import { copyUI as design } from '../../src/help/design';
import { readPhoto, WorkStrip } from './Portfolio';
import { useWorkSamples } from '../../src/help/portfolio';
import { callbackUrl } from '../../src/help/mailLinks';
import { adoptSignup, rememberFlow, sendRecovery } from './mail';
import { signupClient } from './supabase';
import { useOfferTerms } from '../../src/help/useOfferTerms';
import { localDay, preferredDate } from './dates';
import { copy, Icon, k, type Role } from './Kit';
import { titles, ui, type Topic } from '../../src/help/topics';
import React, { useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { supabase } from './supabase';
import * as ImagePicker from 'expo-image-picker';
import {
  categories,
  categoryLabel,
  cities,
  cityLabel,
  photoText,
  reviewText,
  statusLabel,
  text,
  type Language,
} from './translations';

const field = (
  label: string,
  value: string,
  change: (s: string) => void,
  opts?: { numeric?: boolean; email?: boolean; secure?: boolean; multi?: boolean },
) => (
  <View>
    <Text style={s.label}>{label}</Text>
    <TextInput
      accessibilityLabel={label}
      style={[s.input, opts?.multi && s.multi]}
      value={value}
      onChangeText={change}
      autoCapitalize={opts?.secure || opts?.email ? 'none' : 'sentences'}
      secureTextEntry={opts?.secure}
      multiline={opts?.multi}
      keyboardType={opts?.numeric ? 'decimal-pad' : opts?.email ? 'email-address' : 'default'}
    />
  </View>
);
const action = (label: string, onPress: () => void, disabled = false) => (
  <Pressable
    accessibilityRole="button"
    onPress={onPress}
    disabled={disabled}
    style={({ pressed }) => [s.button, pressed && k.pressed, disabled && { opacity: 0.5 }]}
  >
    <Text style={s.buttonText}>{label}</Text>
  </Pressable>
);
function Select({
  label,
  values,
  selected,
  onChange,
  display,
}: {
  label: string;
  values: string[];
  selected: string[];
  onChange: (v: string[]) => void;
  display: (v: string) => string;
}) {
  return (
    <View>
      <Text style={s.label}>{label}</Text>
      <View style={s.chips}>
        {values.map((v) => (
          <Pressable
            key={v}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: selected.includes(v) }}
            onPress={() =>
              onChange(selected.includes(v) ? selected.filter((x) => x !== v) : [...selected, v])
            }
            style={[s.chip, selected.includes(v) && s.chipActive]}
          >
            <Text style={s.chipText}>{display(v)}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export function AccountForm({
  lang,
  mode,
  onBack,
  help,
}: {
  lang: Language;
  help: (topic: Topic) => void;
  mode: 'signup' | 'forgot';
  onBack: () => void;
}) {
  const t = text(lang);
  const [role, setRole] = useState<Role>('customer');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [city, setCity] = useState('podgorica');
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (!supabase || busy) return;
    if (!email.trim() || (mode === 'signup' && (!name.trim() || password.length < 6))) {
      Alert.alert(t.required);
      return;
    }
    setBusy(true);
    try {
      const result =
        mode === 'signup'
          ? await signupClient.auth.signUp({
              email: email.trim().toLowerCase(),
              password,
              options: {
                emailRedirectTo: callbackUrl('signup', lang),
                data: { name: name.trim(), role, city, phone: '' },
              },
            })
          : await sendRecovery(email.trim().toLowerCase(), lang);
      if (result.error) {
        Alert.alert(t.error);
        return;
      }
      if (result.data?.session) {
        await adoptSignup(result.data.session);
        return;
      }
      if (mode === 'signup') await rememberFlow('signup');
      Alert.alert(t.sent);
      onBack();
    } catch {
      Alert.alert(t.error);
    } finally {
      setBusy(false);
    }
  };
  return (
    <ScrollView
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={s.container}
    >
      <Text style={s.heading}>{mode === 'signup' ? t.createAccount : t.forgot}</Text>
      {mode === 'signup' && (
        <>
          <Text style={s.label}>{copy[lang].startRole}</Text>
          <View style={k.row} accessibilityRole="radiogroup">
            {(['customer', 'provider'] as const).map((option) => (
              <Pressable
                key={option}
                accessibilityRole="radio"
                accessibilityState={{ checked: role === option }}
                style={[s.chip, k.row, { flex: 1 }, role === option && s.chipActive]}
                onPress={() => setRole(option)}
                disabled={busy}
              >
                <Icon name={option === 'customer' ? 'home' : 'requests'} size={18} />
                <Text style={[k.label, { flexShrink: 1 }]}>{ui[option][lang]}</Text>
                {role === option && <Icon name="check" size={16} />}
              </Pressable>
            ))}
          </View>
          <Text style={[k.body, { fontSize: 13, marginTop: 8 }]}>{copy[lang].switchLater}</Text>
        </>
      )}
      {mode === 'signup' && field(t.name, name, setName)}
      {field(t.email, email, setEmail, { email: true })}
      {mode === 'signup' && (
        <>
          {field(t.password, password, setPassword, { secure: true })}
          <Select
            label={t.city}
            values={cities}
            selected={[city]}
            onChange={(v) => v.length && setCity(v[v.length - 1])}
            display={cityLabel}
          />
        </>
      )}
      {mode === 'signup' &&
        (['terms', 'privacy'] as const).map((topic) => (
          <Pressable key={topic} accessibilityRole="button" style={k.touch} onPress={() => help(topic)}>
            <Text style={k.label}>{titles[topic][lang]}</Text>
          </Pressable>
        ))}
      {action(mode === 'signup' ? t.create : t.reset, () => void submit(), busy)}
      {action(t.signin, onBack)}
    </ScrollView>
  );
}

export function RequestForm({
  step,
  setStep,
  lang,
  userId,
  onDone,
  onBack,
  initialCategory,
}: {
  lang: Language;
  step: number;
  setStep: (step: number) => void;
  initialCategory?: string;
  userId: string;
  onDone: () => void;
  onBack: () => void;
}) {
  const t = text(lang);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(initialCategory || 'plumbing');
  const [date, setDate] = useState(() => localDay().split('-').reverse().join('.'));
  const [city, setCity] = useState('podgorica');
  const [budget, setBudget] = useState('');
  const [phone, setPhone] = useState('');
  const [share, setShare] = useState(false);
  const [busy, setBusy] = useState(false);
  const [photos, setPhotos] = useState<ImagePicker.ImagePickerAsset[]>([]);
  const choosePhotos = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: 3,
        quality: 0.8,
      });
      if (result.canceled) return;
      if (
        result.assets.length > 3 ||
        result.assets.some(
          (x) =>
            (x.fileSize ?? 0) > 5 * 1024 * 1024 ||
            !['image/jpeg', 'image/png', 'image/webp'].includes(x.mimeType ?? ''),
        )
      ) {
        Alert.alert(photoText[lang].invalid);
        return;
      }
      setPhotos(result.assets);
    } catch {
      Alert.alert(t.error);
    }
  };
  const submit = async () => {
    if (!supabase || busy) return;
    const preferred = preferredDate(date);
    if (!preferred) {
      Alert.alert(copy[lang].dateError);
      return;
    }
    const value = budget.trim() ? Number(budget.replace(',', '.')) : null;
    if (
      !title.trim() ||
      !description.trim() ||
      (share && (phone.trim().length < 5 || phone.trim().length > 30)) ||
      (value !== null && (!Number.isFinite(value) || value < 0))
    ) {
      Alert.alert(t.invalid);
      return;
    }
    setBusy(true);
    const uploaded: string[] = [];
    try {
      for (const photo of photos) {
        const { type, bytes: buffer } = await readPhoto(photo.uri);
        const extension = (
          { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' } as Record<string, string>
        )[type];
        const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${extension}`;

        if (buffer.byteLength === 0 || buffer.byteLength > 5 * 1024 * 1024)
          throw new Error('Invalid image size');
        const result = await supabase.storage
          .from('request-photos')
          .upload(path, buffer, { contentType: type, upsert: false });
        if (result.error) throw result.error;
        uploaded.push(path);
      }
      const { error } = await supabase.from('service_requests').insert({
        customer_id: userId,
        title: title.trim(),
        description: description.trim(),
        category,
        city,
        budget: value,
        contact_phone: share ? phone.trim() : null,
        photo_urls: uploaded,
        preferred_date: preferred,
      });
      if (error) throw error;
      Alert.alert(t.success);
      onDone();
    } catch {
      if (uploaded.length) await supabase.storage.from('request-photos').remove(uploaded);
      Alert.alert(t.error);
    } finally {
      setBusy(false);
    }
  };
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.fill}>
      <ScrollView key={step} keyboardShouldPersistTaps="handled" contentContainerStyle={s.container}>
        <View style={{ gap: 6 }}>
          <View style={k.row}>
            <Pressable
              accessibilityLabel={t.back}
              accessibilityRole="button"
              onPress={() => (step ? setStep(step - 1) : onBack())}
              style={k.touch}
            >
              <Icon name="back" />
            </Pressable>
            <Text style={[k.label, { flex: 1, textAlign: 'center' }]}>
              {t.newRequest} · {step + 1}/3
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={design.close[lang]}
              onPress={onBack}
              style={k.touch}
            >
              <Icon name="close" />
            </Pressable>
          </View>
          <View style={{ height: 5, backgroundColor: '#dbe9e0', borderRadius: 4, marginBottom: 15 }}>
            <View
              style={{
                backgroundColor: '#2e6150',
                height: 5,
                borderRadius: 4,
                width: step === 0 ? '33%' : step === 1 ? '67%' : '100%',
              }}
            />
          </View>
          <Text style={s.heading}>{[t.services, design.details[lang], design.location[lang]][step]}</Text>
          {step === 0 ? (
            <Select
              label={t.category}
              values={categories}
              selected={[category]}
              onChange={(v) => v.length && setCategory(v[v.length - 1])}
              display={(v) => categoryLabel(lang, v)}
            />
          ) : step === 1 ? (
            <>
              {field(t.title, title, setTitle)}
              {field(t.description, description, setDescription, { multi: true })}
              {action(photoText[lang].select, () => void choosePhotos(), busy)}
              {!!photos.length && (
                <View style={k.row}>
                  {photos.map((x) => (
                    <Image
                      key={x.uri}
                      source={{ uri: x.uri }}
                      style={{ width: 80, height: 70, borderRadius: 12 }}
                    />
                  ))}
                </View>
              )}
              {field(`${t.budget} (${t.optional})`, budget, setBudget, { numeric: true })}
            </>
          ) : (
            <>
              <Select
                label={t.city}
                values={cities}
                selected={[city]}
                onChange={(v) => v.length && setCity(v[v.length - 1])}
                display={cityLabel}
              />
              {field(copy[lang].day, date, setDate)}
              <View style={s.row}>
                <Text style={[s.label, { flex: 1 }]}>{t.sharePhone}</Text>
                <Switch accessibilityLabel={t.sharePhone} value={share} onValueChange={setShare} />
              </View>
              {share && (
                <>
                  <Text style={k.body}>{copy[lang].phone}</Text>
                  {field(t.phone, phone, setPhone)}
                </>
              )}
            </>
          )}
          {step === 2
            ? action(t.create, () => void submit(), busy)
            : action(design.next[lang], () => {
                const price = Number(budget.replace(',', '.'));
                if (
                  step === 1 &&
                  (!title.trim() || !description.trim() || !Number.isFinite(price) || price < 0)
                )
                  return Alert.alert(t.invalid);
                setStep(step + 1);
              })}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function OfferForm({
  lang,
  userId,
  requestId,
  onDone,
  onBack,
  title,
}: {
  lang: Language;
  title: string;
  userId: string;
  requestId: string;
  onDone: () => void;
  onBack: () => void;
}) {
  const t = text(lang);
  const terms = useOfferTerms();
  const [price, setPrice] = useState('');
  const [days, setDays] = useState('1');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (!supabase || busy) return;
    const amount = Number(price.replace(',', '.'));
    const duration = Number(days);
    if (
      !price.trim() ||
      !Number.isFinite(amount) ||
      amount < 0 ||
      !Number.isInteger(duration) ||
      duration < 1
    ) {
      Alert.alert(t.invalid);
      return;
    }
    setBusy(true);
    const { error } = await supabase.from('offers').insert({
      request_id: requestId,
      provider_id: userId,
      price: amount,
      estimated_days: duration,
      message: message.trim() || '—',
      fee_paid: false,
      fee_amount: 0,
      is_demo: false,
    });
    setBusy(false);
    if (error) {
      Alert.alert(error.code === '23505' ? t.already : t.error);
      return;
    }
    Alert.alert(t.offerSent);
    onDone();
  };
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.fill}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.container}>
        <Text style={s.heading}>{design.send[lang]}</Text>
        <Text style={k.label}>{title}</Text>
        {field(t.price, price, setPrice, { numeric: true })}
        {field(t.days, days, setDays, { numeric: true })}
        {field(t.message, message, setMessage, { multi: true })}
        <Text
          style={[k.body, { backgroundColor: '#e6f2eb', color: '#194637', borderRadius: 14, padding: 12 }]}
        >
          {terms.detail[lang]}
        </Text>
        {action(t.send, () => void submit(), busy)}
        {action(t.back, onBack)}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function ProfileForm({
  lang,
  userId,
  role,
  onDone,
  onBack,
}: {
  lang: Language;
  userId: string;
  role: 'customer' | 'provider';
  onDone: () => void;
  onBack: () => void;
}) {
  const t = text(lang);
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('podgorica');
  const [business, setBusiness] = useState('');
  const [bio, setBio] = useState('');
  const [cats, setCats] = useState<string[]>([]);
  const [coverage, setCoverage] = useState<string[]>([]);
  const [existing, setExisting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [email, setEmail] = useState('');
  const [logo, setLogo] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [logoPath, setLogoPath] = useState<string | null>(null);
  React.useEffect(() => {
    let active = true;
    (async () => {
      if (!supabase) return;
      const user = await supabase.from('user_profiles').select('phone,city').eq('id', userId).single();
      const provider =
        role === 'provider'
          ? await supabase
              .from('provider_profiles')
              .select('business_name,bio,categories,coverage_areas,logo_path')
              .eq('user_id', userId)
              .maybeSingle()
          : null;
      if (!active) return;
      if (user.error || provider?.error) {
        setFailed(true);
        setLoading(false);
        return;
      }
      setPhone(user.data?.phone ?? '');
      setCity(user.data?.city ?? 'podgorica');
      if (provider?.data) {
        setExisting(true);
        setBusiness(provider.data.business_name ?? '');
        setBio(provider.data.bio ?? '');
        setCats(provider.data.categories ?? []);
        setCoverage(provider.data.coverage_areas ?? []);
        setLogoPath(provider.data.logo_path ?? null);
      }
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [role, userId]);
  const chooseLogo = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
      if (result.canceled) return;
      const asset = result.assets[0];
      if (
        !asset ||
        !['image/jpeg', 'image/png', 'image/webp'].includes(asset.mimeType ?? '') ||
        (asset.fileSize ?? 0) > 5 * 1024 * 1024
      ) {
        Alert.alert(photoText[lang].invalid);
        return;
      }
      setLogo(asset);
    } catch {
      Alert.alert(t.error);
    }
  };
  const save = async () => {
    if (!supabase || busy || failed || loading) return;
    if (role === 'provider' && (!business.trim() || !cats.length || !coverage.length)) {
      Alert.alert(t.required);
      return;
    }
    setBusy(true);
    let newLogo: string | null = null;
    let logoCommitted = false;
    try {
      const user = await supabase
        .from('user_profiles')
        .update({ phone: phone.trim(), city })
        .eq('id', userId)
        .select('id')
        .maybeSingle();
      if (user.error || !user.data) throw user.error ?? new Error('Profile update failed');
      if (role === 'provider') {
        const fields = {
          business_name: business.trim(),
          bio: bio.trim(),
          categories: cats,
          coverage_areas: coverage,
        };
        const result = existing
          ? await supabase
              .from('provider_profiles')
              .update(fields)
              .eq('user_id', userId)
              .select('id')
              .maybeSingle()
          : await supabase
              .from('provider_profiles')
              .insert({ ...fields, user_id: userId })
              .select('id')
              .maybeSingle();
        if (result.error || !result.data) throw result.error ?? new Error('Provider update failed');
        setExisting(true);
        if (logo) {
          const { type, bytes } = await readPhoto(logo.uri);
          const ext = (
            { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' } as Record<string, string>
          )[type];

          if (!bytes.byteLength || bytes.byteLength > 5 * 1024 * 1024) throw new Error('Invalid logo size');
          newLogo = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
          const upload = await supabase.storage
            .from('provider-logos')
            .upload(newLogo, bytes, { contentType: type, upsert: false });
          if (upload.error) throw upload.error;
          const updated = await supabase
            .from('provider_profiles')
            .update({ logo_path: newLogo })
            .eq('user_id', userId)
            .select('id')
            .maybeSingle();
          if (updated.error || !updated.data) throw updated.error ?? new Error('Logo update failed');
          logoCommitted = true;
          if (logoPath) await supabase.storage.from('provider-logos').remove([logoPath]);
        }
      }
      Alert.alert(t.saved);
      onDone();
    } catch {
      if (newLogo && !logoCommitted) await supabase.storage.from('provider-logos').remove([newLogo]);
      Alert.alert(t.error);
    } finally {
      setBusy(false);
    }
  };
  const changeEmail = async () => {
    if (!supabase || busy || !email.trim()) return;
    setBusy(true);
    const { error } = await supabase.auth.updateUser(
      { email: email.trim().toLowerCase() },
      { emailRedirectTo: callbackUrl('email_change', lang) },
    );
    setBusy(false);
    if (error) {
      Alert.alert(t.error);
      return;
    }
    await rememberFlow('email_change');
    setEmail('');
    Alert.alert(t.sent);
  };
  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.container}>
      <Text style={s.heading}>{t.profile}</Text>
      {failed ? (
        <Text>{t.error}</Text>
      ) : loading ? (
        <Text>…</Text>
      ) : (
        <>
          {field(t.phone, phone, setPhone)}
          <Select
            label={t.city}
            values={cities}
            selected={[city]}
            onChange={(v) => v.length && setCity(v[v.length - 1])}
            display={cityLabel}
          />
          {role === 'provider' && (
            <>
              {field(t.business, business, setBusiness)}
              {field(t.bio, bio, setBio, { multi: true })}
              <Select
                label={t.services}
                values={categories}
                selected={cats}
                onChange={setCats}
                display={(v) => categoryLabel(lang, v)}
              />
              <Select
                label={t.coverage}
                values={cities}
                selected={coverage}
                onChange={setCoverage}
                display={cityLabel}
              />
              {(logo || logoPath) && (
                <Image
                  source={{
                    uri:
                      logo?.uri ??
                      supabase?.storage.from('provider-logos').getPublicUrl(logoPath!).data.publicUrl,
                  }}
                  style={{ width: 80, height: 80, borderRadius: 40, marginTop: 16 }}
                />
              )}
              {action(reviewText[lang].logo, () => void chooseLogo(), busy)}
            </>
          )}
          {action(t.save, () => void save(), busy)}
          {field(t.email, email, setEmail, { email: true })}
          {action(t.send, () => void changeEmail(), busy || !email.trim())}
        </>
      )}
      {action(t.back, onBack)}
    </ScrollView>
  );
}

export function RequestDetail({
  message,
  lang,
  requestId,
  title,
  status,
  onDone,
  onBack,
}: {
  lang: Language;
  requestId: string;
  title: string;
  status: string;
  message: (id: string) => void;
  onDone: () => void;
  onBack: () => void;
}) {
  const t = text(lang);
  const blocks = useBlocks(supabase);
  const sample = useWorkSamples(supabase, requestId);
  const [offers, setOffers] = useState<
    { id: string; price: number; estimated_days: number; message: string; status: string }[]
  >([]);
  const [names, setNames] = useState<Record<string, { name: string; logo: string | null }>>({});
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const load = React.useCallback(async () => {
    if (!supabase) return;
    const [result, display] = await Promise.all([
      supabase
        .from('offers')
        .select('id,price,estimated_days,message,status')
        .eq('request_id', requestId)
        .order('created_at'),
      supabase.rpc('usta_offer_display', { p_request_id: requestId }),
    ]);
    if (result.error || display.error) {
      setFailed(true);
      return;
    }
    setOffers(result.data ?? []);
    setNames(
      Object.fromEntries(
        (display.data ?? []).map(
          (x: { offer_id: string; display_name: string; logo_path: string | null }) => [
            x.offer_id,
            { name: x.display_name, logo: x.logo_path },
          ],
        ),
      ),
    );
    setFailed(false);
  }, [requestId]);
  React.useEffect(() => {
    void load();
  }, [load]);
  const perform = async (kind: 'accepted' | 'declined' | 'completed' | 'cancelled', offerId?: string) => {
    if (!supabase || busy) return;
    setBusy(true);
    let error;
    if (kind === 'accepted' || kind === 'declined') {
      ({ error } = await supabase.rpc('usta_respond_to_offer', { p_offer_id: offerId, p_action: kind }));
    } else if (kind === 'cancelled') {
      ({ error } = await supabase.rpc('priskoci_cancel_request', { p_request_id: requestId }));
    } else {
      const result = await supabase
        .from('service_requests')
        .update({ status: 'completed' })
        .eq('id', requestId)
        .select('id')
        .maybeSingle();
      error = result.error ?? (!result.data ? new Error('No row updated') : null);
    }
    setBusy(false);
    if (error) {
      Alert.alert(t.error);
      return;
    }
    Alert.alert(t.success);
    onDone();
  };
  const confirm = (kind: 'accepted' | 'declined' | 'completed' | 'cancelled', id?: string) =>
    Alert.alert(t.confirm, '', [
      { text: t.no, style: 'cancel' },
      { text: t.yes, onPress: () => void perform(kind, id) },
    ]);
  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.container}>
      <Text style={s.heading}>{title}</Text>
      <Text style={s.label}>{t.offers}</Text>
      {failed ? (
        <Text>{t.error}</Text>
      ) : offers.length === 0 ? (
        <Text>{t.noOffers}</Text>
      ) : (
        offers.map((o) => {
          const limit = blocks.forOffer(o.id);
          const work = !limit ? sample(o.id) : undefined,
            logo = names[o.id]?.logo;
          const name = names[o.id]?.name ?? t.offer;
          return (
            <View style={[s.offerCard, { gap: 13, borderRadius: 19 }]} key={o.id}>
              <View style={k.row}>
                {logo ? (
                  <Image
                    source={{
                      uri: supabase?.storage.from('provider-logos').getPublicUrl(logo).data.publicUrl,
                    }}
                    style={{ width: 46, height: 46, borderRadius: 23 }}
                  />
                ) : (
                  <View
                    style={{
                      backgroundColor: '#e0ede6',
                      width: 44,
                      height: 44,
                      borderRadius: 22,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text style={k.label}>{name[0]}</Text>
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={k.label}>
                    {name}
                    {work?.verified ? ' ✓' : ''}
                  </Text>
                  <Text style={s.chipText}>
                    {work?.review_count
                      ? '★ ' + Number(work.rating).toFixed(1) + ' (' + work.review_count + ') · '
                      : ''}
                    {statusLabel(lang, o.status)}
                  </Text>
                </View>
                <View>
                  <Text style={k.heading}>{Number(o.price)} €</Text>
                  <Text style={s.chipText}>
                    {o.estimated_days} {t.days}
                  </Text>
                </View>
              </View>
              <Text style={k.body}>{o.message}</Text>
              {!!work?.photos?.length && <WorkStrip paths={work.photos} lang={lang} />}
              {limit && (
                <Text style={k.body}>
                  {limit.block_id ? blockText.blocked[lang] : blockText.unavailable[lang]}
                </Text>
              )}
              <View style={k.row}>
                <Pressable
                  onPress={() => message(o.id)}
                  style={[k.touch, { flex: 1, borderWidth: 1, borderColor: '#cbded2', borderRadius: 13 }]}
                >
                  <Text style={k.label}>{design.message[lang]}</Text>
                </Pressable>
                {blocks.ready && !limit && !blocks.busy && o.status === 'pending' && status === 'open' && (
                  <Pressable
                    disabled={busy}
                    onPress={() => confirm('accepted', o.id)}
                    style={[k.action, { flex: 1, minHeight: 46 }]}
                  >
                    <Text style={k.actionText}>{t.accept}</Text>
                  </Pressable>
                )}
              </View>
              <View style={[k.row, { justifyContent: 'space-between', flexWrap: 'wrap' }]}>
                <BlockControl blocks={blocks} name={name} offer={o.id} lang={lang} />
                {o.status === 'pending' && status === 'open' && (
                  <Pressable disabled={busy} onPress={() => confirm('declined', o.id)} style={k.touch}>
                    <Text style={{ color: '#93462b', fontWeight: '600' }}>{t.decline}</Text>
                  </Pressable>
                )}
              </View>
            </View>
          );
        })
      )}
      {status === 'in_progress' &&
        offers.some((o) => o.status === 'accepted') &&
        action(t.complete, () => confirm('completed'), busy)}
      {status === 'open' && action(t.cancelRequest, () => confirm('cancelled'), busy)}
      {action(t.back, onBack)}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  container: { paddingBottom: 28 },
  heading: { fontSize: 26, fontWeight: '800', color: '#173d31', marginBottom: 12 },
  label: { fontSize: 14, fontWeight: '600', color: '#234b3e', marginTop: 18, marginBottom: 8 },
  input: {
    minHeight: 50,
    borderWidth: 1,
    borderColor: '#cfe2d7',
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 14,
    color: '#173d31',
  },
  multi: { minHeight: 90, textAlignVertical: 'top', paddingTop: 12 },
  button: {
    backgroundColor: '#2e6150',
    minHeight: 50,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  buttonText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#cfe2d7',
    backgroundColor: '#fff',
  },
  chipActive: { backgroundColor: '#d9ebe1', borderColor: '#2e6150' },
  chipText: { color: '#234b3e', fontSize: 13 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  offerCard: {
    padding: 16,
    backgroundColor: '#fff',
    borderRadius: 12,
    marginVertical: 7,
    borderWidth: 1,
    borderColor: '#d9ebe1',
  },
});
