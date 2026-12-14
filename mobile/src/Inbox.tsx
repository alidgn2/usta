import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { supabase } from './supabase';
import { k, type Role } from './Kit';
import { local } from '../../src/help/topics';
import type { Language } from './translations';

type Entry = {
  offer_id: string;
  panel: Role;
  preview: string | null;
  sent_at: string | null;
  unread: number;
};
export const unreadText = local('Nepročitano', 'Okunmamış', 'Unread', 'Непрочитанные');

export function useInbox(user: string | undefined) {
  const [snapshot, set] = useState<{ owner: string; rows: Record<string, Entry> }>({ owner: '', rows: {} });
  const seq = useRef(0);
  const refresh = useCallback(async () => {
    if (!user || !supabase || AppState.currentState !== 'active') return;
    const serial = ++seq.current;
    const { data, error } = await supabase.rpc('priskoci_mobile_inbox');
    if (error || serial !== seq.current) return;
    set({ owner: user, rows: Object.fromEntries((data as Entry[]).map((r) => [r.offer_id, r])) });
  }, [user]);
  useEffect(() => {
    if (!user) {
      set({ owner: '', rows: {} });
      return;
    }
    void refresh();
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh();
    });
    const timer = setInterval(refresh, 20000);
    return () => {
      seq.current++;
      clearInterval(timer);
      listener.remove();
    };
  }, [refresh, user]);
  const read = useCallback(
    async (offer: string, id: string) => {
      if (!user || !supabase || AppState.currentState !== 'active') return;
      const { error } = await supabase.rpc('priskoci_read_through', { p_offer: offer, p_message: id });
      if (!error) await refresh();
    },
    [user, refresh],
  );
  const rows = snapshot.owner === user ? snapshot.rows : {};
  const total = (panel: Role) =>
    Object.values(rows).reduce((n, row) => (row.panel === panel ? n + row.unread : n), 0);
  return { rows, total, refresh, read };
}
export function Badge({ value, small = false }: { value: number; small?: boolean }) {
  if (!value) return null;
  return (
    <View style={[s.badge, small && s.small]}>
      <Text style={s.count}>{value > 99 ? '99+' : value}</Text>
    </View>
  );
}
export function stamp(at: string, lang: Language, full = false) {
  const date = new Date(at);
  if (!full || date.toDateString() === new Date().toDateString())
    return [date.getHours(), date.getMinutes()].map((n) => String(n).padStart(2, '0')).join(':');
  return date.toLocaleDateString(lang === 'cnr' ? 'sr-Latn-ME' : lang, { day: 'numeric', month: 'short' });
}
export function ChatRow({
  name,
  title,
  logo,
  info,
  lang,
  open,
}: {
  name: string;
  title: string;
  logo?: string;
  info?: Entry;
  lang: Language;
  open: () => void;
}) {
  const n = info?.unread ?? 0;
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((x) => x[0])
    .join('')
    .toUpperCase();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name + ', ' + title + (n ? ', ' + unreadText[lang] + ' ' + n : '')}
      onPress={open}
      style={({ pressed }) => [s.card, !!n && s.newCard, pressed && k.pressed]}
    >
      {logo ? (
        <Image source={{ uri: logo }} style={s.face} />
      ) : (
        <View style={[s.face, { backgroundColor: n ? '#245443' : '#f4eadb' }]}>
          <Text style={{ color: n ? 'white' : '#884628', fontSize: 17, fontWeight: '800' }}>{initials}</Text>
        </View>
      )}
      <View style={{ flex: 1, gap: 3 }}>
        <View style={k.row}>
          <Text numberOfLines={1} style={[s.name, { flex: 1 }]}>
            {name}
          </Text>
          {info?.sent_at && <Text style={s.time}>{stamp(info.sent_at, lang, true)}</Text>}
        </View>
        <View style={k.row}>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={s.job} numberOfLines={1}>
              {title}
            </Text>
            {!!info?.preview && (
              <Text style={[s.preview, !!n && s.newText]} numberOfLines={1}>
                {info.preview}
              </Text>
            )}
          </View>
          <Badge value={n} />
        </View>
      </View>
    </Pressable>
  );
}
const s = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#e3ebe6',
    borderRadius: 21,
    padding: 14,
    marginBottom: 10,
  },
  newCard: { backgroundColor: '#e4f2ea', borderColor: '#badcc9' },
  face: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  name: { fontWeight: '800', color: '#15392d', fontSize: 17 },
  time: { fontSize: 12, color: '#4e6d5e', fontWeight: '600' },
  job: { fontSize: 12, color: '#34674f', fontWeight: '600' },
  preview: { fontSize: 14, color: '#5a7065' },
  newText: { fontWeight: '700', color: '#132e26' },
  badge: {
    borderRadius: 15,
    minWidth: 24,
    minHeight: 24,
    paddingHorizontal: 6,
    backgroundColor: '#aa4627',
    alignItems: 'center',
    justifyContent: 'center',
  },
  small: {
    position: 'absolute',
    top: -6,
    right: -14,
    minWidth: 19,
    minHeight: 19,
    paddingHorizontal: 4,
    borderWidth: 1,
    borderColor: 'white',
  },
  count: { color: 'white', fontSize: 11, fontWeight: '800' },
});
