import React, { useEffect } from 'react';
import { ActivityIndicator, AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import { feedback as c, useProviderReviews } from '../../src/help/useProviderReviews';
import { text, type Language } from './translations';
import { supabase } from './supabase';
import { k } from './Kit';

export function ProviderFeedback({ user, lang }: { user: string; lang: Language }) {
  const { data, loading, failed, page, refresh, changePage } = useProviderReviews(supabase, user);
  useEffect(() => {
    const poll = setInterval(() => { if (AppState.currentState === 'active') void refresh(); }, 15000);
    const listener = AppState.addEventListener('change', state => { if (state === 'active') void refresh(); });
    return () => { clearInterval(poll); listener.remove(); };
  }, [refresh]);
  return <View style={s.card}>
    <Text style={k.heading}>{c.title[lang]}</Text>
    {failed && <Pressable accessibilityRole="button" style={k.touch} onPress={() => void refresh()}>
      <Text style={k.label}>{c.failed[lang]} {c.retry[lang]}</Text>
    </Pressable>}
    {loading ? <ActivityIndicator color="#245443"/> : data && (data.count === 0 ?
      <Text style={k.body}>{c.none[lang]}</Text> : <>
        <Text style={s.score}>★ {data.rating.toFixed(1)} / 5  <Text style={k.body}>({data.count})</Text></Text>
        {data.entries.map(item => <View style={s.entry} key={item.id}>
          <View style={s.line}>
            <Text accessibilityLabel={item.rating + '/5'} style={s.stars}>{'★'.repeat(item.rating)}{'☆'.repeat(5 - item.rating)}</Text>
            <Text style={s.date}>{new Date(item.created_at).toLocaleDateString(lang === 'cnr' ? 'sr-Latn-ME' : lang, {day:'numeric',month:'short',year:'numeric'})}</Text>
          </View>
          {!!item.comment && <Text selectable style={k.body}>{item.comment}</Text>}
        </View>)}
        {data.count > 5 && <View style={s.line}>
          <Pressable accessibilityRole="button" disabled={!page} style={k.touch} onPress={() => changePage(page-1)}><Text style={[k.label,!page && s.dim]}>{text(lang).back}</Text></Pressable>
          <Text style={k.body}>{page+1}/{Math.ceil(data.count/5)}</Text>
          <Pressable accessibilityRole="button" disabled={(page+1)*5 >= data.count} style={k.touch} onPress={() => changePage(page+1)}><Text style={[k.label,(page+1)*5 >= data.count && s.dim]}>{c.more[lang]}</Text></Pressable>
        </View>}
      </>)}
  </View>;
}

const s = StyleSheet.create({
  card:{borderRadius:20,backgroundColor:'#fff',borderWidth:1,borderColor:'#dbe8e0',padding:16,gap:10,marginVertical:6},
  score:{fontSize:22,fontWeight:'800',color:'#245443'},
  stars:{fontSize:19,color:'#b46c40'},
  entry:{borderTopWidth:1,borderColor:'#e3eee7',paddingTop:10,gap:5},
  date:{color:'#537367',fontSize:13},
  line:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',justifyContent:'space-between',gap:5},
  dim:{opacity:0.35},
});
