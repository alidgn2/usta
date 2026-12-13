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
    setTotal(data.length);
    setAccepted(data.filter((row) => row.status === (role === 'customer' ? 'completed' : 'accepted')).length);
  }, [role, userId]);
  useEffect(() => {
    void load();
  }, [load]);
  const customer = role === 'customer';
  return (
    <ScrollView contentContainerStyle={s.container} showsVerticalScrollIndicator={false}>
      <Text style={s.title}>
        {t.welcome}, {name}
      </Text>
      {customer ? (
        <View style={s.feature}>
          <Image style={s.featurePhoto} source={serviceImages.painting} />
          <View style={{ padding: 18, gap: 12 }}>
            <Text style={[k.heading, { color: 'white', fontSize: 23 }]}>{copy[lang].choose}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => create('plumbing')}
              style={({ pressed }) => [k.row, s.cta, pressed && k.pressed]}
            >
              <Icon name="plus" size={18} />
              <Text style={k.label}>{text(lang).newRequest}</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <Pressable
          accessibilityRole="button"
          onPress={() => navigate('requests')}
          style={[k.action, { marginTop: 8 }]}
        >
          <Text style={k.actionText}>{t.viewRequests}</Text>
          <Icon name="arrow" color="white" />
        </Pressable>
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
                style={({ pressed }) => [{ width: 114 }, pressed && k.pressed]}
              >
                <Image source={serviceImages[key]} style={{ width: 114, height: 86, borderRadius: 16 }} />
                <Text style={[k.label, { fontSize: 13, marginTop: 8 }]}>{categoryLabel(lang, key)}</Text>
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
            <Text style={s.number}>{total ?? '…'}</Text>
            <Text style={s.subtitle}>{customer ? t.activeRequests : t.sentOffers}</Text>
          </View>
          <View style={s.stat}>
            <Text style={s.number}>{accepted ?? '…'}</Text>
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
  feature: { backgroundColor: '#214d3e', borderRadius: 22, overflow: 'hidden', marginTop: 6 },
  featurePhoto: { width: '100%', height: 140 },
  cta: {
    alignSelf: 'flex-start',
    backgroundColor: 'white',
    borderRadius: 14,
    paddingHorizontal: 16,
    minHeight: 46,
  },
  kicker: { color: '#568c74', fontSize: 12, fontWeight: '700', letterSpacing: 2, marginBottom: 8 },
  title: { color: '#173d31', fontSize: 27, fontWeight: '800', marginBottom: 10 },
  subtitle: { color: '#456557', fontSize: 14, lineHeight: 21 },
  stats: { flexDirection: 'row', gap: 10, marginTop: 20, marginBottom: 12 },
  stat: { flex: 1, backgroundColor: '#e5f0ea', borderRadius: 16, padding: 16, minHeight: 100 },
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
