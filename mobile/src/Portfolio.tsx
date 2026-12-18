import React, { useState } from 'react';
import { View, Text, Image, Pressable, StyleSheet, Alert, ActivityIndicator, ScrollView } from 'react-native';
import * as Images from 'expo-image-picker';
import { File } from 'expo-file-system';
import { randomUUID } from 'expo-crypto';
import { copyUI as c } from '../../src/help/design';
import { usePortfolio, workLimit } from '../../src/help/portfolio';
import { supabase } from './supabase';
import { Icon, k, Sheet } from './Kit';
import { identifyDocument, documentLimit } from './verification';
import { text, type Language } from './translations';

export async function readPhoto(uri: string) {
  const file = new File(uri);
  if (!file.size || file.size > documentLimit) throw Error('Invalid image size');
  const bytes = await file.arrayBuffer();
  const type = identifyDocument(bytes);
  if (!type || type === 'application/pdf' || bytes.byteLength !== file.size) throw Error('Invalid image');
  return { bytes, type };
}

export function WorkStrip({
  paths,
  lang,
  remove,
}: {
  paths: string[];
  lang: Language;
  remove?: (path: string) => void;
}) {
  const [active, open] = useState('');
  const url = (path: string) => supabase?.storage.from('provider-logos').getPublicUrl(path).data.publicUrl;
  if (!paths.length) return null;
  return (
    <>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 9 }}>
        {paths.map((path, i) => (
          <Pressable
            key={path}
            accessibilityRole="button"
            accessibilityLabel={c.samples[lang] + ' ' + (i + 1)}
            onPress={() => open(path)}
          >
            <Image
              source={{ uri: url(path) }}
              style={{ width: 102, height: 105, borderRadius: 14, backgroundColor: '#e4ede6' }}
            />
          </Pressable>
        ))}
      </ScrollView>
      {!!active && (
        <Sheet title={c.samples[lang]} label={c.close[lang]} close={() => open('')}>
          <Image
            source={{ uri: url(active) }}
            resizeMode="contain"
            style={{ width: '100%', height: 320, flexShrink: 1 }}
          />
          {remove && (
            <Pressable
              style={k.touch}
              onPress={() =>
                Alert.alert(c.remove[lang], text(lang).confirm, [
                  { text: text(lang).no, style: 'cancel' },
                  {
                    text: text(lang).yes,
                    style: 'destructive',
                    onPress: () => {
                      remove(active);
                      open('');
                    },
                  },
                ])
              }
            >
              <Text style={[k.label, { color: '#a33a2f' }]}>{c.remove[lang]}</Text>
            </Pressable>
          )}
        </Sheet>
      )}
    </>
  );
}
export function Portfolio({ user, lang }: { user: string; lang: Language }) {
  const gallery = usePortfolio(supabase, user);
  const [picking, setPicking] = useState(false);
  async function pick() {
    if (picking || gallery.busy) return;
    setPicking(true);
    try {
      const result = await Images.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.88 });
      if (result.canceled) return;
      const { bytes, type } = await readPhoto(result.assets[0].uri);
      await gallery.add(bytes, type, randomUUID());
    } catch {
      Alert.alert(text(lang).error, 'JPG · PNG · WebP / 5 MB');
    } finally {
      setPicking(false);
    }
  }
  return (
    <View style={{ gap: 10, marginVertical: 12 }}>
      <View style={k.row}>
        <Text style={[k.heading, { flex: 1 }]}>
          {c.gallery[lang]} · {gallery.list.length}/{workLimit}
        </Text>
        {gallery.busy || picking ? (
          <ActivityIndicator />
        ) : (
          gallery.list.length < workLimit && (
            <Pressable
              accessibilityRole="button"
              style={[k.row, k.touch, { gap: 4 }]}
              onPress={() => void pick()}
            >
              <Icon name="plus" size={17} />
              <Text style={k.label}>{c.add[lang]}</Text>
            </Pressable>
          )
        )}
      </View>
      <WorkStrip
        paths={gallery.list}
        lang={lang}
        remove={gallery.busy ? undefined : (path) => void gallery.remove(path)}
      />
      <Text style={{ color: '#53695f', fontSize: 13, lineHeight: 19 }}>
        {c.caption[lang]} JPG · PNG · WebP / 5 MB
      </Text>
      {gallery.error && (
        <Pressable style={k.touch} onPress={() => void gallery.retry()}>
          <Text style={k.label}>{text(lang).error} ↻</Text>
        </Pressable>
      )}
    </View>
  );
}

export function SettingsGroup({
  title,
  icon,
  children,
}: {
  title: string;
  icon: React.ComponentProps<typeof Icon>['name'];
  children: React.ReactNode;
}) {
  const [open, set] = useState(false);
  return (
    <View style={styles.block}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => set(!open)}
        style={[k.row, { minHeight: 62 }]}
      >
        <View style={styles.icon}>
          <Icon name={icon} size={19} />
        </View>
        <Text style={[k.label, { flex: 1 }]}>{title}</Text>
        <View style={{ transform: [{ rotate: open ? '90deg' : '0deg' }] }}>
          <Icon name="right" size={18} />
        </View>
      </Pressable>
      {open && (
        <View style={{ borderTopWidth: 1, borderColor: '#e2eae5', paddingBottom: 12 }}>{children}</View>
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  block: {
    marginVertical: 4,
    borderRadius: 18,
    backgroundColor: 'white',
    borderColor: '#dfe8e3',
    borderWidth: 1,
    paddingHorizontal: 14,
  },
  icon: {
    width: 34,
    height: 34,
    backgroundColor: '#edf5ef',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 11,
  },
});
