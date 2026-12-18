import { copyUI as design } from '../../src/help/design';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { supabase } from './supabase';
import { Icon, k, serviceImages, copy } from './Kit';
import { categoryLabel, categories, text, menuText, statusLabel, type Language } from './translations';

type Offer = { id: string; request_id: string; price: number; status: string; message: string };
type Destination = 'requests' | 'offers' | 'messages' | 'profile';

export function Overview({
  userId,
  name,
  role,
  lang,
  navigate,
  create,
}: {
  create: (category: string) => void;
  userId: string;
  name: string;
  role: 'customer' | 'provider';
  lang: Language;
  navigate: (destination: Destination) => void;
}) {
  const t = menuText[lang];
  const [recent, showRecent] = useState<
    Array<{ id: string; title: string; category: string; status: string; offers: { count: number }[] }>
  >([]);
  const [total, setTotal] = useState<number | null>(null);
  const [accepted, setAccepted] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const load = useCallback(async () => {
    if (!supabase) return;
    const query =
      role === 'customer'
        ? supabase.from('service_requests').select('id,status').eq('customer_id', userId)
        : supabase.from('offers').select('id,status').eq('provider_id', userId);
    const { data, error } = await query;
    if (error) {
      setFailed(true);
      return;
    }
    setFailed(false);
    setTotal(
      role === 'customer'
        ? data.filter((row) => row.status === 'open' || row.status === 'in_progress').length
        : data.length,
    );
    setAccepted(data.filter((row) => row.status === (role === 'customer' ? 'completed' : 'accepted')).length);
  }, [role, userId]);
  useEffect(() => {
    void load();
  }, [load]);
  useEffect(() => {
    let live = true;
    if (role === 'customer' && supabase)
      void supabase
        .from('service_requests')
        .select('id,title,category,status,offers(count)')
        .eq('customer_id', userId)
        .order('created_at', { ascending: false })
        .limit(3)
        .then(({ data }) => {
          if (live && data) showRecent(data);
        });
    return () => {
      live = false;
    };
  }, [userId, role]);
  const customer = role === 'customer';
  const count = recent.some((x) => x.status === 'open' && (x.offers?.[0]?.count ?? 0) > 0);
  return (
    <ScrollView contentContainerStyle={s.container} showsVerticalScrollIndicator={false}>
      <Text style={s.title}>
        {t.welcome}, {name}
      </Text>
      {customer ? (
        <View style={s.feature}>
          <Image style={s.featurePhoto} source={serviceImages.painting} />
          <View
            style={{
              flex: 1,
              paddingLeft: 18,
              paddingRight: 8,
              paddingVertical: 22,
              gap: 18,
              justifyContent: 'center',
            }}
          >
            <Text
              style={[k.heading, { color: '#193f33', fontSize: 22, letterSpacing: -0.65, lineHeight: 27 }]}
            >
              {count ? text(lang).offers : copy[lang].choose}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => (count ? navigate('requests') : create('plumbing'))}
              style={({ pressed }) => [k.row, s.cta, pressed && k.pressed]}
            >
              <Icon name={count ? 'arrow' : 'plus'} color="white" size={18} />
              <Text style={[k.actionText, { flexShrink: 1 }]}>
                {count ? t.viewRequests : text(lang).newRequest}
              </Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <Pressable
          accessibilityRole="button"
          onPress={() => navigate('requests')}
          style={[
            k.action,
            {
              marginTop: 8,
              borderRadius: 22,
              overflow: 'hidden',
              justifyContent: 'space-between',
              paddingRight: 18,
            },
          ]}
        >
          <Image
            source={serviceImages.carpentry}
            style={{ width: 98, height: 105, borderTopRightRadius: 50, borderBottomRightRadius: 50 }}
          />
          <Text style={[k.actionText, { flex: 1 }]}>{t.viewRequests}</Text>
          <Icon name="arrow" color="white" />
        </Pressable>
      )}
      {customer && recent.length > 0 && (
        <View style={[s.card, { marginTop: 16 }]}>
          <Text style={[k.heading, { marginBottom: 9 }]}>{design.recent[lang]}</Text>
          {recent.map((job) => (
            <Pressable key={job.id} style={k.line} onPress={() => navigate('requests')}>
              <Image
                style={{ width: 52, height: 52, borderRadius: 12 }}
                source={serviceImages[job.category]}
              />
              <View style={{ flex: 1 }}>
                <Text style={k.label} numberOfLines={2}>
                  {job.title}
                </Text>
                <Text style={s.subtitle}>
                  {statusLabel(lang, job.status)} · {text(lang).offers} {job.offers?.[0]?.count ?? 0}
                </Text>
              </View>
              <Icon name="right" size={17} />
            </Pressable>
          ))}
        </View>
      )}
      {customer && (
        <>
          <Text style={[k.heading, { marginTop: 22, marginBottom: 12 }]}>{text(lang).services}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
            {categories.map((key) => (
              <Pressable
                key={key}
                accessibilityRole="button"
                onPress={() => create(key)}
                style={({ pressed }) => [
                  {
                    width: 116,
                    padding: 5,
                    paddingBottom: 12,
                    backgroundColor: 'white',
                    borderWidth: 1,
                    borderColor: '#e2eae4',
                    borderRadius: 21,
                  },
                  pressed && k.pressed,
                ]}
              >
                <Image source={serviceImages[key]} style={{ width: 104, height: 90, borderRadius: 16 }} />
                <Text style={[k.label, { fontSize: 13, marginTop: 9, textAlign: 'center' }]}>
                  {categoryLabel(lang, key)}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </>
      )}
      {failed ? (
        <Pressable accessibilityRole="button" onPress={() => void load()} style={k.touch}>
          <Text style={s.subtitle}>{text(lang).error} ↻</Text>
        </Pressable>
      ) : (
        <Pressable
          accessibilityRole="button"
          onPress={() => navigate(customer ? 'requests' : 'offers')}
          style={({ pressed }) => [s.stats, pressed && k.pressed]}
        >
          <View style={s.stat}>
            <Icon name={customer ? 'requests' : 'offers'} size={19} />
            <Text style={s.number}>{total ?? '…'}</Text>
            <Text style={s.subtitle}>{customer ? t.activeRequests : t.sentOffers}</Text>
          </View>
          <View style={[s.stat, { backgroundColor: '#f5e9d9' }]}>
            <Icon name="check" size={19} color="#99512b" />
            <Text style={[s.number, { color: '#784526' }]}>{accepted ?? '…'}</Text>
            <Text style={s.subtitle}>{customer ? t.completed : t.acceptedOffers}</Text>
          </View>
        </Pressable>
      )}
      {(['messages', 'profile'] as const).map((key) => (
        <Pressable key={key} style={k.line} accessibilityRole="button" onPress={() => navigate(key)}>
          <Icon name={key} />
          <Text style={[k.label, { flex: 1 }]}>{key === 'messages' ? t.viewMessages : t.openProfile}</Text>
          <Icon name="right" size={17} />
        </Pressable>
      ))}
    </ScrollView>
  );
}

export function SentOffers({ userId, lang }: { userId: string; lang: Language }) {
  const t = menuText[lang];
  const [offers, setOffers] = useState<Offer[]>([]);
  const [titles, setTitles] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const load = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase
      .from('offers')
      .select('id,request_id,price,status,message')
      .eq('provider_id', userId)
      .order('created_at', { ascending: false });
    if (error) {
      setFailed(true);
      setLoading(false);
      return;
    }
    const records = (data ?? []) as Offer[];
    const ids = [...new Set(records.map((x) => x.request_id))];
    if (ids.length) {
      const requests = await supabase.from('service_requests').select('id,title').in('id', ids);
      if (requests.error) {
        setFailed(true);
        setLoading(false);
        return;
      }
      setTitles(Object.fromEntries((requests.data ?? []).map((x) => [x.id, x.title])));
    }
    setOffers(records);
    setFailed(false);
    setLoading(false);
  }, [userId]);
  useEffect(() => {
    void load();
  }, [load]);
  return (
    <ScrollView contentContainerStyle={s.container}>
      <Text style={s.title}>{t.myOffers}</Text>
      {loading ? (
        <ActivityIndicator color="#2e6150" />
      ) : failed ? (
        <Pressable onPress={() => void load()}>
          <Text style={s.subtitle}>↻</Text>
        </Pressable>
      ) : offers.length === 0 ? (
        <Text style={s.subtitle}>{t.noOffers}</Text>
      ) : (
        offers.map((offer) => (
          <View style={s.card} key={offer.id}>
            <Text style={s.cardTitle}>{titles[offer.request_id] ?? t.myOffers}</Text>
            <Text style={s.subtitle}>{statusLabel(lang, offer.status)}</Text>
            <Text style={s.message}>{offer.message}</Text>
            <Text style={s.amount}>€{Number(offer.price).toFixed(2)}</Text>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { paddingBottom: 24 },
  feature: {
    flexDirection: 'row-reverse',
    backgroundColor: '#e4efe7',
    borderRadius: 20,
    overflow: 'hidden',
    marginTop: 6,
  },
  featurePhoto: {
    width: '37%',
    minHeight: 174,
    height: '100%',
    borderTopLeftRadius: 20,
    borderBottomLeftRadius: 20,
  },
  cta: {
    alignSelf: 'flex-start',
    backgroundColor: '#245744',
    borderRadius: 13,
    paddingHorizontal: 13,
    minHeight: 46,
  },
  kicker: { color: '#568c74', fontSize: 12, fontWeight: '700', letterSpacing: 2, marginBottom: 8 },
  title: { color: '#173d31', fontSize: 27, fontWeight: '800', marginBottom: 10 },
  subtitle: { color: '#456557', fontSize: 14, lineHeight: 21 },
  stats: { flexDirection: 'row', gap: 10, marginTop: 20, marginBottom: 12 },
  stat: { gap: 4, flex: 1, backgroundColor: '#dfefe5', borderRadius: 22, padding: 16, minHeight: 100 },
  number: { fontSize: 28, fontWeight: '800', color: '#173d31' },
  card: {
    padding: 16,
    marginVertical: 6,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e0ede6',
    borderRadius: 16,
  },
  cardTitle: { fontWeight: '700', fontSize: 16, color: '#173d31' },
  action: { minHeight: 46, justifyContent: 'center' },
  actionText: { fontWeight: '700', color: '#2e6150', fontSize: 14 },
  amount: { fontWeight: '700', fontSize: 17, color: '#2e6150', marginTop: 10 },
  message: { color: '#234b3e', fontSize: 14, marginTop: 8 },
});
