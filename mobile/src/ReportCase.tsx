import React, { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput } from 'react-native';
import { cases as c, type Report } from '../../src/help/cases';
import type { Language } from './translations';
import { k, Sheet } from './Kit';
import { supabase } from './supabase';

export function ReportCase({ offer, user, lang }: { offer: string; user: string; lang: Language }) {
  const [open, show] = useState(false);
  const [busy, wait] = useState(false);
  const [item, set] = useState<Report | null>(null);
  const [reason, edit] = useState('');
  const [failed, fail] = useState(false);
  async function load(send = false) {
    if (!supabase || busy) return;
    show(true); wait(true); fail(false);
    try {
      if (send) {
        const result = await supabase.rpc('priskoci_report', { p_offer: offer, p_reason: reason.trim() });
        if (result.error && result.error.code !== '23505') throw result.error;
      }
      const { data, error } = await supabase.from('complaints').select('reason,status,resolution')
        .eq('offer_id', offer).eq('filed_by', user).maybeSingle();
      if (error || (send && !data)) throw Error();
      set(data);
    } catch { fail(true); } finally { wait(false); }
  }
  return <>
    <Pressable accessibilityRole="button" style={k.touch} onPress={() => void load()}>
      <Text style={k.label}>{c.report[lang]}</Text>
    </Pressable>
    {open && <Sheet title={c.report[lang]} close={() => show(false)} label={c.close[lang]}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, gap: 14 }}>
        {busy ? <Text style={k.body}>…</Text> : failed ?
          <Pressable style={k.touch} onPress={() => void load()}><Text style={k.label}>{c.fail[lang]}</Text></Pressable> :
          item ? <>
            <Text style={k.label}>{c[item.status][lang]}</Text>
            <Text style={k.body}>{item.reason}</Text>
            {!!item.resolution && <Text style={k.label}>{item.resolution}</Text>}
          </> : <>
            <Text style={k.body}>{c.hint[lang]}</Text>
            <TextInput multiline maxLength={1500} value={reason} onChangeText={edit} accessibilityLabel={c.hint[lang]}
              style={{ minHeight: 110, padding: 14, borderWidth: 1, borderRadius: 14, borderColor: '#a4bdb3', textAlignVertical: 'top' }}/>
            <Pressable accessibilityRole="button" style={[k.touch, { opacity: reason.trim().length < 10 ? 0.5 : 1 }]}
              disabled={reason.trim().length < 10} onPress={() => void load(true)}><Text style={k.label}>{c.action[lang]}</Text></Pressable>
          </>}
      </ScrollView>
    </Sheet>}
  </>;
}
