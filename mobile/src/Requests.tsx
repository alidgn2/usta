import { copyUI as design } from '../../src/help/design';
import { OfferPlans } from './OfferPlans';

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
  message: (id: string) => void;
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
  message,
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
  const [filters, expand] = useState(false);
  const [rows, setRows] = useState<Job[]>([]);
  const [offered, setOffered] = useState(new Set<string>());
  const [detail, showDetail] = useState<Job | null>(null);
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
  const [step, setStep] = useState(0);
  const back = useCallback(() => {
    setStep(0);
    showDetail(null);
    setCreating(false);
    setSelected(null);
    onCreated();
  }, [onCreated]);
  useEffect(() => {
    if (!selected && !creating && !detail) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (creating && step > 0) setStep(step - 1);
      else if (detail && selected) setSelected(null);
      else back();
      return true;
    });
    return () => sub.remove();
  }, [selected, creating, back, detail, step]);
  const done = () => {
    back();
    setFilter('');
    setQuery('');
    void load();
  };
  if (creating)
    return (
      <RequestForm
        step={step}
        setStep={setStep}
        lang={lang}
        userId={userId}
        initialCategory={startCategory}
        onBack={back}
        onDone={done}
      />
    );
  if (selected)
    return role === 'provider' ? (
      <OfferForm
        lang={lang}
        userId={userId}
        requestId={selected.id}
        title={selected.title}
        onBack={() => (detail ? setSelected(null) : back())}
        onDone={done}
      />
    ) : (
      <RequestDetail
        message={message}
        lang={lang}
        requestId={selected.id}
        title={selected.title}
        status={selected.status}
        onBack={back}
        onDone={done}
      />
    );

  if (detail)
    return (
      <ScrollView contentContainerStyle={{ paddingBottom: 18 }}>
        <Pressable style={[k.touch, { alignSelf: 'flex-start' }]} onPress={back}>
          <Text style={k.label}>‹ {t.back}</Text>
        </Pressable>
        <JobCard
          item={detail}
          expanded
          lang={lang}
          role={role}
          sent={offered.has(detail.id)}
          open={() => (offered.has(detail.id) ? onOffers() : setSelected(detail))}
        />
      </ScrollView>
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
          {byCategory ? design.jobs[lang] : title}
          {!incomplete && !loading && !error && (
            <Text style={{ color: '#567466', fontSize: 16 }}> · {visible.length}</Text>
          )}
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
              <View style={[k.row, { marginBottom: 10 }]}>
                <View style={[k.search, { flex: 1 }]}>
                  <Icon name="search" size={19} />
                  <TextInput
                    style={k.field}
                    placeholder={design.search[lang]}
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
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: filters }}
                  style={[
                    k.touch,
                    {
                      paddingHorizontal: 13,
                      borderRadius: 14,
                      backgroundColor: filter ? '#e1ede5' : 'white',
                      borderWidth: 1,
                      borderColor: '#d6e3da',
                    },
                  ]}
                  onPress={() => expand(!filters)}
                >
                  <Text style={k.label}>
                    {design.filter[lang]}
                    {filter ? ' · 1' : ''}
                  </Text>
                </Pressable>
              </View>
              {filters && (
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
                          {!key
                            ? ui.all[lang]
                            : byCategory
                              ? categoryLabel(lang, key)
                              : statusLabel(lang, key)}
                        </Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                </View>
              )}
            </>
          )}
          <FlatList
            data={visible}
            showsVerticalScrollIndicator={false}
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
                open={() => (byCategory ? showDetail(item) : setSelected(item))}
              />
            )}
          />
        </>
      )}
    </View>
  );
}

function JobCard({
  expanded = false,
  item,
  lang,
  role,
  sent,
  open,
}: {
  item: Job;
  expanded?: boolean;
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
  const cover = photos.length ? { uri: photos[0] } : serviceImages[item.category];
  const meta = [cityLabel(item.city), item.preferred_date?.split('-').reverse().join('.')]
    .filter(Boolean)
    .join(' · ');
  if (!expanded)
    return (
      <Pressable
        accessibilityRole="button"
        onPress={open}
        style={({ pressed }) => [s.card, k.row, { gap: 14, padding: 12 }, pressed && k.pressed]}
      >
        <Image source={cover} style={{ width: '27%', height: 110, borderRadius: 13 }} />
        <View style={{ flex: 1, gap: 5 }}>
          <View style={[k.row, { justifyContent: 'space-between' }]}>
            <Text style={{ flex: 1, color: '#50685d', fontSize: 13 }}>
              {categoryLabel(lang, item.category)}
            </Text>
            <Icon name="right" size={16} />
          </View>
          <Text numberOfLines={2} style={[k.heading, { fontSize: 17 }]}>
            {item.title}
          </Text>
          <Text style={{ fontSize: 13, color: '#546d61' }}>{meta}</Text>
          <View style={[k.row, { flexWrap: 'wrap', gap: 5 }]}>
            {item.budget != null && <Text style={k.heading}>{Number(item.budget)} €</Text>}
            {(sent || role === 'customer') && (
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '600',
                  color: '#265640',
                  backgroundColor: '#e7f2eb',
                  padding: 5,
                  borderRadius: 8,
                }}
              >
                {sent ? copy[lang].sent : statusLabel(lang, item.status)}
              </Text>
            )}
          </View>
        </View>
      </Pressable>
    );
  return (
    <View style={s.card}>
      <Image source={cover} style={{ width: '100%', height: 215, borderRadius: 16, marginBottom: 14 }} />
      <View style={k.row}>
        <Text style={[k.label, { flex: 1 }]}>{categoryLabel(lang, item.category)}</Text>
        {item.budget != null && <Text style={k.heading}>{Number(item.budget)} €</Text>}
      </View>
      <Text style={[k.heading, { marginVertical: 10, fontSize: 23 }]}>{item.title}</Text>
      <View style={k.row}>
        <Icon name="city" size={16} />
        <Text style={k.body}>{meta}</Text>
      </View>
      <Text selectable style={[k.body, { marginVertical: 12 }]}>
        {item.description}
      </Text>
      {photos.slice(1).map((uri) => (
        <Image
          key={uri}
          source={{ uri }}
          resizeMode="contain"
          style={{ width: '100%', height: 200, borderRadius: 12, marginVertical: 4 }}
        />
      ))}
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
        style={({ pressed }) => [k.action, { marginTop: 15 }, pressed && k.pressed]}
      >
        <Text style={k.actionText}>
          {role === 'customer' ? t.offers : sent ? menuText[lang].myOffers : t.offer}
        </Text>
        <Icon name="arrow" color="white" size={20} />
      </Pressable>
    </View>
  );
}
const s = StyleSheet.create({
  title: { fontSize: 26, fontWeight: '800', letterSpacing: -0.8, color: '#173d31' },
  card: {
    padding: 17,
    borderRadius: 18,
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
