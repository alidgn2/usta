import { OfferPlans } from './OfferPlans';
import { useOfferTerms } from '../../src/help/useOfferTerms';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  FlatList,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ui } from '../../src/help/topics';
import { OfferForm, RequestDetail, RequestForm } from './Forms';
import { copy, Icon, k, serviceImages, type Role } from './Kit';
import { categoryLabel, cityLabel, menuText, statusLabel, text, type Language } from './translations';
import { supabase } from './supabase';

type Job = {
  id: string;
  title: string;
  description: string;
  city: string;
  category: string;
  status: string;
  budget: number | null;
  contact_phone: string | null;
  photo_urls: string[] | null;
  preferred_date: string | null;
};
type Props = {
  lang: Language;
  userId: string;
  role: Role;
  title: string;
  empty: string;
  retry: string;
  startCategory?: string;
  onProfile: () => void;
  onOffers: () => void;
  onCreated: () => void;
};

export function Requests({
  lang,
  userId,
  role,
  title,
  empty,
  retry,
  startCategory,
  onProfile,
  onOffers,
  onCreated,
}: Props) {
  const t = text(lang),
    labels = copy[lang];
  const terms = useOfferTerms();
  const [rows, setRows] = useState<Job[]>([]);
  const [offered, setOffered] = useState(new Set<string>());
  const [selected, setSelected] = useState<Job | null>(null);
  const [creating, setCreating] = useState(role === 'customer' && !!startCategory);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [incomplete, setIncomplete] = useState(false);
  const [filter, setFilter] = useState('');
  const [query, setQuery] = useState('');
  const revision = useRef(0);

  const load = useCallback(async () => {
    const client = supabase;
    if (!client) return;
    const current = ++revision.current;
    setLoading(true);
    try {
      let jobs = client
        .from('service_requests')
        .select('id,title,description,city,category,status,budget,contact_phone,photo_urls,preferred_date')
        .order('created_at', { ascending: false });
      if (role === 'customer') jobs = jobs.eq('customer_id', userId);
      else {
        const { data, error } = await client
          .from('provider_profiles')
          .select('categories,coverage_areas')
          .eq('user_id', userId)
          .maybeSingle();
        if (current !== revision.current) return;
        if (error) throw error;
        if (!data?.categories?.length || !data?.coverage_areas?.length) {
          setIncomplete(true);
          setRows([]);
          setError(false);
          return;
        }
        setIncomplete(false);
        jobs = jobs
          .eq('status', 'open')
          .neq('customer_id', userId)
          .in('category', data.categories)
          .in('city', data.coverage_areas);
      }
      const { data, error } = await jobs;
      if (current !== revision.current) return;
      if (error) throw error;
      const items = (data ?? []) as Job[];
      const seen = new Set<string>();
      if (role === 'provider') {
        for (let i = 0; i < items.length; i += 80) {
          const offers = await client
            .from('offers')
            .select('request_id')
            .eq('provider_id', userId)
            .in(
              'request_id',
              items.slice(i, i + 80).map((row) => row.id),
            );
          if (current !== revision.current) return;
          if (offers.error) throw offers.error;
          offers.data.forEach((row) => seen.add(row.request_id));
        }
      }
      setOffered(seen);
      setRows(items);
      setError(false);
    } catch {
      if (current === revision.current) setError(true);
    } finally {
      if (current === revision.current) setLoading(false);
    }
  }, [role, userId]);

  useEffect(() => {
    void load();
    return () => {
      revision.current++;
    };
  }, [load]);
  const back = useCallback(() => {
    setCreating(false);
    setSelected(null);
    onCreated();
  }, [onCreated]);
  useEffect(() => {
    if (!selected && !creating) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      back();
      return true;
    });
    return () => sub.remove();
  }, [selected, creating, back]);
  const done = () => {
    back();
    setFilter('');
    setQuery('');
    void load();
  };
  if (creating)
    return (
      <RequestForm lang={lang} userId={userId} initialCategory={startCategory} onBack={back} onDone={done} />
    );
  if (selected)
    return role === 'provider' ? (
      <OfferForm
        lang={lang}
        userId={userId}
        requestId={selected.id}
        title={selected.title}
        onBack={back}
        onDone={done}
      />
    ) : (
      <RequestDetail
        lang={lang}
        requestId={selected.id}
        title={selected.title}
        status={selected.status}
        onBack={back}
        onDone={done}
      />
    );

  const byCategory = role === 'provider';
  const value = (job: Job) => (byCategory ? job.category : job.status);
  const options = [...new Set(rows.map(value))];
  const fold = (s: string) =>
    s
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/ı/g, 'i');
  const words = fold(query).trim().split(/\s+/);
  const visible = rows.filter((job) => {
    if (filter && filter !== value(job)) return false;
    const haystack = fold(
      [job.title, job.description, cityLabel(job.city), categoryLabel(lang, job.category)].join(' '),
    );
    return words.every((word) => haystack.includes(word));
  });
  return (
    <View style={{ flex: 1 }}>
      <View style={[k.row, { marginBottom: 14 }]}>
        <Text accessibilityRole="header" style={[s.title, { flex: 1 }]}>
          {title}
        </Text>
        {role === 'customer' && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.newRequest}
            style={[k.action, { minHeight: 46, paddingHorizontal: 14 }]}
            onPress={() => setCreating(true)}
          >
            <Icon name="plus" color="white" size={18} />
            <Text style={k.actionText}>{t.newRequest}</Text>
          </Pressable>
        )}
      </View>
      {loading && !rows.length ? (
        <ActivityIndicator color="#285647" />
      ) : error || incomplete ? (
        <ScrollView>
          {byCategory && <OfferPlans lang={lang} compact />}
          <View style={s.card}>
            <Text style={k.body}>{error ? t.error : t.fullProfile}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={error ? () => void load() : onProfile}
              style={[k.action, { marginTop: 16 }]}
            >
              <Text style={k.actionText}>{error ? retry : t.profile}</Text>
            </Pressable>
          </View>
        </ScrollView>
      ) : (
        <>
          {!!rows.length && (
            <>
              <View style={k.search}>
                <Icon name="search" size={19} />
                <TextInput
                  style={k.field}
                  placeholder={labels.search}
                  accessibilityLabel={labels.search}
                  value={query}
                  onChangeText={setQuery}
                />
                {!!query && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={labels.clear}
                    style={k.touch}
                    onPress={() => setQuery('')}
                  >
                    <Icon name="close" size={18} />
                  </Pressable>
                )}
              </View>
              <View>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 8, paddingVertical: 12 }}
                >
                  {['', ...options].map((key) => (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ selected: key === filter }}
                      key={key}
                      onPress={() => setFilter(key)}
                      style={[k.chip, key === filter && k.active]}
                    >
                      <Text style={[k.label, key === filter && { color: 'white' }]}>
                        {!key ? ui.all[lang] : byCategory ? categoryLabel(lang, key) : statusLabel(lang, key)}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            </>
          )}
          <FlatList
            data={visible}
            ListHeaderComponent={byCategory && terms.launch ? <OfferPlans lang={lang} compact /> : undefined}
            refreshing={loading}
            onRefresh={() => void load()}
            keyExtractor={(item) => item.id}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              <View style={s.card}>
                <Text style={k.body}>{rows.length ? labels.noMatches : empty}</Text>
                {!!rows.length && (
                  <Pressable
                    accessibilityRole="button"
                    style={k.touch}
                    onPress={() => {
                      setQuery('');
                      setFilter('');
                    }}
                  >
                    <Text style={k.label}>{labels.clear}</Text>
                  </Pressable>
                )}
              </View>
            }
            renderItem={({ item }) => (
              <JobCard
                item={item}
                lang={lang}
                role={role}
                sent={offered.has(item.id)}
                open={() => (offered.has(item.id) ? onOffers() : setSelected(item))}
              />
            )}
          />
        </>
      )}
    </View>
  );
}

