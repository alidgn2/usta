import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { supabase } from './supabase';
import { menuText, statusLabel, type Language } from './translations';

type Offer={id:string;request_id:string;price:number;status:string;message:string};
type Destination='requests'|'offers'|'messages'|'profile';

export function Overview({userId,name,role,lang,navigate}:{userId:string;name:string;role:'customer'|'provider';lang:Language;navigate:(destination:Destination)=>void}) {
 const t=menuText[lang];const [total,setTotal]=useState<number|null>(null);const [accepted,setAccepted]=useState<number|null>(null);const [failed,setFailed]=useState(false);
 const load=useCallback(async()=>{if(!supabase)return;const query=role==='customer'?supabase.from('service_requests').select('id,status').eq('customer_id',userId):supabase.from('offers').select('id,status').eq('provider_id',userId);const {data,error}=await query;if(error){setFailed(true);return;}setFailed(false);setTotal(data.length);setAccepted(data.filter(row=>row.status===(role==='customer'?'completed':'accepted')).length);},[role,userId]);
 useEffect(()=>{void load();},[load]);
 return <ScrollView contentContainerStyle={s.container}><Text style={s.kicker}>PRISKOČI</Text><Text style={s.title}>{t.welcome}, {name}</Text><Text style={s.subtitle}>{role==='provider'?t.sentOffers:t.activeRequests}</Text>
  {failed?<Pressable onPress={()=>void load()}><Text style={s.subtitle}>↻</Text></Pressable>:<View style={s.stats}><View style={s.stat}><Text style={s.number}>{total??'…'}</Text><Text style={s.subtitle}>{role==='provider'?t.sentOffers:t.activeRequests}</Text></View><View style={s.stat}><Text style={s.number}>{accepted??'…'}</Text><Text style={s.subtitle}>{role==='provider'?t.acceptedOffers:t.completed}</Text></View></View>}
  <View style={s.card}><Text style={s.cardTitle}>{role==='provider'?t.viewRequests:t.activeRequests}</Text><Pressable onPress={()=>navigate('requests')} style={s.action}><Text style={s.actionText}>{t.viewRequests}  ›</Text></Pressable></View>
  {role==='provider'&&<View style={s.card}><Text style={s.cardTitle}>{t.myOffers}</Text><Pressable onPress={()=>navigate('offers')} style={s.action}><Text style={s.actionText}>{t.sentOffers}  ›</Text></Pressable></View>}
  <View style={s.card}><Pressable onPress={()=>navigate('messages')} style={s.action}><Text style={s.actionText}>{t.viewMessages}  ›</Text></Pressable></View><View style={s.card}><Pressable onPress={()=>navigate('profile')} style={s.action}><Text style={s.actionText}>{t.openProfile}  ›</Text></Pressable></View>
 </ScrollView>;
}

export function SentOffers({userId,lang}:{userId:string;lang:Language}) {
 const t=menuText[lang];const [offers,setOffers]=useState<Offer[]>([]);const [titles,setTitles]=useState<Record<string,string>>({});const [loading,setLoading]=useState(true);const [failed,setFailed]=useState(false);
 const load=useCallback(async()=>{if(!supabase)return;const {data,error}=await supabase.from('offers').select('id,request_id,price,status,message').eq('provider_id',userId).order('created_at',{ascending:false});if(error){setFailed(true);setLoading(false);return;}const records=(data??[]) as Offer[];const ids=[...new Set(records.map(x=>x.request_id))];if(ids.length){const requests=await supabase.from('service_requests').select('id,title').in('id',ids);if(requests.error){setFailed(true);setLoading(false);return;}setTitles(Object.fromEntries((requests.data??[]).map(x=>[x.id,x.title])));}setOffers(records);setFailed(false);setLoading(false);},[userId]);
 useEffect(()=>{void load();},[load]);
 return <ScrollView contentContainerStyle={s.container}><Text style={s.title}>{t.myOffers}</Text>{loading?<ActivityIndicator color="#2e6150"/>:failed?<Pressable onPress={()=>void load()}><Text style={s.subtitle}>↻</Text></Pressable>:offers.length===0?<Text style={s.subtitle}>{t.noOffers}</Text>:offers.map(offer=><View style={s.card} key={offer.id}><Text style={s.cardTitle}>{titles[offer.request_id]??t.myOffers}</Text><Text style={s.subtitle}>{statusLabel(lang,offer.status)}</Text><Text style={s.message}>{offer.message}</Text><Text style={s.amount}>€{Number(offer.price).toFixed(2)}</Text></View>)}</ScrollView>;
}

const s=StyleSheet.create({container:{paddingBottom:24},kicker:{color:'#568c74',fontSize:12,fontWeight:'700',letterSpacing:2,marginBottom:8},title:{color:'#173d31',fontSize:27,fontWeight:'800',marginBottom:10},subtitle:{color:'#67867a',fontSize:14,lineHeight:21},stats:{flexDirection:'row',gap:10,marginTop:20,marginBottom:12},stat:{flex:1,backgroundColor:'#e5f0ea',borderRadius:16,padding:16,minHeight:100},number:{fontSize:28,fontWeight:'800',color:'#173d31'},card:{padding:16,marginVertical:6,backgroundColor:'#fff',borderWidth:1,borderColor:'#e0ede6',borderRadius:16},cardTitle:{fontWeight:'700',fontSize:16,color:'#173d31'},action:{minHeight:46,justifyContent:'center'},actionText:{fontWeight:'700',color:'#2e6150',fontSize:14},amount:{fontWeight:'700',fontSize:17,color:'#2e6150',marginTop:10},message:{color:'#234b3e',fontSize:14,marginTop:8}});
