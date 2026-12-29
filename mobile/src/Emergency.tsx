import { ActivityIndicator, Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useState } from 'react';
import { cities, towns, kinds, services, urgent as u, useDirectory, whatsappUrl } from '../../src/help/emergency';
import type { Locale } from '../../src/help/topics';
import { supabase } from './supabase';
import { Sheet } from './Kit';

export function Emergency({lang,close}:{lang:Locale;close:()=>void}) {
  const d=useDirectory(supabase);
  const [showCities,setShowCities]=useState(false);
  const link=(url:string,phone:string)=>void Linking.openURL(url).catch(()=>Alert.alert(u.openError[lang],phone));
  const chip=(key:string,label:string,selected:boolean,press:()=>void)=>
    <Pressable accessibilityRole="button" accessibilityState={{selected}} key={key} onPress={press} style={[s.chip,selected&&s.active]}>
      <Text style={[s.label,selected&&s.white]}>{label}</Text>
    </Pressable>;
  return <Sheet title={u.title[lang]} label={u.close[lang]} close={close}>
    <ScrollView contentContainerStyle={s.list}>
      <Text style={s.copy}>{u.intro[lang]}</Text>
      <Pressable style={s.select} accessibilityRole="button" accessibilityState={{expanded:showCities}} onPress={()=>setShowCities(!showCities)}>
        <Text style={s.label}>{u.city[lang]} · {towns[d.city as keyof typeof towns] || u.all[lang]}</Text><Text>{showCities?'−':'+'}</Text>
      </Pressable>
      {showCities && <View style={s.row}>
        {chip('all',u.all[lang],!d.city,()=>{d.setCity('');setShowCities(false);})}
        {cities.map(c=>chip(c,towns[c],d.city===c,()=>{d.setCity(c);setShowCities(false);}))}
      </View>}
      <View style={s.row}>
        {chip('any',u.any[lang],!d.kind,()=>d.setKind(''))}
        {kinds.map(k=>chip(k,services[k][lang],d.kind===k,()=>d.setKind(k)))}
      </View>
      {d.status==='loading'? <ActivityIndicator color="#255443"/> : d.status==='failed'?
        <View style={s.card}><Text style={s.copy}>{u.failed[lang]}</Text>{chip('retry',u.retry[lang],true,d.refresh)}</View> :
        !d.items.length ? <View style={s.card}><Text style={s.copy}>{d.defaultView?u.noCapital[lang]:d.city||d.kind?u.none[lang]:u.empty[lang]}</Text>
          {!!(d.kind||d.city)&&chip('reset',d.defaultView?u.all[lang]:u.reset[lang],false,d.clear)}</View> :
        d.items.map(b=><View style={s.card} key={b.id}>
          <Text style={s.label}>{services[b.category][lang]} · {towns[b.city]}</Text>
          <Text style={s.title}>{b.name}</Text>
          <Text selectable style={s.copy}>{b.phone}{b.nonstop?' · 24/7':b.hours?' · '+b.hours:''}</Text>
          <View style={s.row}>
            <Pressable accessibilityRole="link" style={[s.chip,s.active]} onPress={()=>link('tel:'+b.phone,b.phone)}><Text style={[s.label,s.white]}>{u.call[lang]}</Text></Pressable>
            {b.whatsapp && <Pressable accessibilityRole="link" style={s.chip} onPress={()=>link(whatsappUrl(b.phone),b.phone)}><Text style={s.label}>WhatsApp</Text></Pressable>}
          </View>
        </View>)}
      {d.status==='more' && <ActivityIndicator color="#255443"/>}
      {d.status==='ready' && d.more && chip('more',u.more[lang],false,d.next)}
    </ScrollView>
  </Sheet>;
}

const s=StyleSheet.create({
  list:{paddingHorizontal:18,paddingTop:4,paddingBottom:28,gap:16},
  select:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',backgroundColor:'#eff6f2',padding:14,borderRadius:14},
  row:{flexDirection:'row',flexWrap:'wrap',gap:8},
  chip:{minHeight:44,maxWidth:'100%',justifyContent:'center',alignItems:'center',paddingHorizontal:13,paddingVertical:8,borderRadius:18,borderWidth:1,borderColor:'#cddfd6'},
  active:{backgroundColor:'#255443',borderColor:'#255443'},
  label:{fontWeight:'600',color:'#255443',fontSize:14},
  white:{color:'white'},
  copy:{fontSize:15,lineHeight:22,color:'#426558'},
  title:{fontWeight:'700',fontSize:20,color:'#16392f'},
  card:{borderRadius:18,backgroundColor:'#f6f9f7',padding:16,gap:10},
});