function JobCard({
  item,
  lang,
  role,
  sent,
  open,
}: {
  item: Job;
  lang: Language;
  role: Role;
  sent: boolean;
  open: () => void;
}) {
  const [photos, setPhotos] = useState<string[]>([]);
  const t = text(lang);
  useEffect(() => {
    let active = true;
    setPhotos([]);
    if (!supabase || !item.photo_urls?.length) return;
    supabase.storage
      .from('request-photos')
      .createSignedUrls(item.photo_urls, 3600)
      .then(({ data }) => {
        if (active) setPhotos((data ?? []).flatMap((photo) => (photo.signedUrl ? [photo.signedUrl] : [])));
      });
    return () => {
      active = false;
    };
  }, [item.id, item.photo_urls]);
  const phone = item.contact_phone?.replace(/[^+0-9]/g, '');
  return (
    <View style={s.card}>
      <View style={k.row}>
        <Image source={serviceImages[item.category]} style={{ width: 62, height: 68, borderRadius: 18 }} />
        <View style={{ flex: 1 }}>
          <Text style={[k.label, { fontSize: 13 }]}>{categoryLabel(lang, item.category)}</Text>
          <Text style={k.heading}>{item.title}</Text>
        </View>
        {item.budget != null && (
          <Text
            style={[
              k.label,
              {
                maxWidth: '34%',
                backgroundColor: '#f5e8d8',
                color: '#854827',
                paddingVertical: 6,
                paddingHorizontal: 9,
                borderRadius: 12,
                overflow: 'hidden',
              },
            ]}
          >
            €{Number(item.budget).toFixed(2)}
          </Text>
        )}
      </View>
      <View style={[k.row, { gap: 5, marginTop: 12 }]}>
        <Icon name="city" size={15} />
        <Text style={[k.body, { fontSize: 13, flex: 1 }]}>
          {[
            cityLabel(item.city),
            item.preferred_date?.split('-').reverse().join('.'),
            sent ? copy[lang].sent : statusLabel(lang, item.status),
          ]
            .filter(Boolean)
            .join('  ·  ')}
        </Text>
      </View>
      <Text selectable style={[k.body, { marginTop: 9 }]}>
        {item.description}
      </Text>
      {!!photos.length && (
        <ScrollView horizontal contentContainerStyle={{ gap: 8, paddingTop: 12 }}>
          {photos.map((uri) => (
            <Image key={uri} source={{ uri }} style={{ width: 105, height: 105, borderRadius: 12 }} />
          ))}
        </ScrollView>
      )}
      {phone && (
        <Pressable
          accessibilityRole="link"
          style={[k.touch, { alignItems: 'flex-start' }]}
          onPress={() => void Linking.openURL('tel:' + phone)}
        >
          <Text style={k.label}>
            {t.phone} · {item.contact_phone}
          </Text>
        </Pressable>
      )}
      <Pressable
        accessibilityRole="button"
        onPress={open}
        style={({ pressed }) => [k.line, { marginTop: 15, paddingBottom: 2 }, pressed && k.pressed]}
      >
        <Text style={k.label}>
          {role === 'customer' ? t.offers : sent ? menuText[lang].myOffers : t.offer}
        </Text>
        <Icon name="arrow" size={20} />
      </Pressable>
    </View>
  );
}
const s = StyleSheet.create({
  title: { fontSize: 26, fontWeight: '800', letterSpacing: -0.8, color: '#173d31' },
  card: {
    padding: 17,
    borderRadius: 24,
    shadowColor: '#1e4d3e',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 7,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#dceae3',
    backgroundColor: 'white',
    marginHorizontal: 2,
    marginTop: 3,
    marginBottom: 14,
  },
});
