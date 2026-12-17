import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Picker from 'expo-document-picker';
import * as Images from 'expo-image-picker';
import { File, Paths } from 'expo-file-system';
import { randomUUID } from 'expo-crypto';
import { titles } from '../../src/help/topics';
import { supabase } from './supabase';
import { k } from './Kit';
import { verificationText as c } from './verificationText';
import { canSubmit, documentLimit, documentTypes, identifyDocument, submitDocument, type DocumentFile, type Verification } from './verification';
import type { Language } from './translations';

type Status = Verification | 'missing' | 'loading' | 'error';

export function ProviderVerification({ user, lang, privacy }: {
  user: string; lang: Language; privacy: () => void;
}) {
  const [status, setStatus] = useState<Status>('loading');
  const [selected, select] = useState<DocumentFile>();
  const [error, fail] = useState<'invalid' | 'failed'>();
  const [busy, wait] = useState(false);
  const locked = useRef(false);
  const epoch = useRef(0);

  const refresh = useCallback(async () => {
    if (!supabase) return;
    const id = ++epoch.current;
    const { data, error } = await supabase.from('provider_profiles').select('verification').eq('user_id', user).maybeSingle();
    if (epoch.current !== id) return;
    if (error) { setStatus(s => s === 'loading' ? 'error' : s); return; }
    const next: Status = data?.verification ?? 'missing';
    setStatus(next);
    if (!canSubmit(next)) select(undefined);
  }, [user]);

  useEffect(() => {
    const current = epoch;
    void refresh();
    const reload = () => { if (!locked.current && AppState.currentState === 'active') void refresh(); };
    const timer = setInterval(reload, 20000);
    const listener = AppState.addEventListener('change', state => { if (state === 'active' && !locked.current) void refresh(); });
    return () => { current.current++; clearInterval(timer); listener.remove(); };
  }, [refresh]);

  const pick = async (gallery: boolean) => {
    if (locked.current || !canSubmit(status)) return;
    locked.current = true;
    wait(true); fail(undefined);
    let copy: File | undefined;
    try {
      const result = gallery
        ? await Images.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: false, quality: 1 })
        : await Picker.getDocumentAsync({ multiple: false, copyToCacheDirectory: true, type: Object.keys(documentTypes) });
      if (result.canceled || !result.assets[0]) return;
      const asset = result.assets[0];
      const file = new File(asset.uri);
      if (!gallery && file.uri.startsWith(Paths.cache.uri.replace(/\/?$/, '/') + 'DocumentPicker/')) copy = file;
      if (!file.size || file.size > documentLimit) { fail('invalid'); return; }
      // ImagePicker uses scoped cache paths, while DocumentPicker in Expo Go
      // may return a readable URI outside the FileSystem sandbox.
      const bytes = gallery ? await file.arrayBuffer() : await (await fetch(asset.uri)).arrayBuffer();
      if (bytes.byteLength !== file.size) throw Error('Incomplete file read');
      const mime = identifyDocument(bytes);
      if (!mime || (gallery && mime === 'application/pdf')) { fail('invalid'); return; }
      const name = ('name' in asset ? asset.name : asset.fileName) || 'PRISKOČI.' + documentTypes[mime];
      select({ bytes, mime, name });
    } catch { fail('failed'); }
    finally {
      // Only the picker-created cache copy is disposable. Never modify the original.
      try { if (copy?.exists) copy.delete(); } catch { /* cache cleared by OS */ }
      locked.current = false; wait(false);
    }
  };

  const submit = async () => {
    if (!supabase || !selected || locked.current || !canSubmit(status)) return;
    const client = supabase;
    locked.current = true;
    epoch.current++;
    wait(true); fail(undefined);
    try {
      const path = user + '/' + randomUUID() + '.' + documentTypes[selected.mime];
      const bucket = client.storage.from('verification-documents');
      await submitDocument(selected, path, {
        async upload(key, file) {
          const result = await bucket.upload(key, file.bytes, { contentType: file.mime, upsert: false });
          if (result.error) throw result.error;
        },
        async register(key) {
          const result = await client.rpc('usta_submit_verification', { p_path: key });
          if (result.error) throw result.error;
        },
        async remove(key) { await bucket.remove([key]); },
      });
      select(undefined); setStatus('pending');
    } catch { fail('failed'); await refresh(); }
    finally { locked.current = false; wait(false); }
  };

  return <View style={s.card}>
    <Text style={k.heading}>{c.title[lang]}</Text>
    {status === 'loading' ? <ActivityIndicator color="#245443"/> :
      status === 'error' ? <Pressable accessibilityRole="button" style={k.touch} onPress={() => { setStatus('loading'); void refresh(); }}>
        <Text style={k.label}>{c.failed[lang]}</Text>
      </Pressable> : status !== 'unverified' &&
      <Text accessibilityLiveRegion="polite" style={[k.body,s.banner,status==='rejected' && s.error]}>{c[status][lang]}</Text>}
    {canSubmit(status) && <>
      <Text style={k.body}>{c.hint[lang]}</Text>
      <Pressable accessibilityRole="link" onPress={privacy}><Text style={s.link}>{titles.privacy[lang]} ↗</Text></Pressable>
      <Text style={s.formats}>PDF · JPG · PNG · WebP   /   5 MB</Text>
      {selected ? <>
        <View style={s.file}>
          <Text style={k.label} numberOfLines={2}>{selected.name}</Text>
          <Text style={s.formats}>{documentTypes[selected.mime].toUpperCase()} · {Math.ceil(selected.bytes.byteLength / 1024)} KB</Text>
        </View>
        <Pressable disabled={busy} accessibilityRole="button" style={k.action} onPress={submit}>
          {busy ? <ActivityIndicator color="white"/> : <Text style={k.actionText}>{c.send[lang]}</Text>}
        </Pressable>
        <Pressable accessibilityRole="button" disabled={busy} style={k.touch} onPress={() => { select(undefined); fail(undefined); }}>
          <Text style={k.label}>{c.remove[lang]}</Text>
        </Pressable>
      </> : busy ? <ActivityIndicator color="#245443"/> :
        <View style={s.buttons}>
          {(['choose','photo'] as const).map(choice => <Pressable key={choice} accessibilityRole="button" style={[k.touch,s.button]} onPress={() => pick(choice==='photo')}>
            <Text style={k.label}>{c[choice][lang]}</Text>
          </Pressable>)}
        </View>}
      {error && <Text accessibilityRole="alert" style={s.error}>{c[error][lang]}</Text>}
    </>}
  </View>;
}

const s = StyleSheet.create({
  card:{padding:16,backgroundColor:'#fff',borderColor:'#dbe8e0',borderWidth:1,borderRadius:20,gap:10,marginVertical:6},
  button:{backgroundColor:'#edf5f0',borderRadius:13,flexGrow:1,paddingHorizontal:12},
  buttons:{flexDirection:'row',flexWrap:'wrap',gap:8},
  banner:{backgroundColor:'#edf5f0',borderRadius:12,padding:12},
  formats:{color:'#557669',fontSize:13},
  link:{color:'#245443',textDecorationLine:'underline',paddingVertical:5},
  file:{borderRadius:12,padding:14,gap:5,backgroundColor:'#f6f8f4'},
  error:{color:'#9a3827'},
});
