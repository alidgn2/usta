import { useState } from 'react';
import { BatteryCharging, KeyRound, MessageCircle, PawPrint, Phone, Plus, Disc3, Truck } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useI18n } from '@/i18n/context';
import { Modal } from '@/components/Modal';
import { urgent as u, cities, towns, services, kinds, useDirectory, whatsappUrl, type Business } from '@/help/emergency';

const icons = {tow:Truck,lockout:KeyRound,battery:BatteryCharging,tire:Disc3,vet:PawPrint};
const blank: Business = {id:'',revision:0,name:'',category:'tow',city:'podgorica',phone:'+382',hours:'',nonstop:false,whatsapp:false,consent:false,published:false};
const input = 'w-full border border-forest-200 rounded-xl p-3 mt-1 text-base bg-white text-forest-900';
export function Emergency({ manage=false, updated }: {manage?:boolean; updated?:Date}) {
  const { lang, t } = useI18n();
  const d = useDirectory(supabase,manage,updated);
  const [draft, setDraft] = useState<Business|null>(null);
  const [busy, setBusy] = useState(false);
  const [error,setError] = useState('');
  function edit(b:Business) { setError(''); setDraft(b); }
  function change(patch: Partial<Business>, details=true) {
    if (draft) setDraft({...draft,...patch,...(details ? {consent:false,published:false} : {})});
  }
  async function save(b:Business) {
    if (busy) return;
    setBusy(true); setError('');
    const {id,revision,...data}=b;
    data.name=data.name.trim();
    data.phone=data.phone.replace(/[\s()-]/g,'');
    data.hours=data.hours.trim();
    try {
      const q=supabase.from('emergency_directory');
      const result=await (id ? q.update(data).eq('id',id).eq('revision',revision) : q.insert(data)).select('id').single();
      if(result.error || !result.data) {
        setError(result.error?.code==='23505'?u.duplicate[lang]:u.conflict[lang]);
        return;
      }
      setDraft(null); d.clear(); d.refresh();
    } catch { setError(u.conflict[lang]); }
    finally { setBusy(false); }
  }
  const townOptions=cities.map(c=><option key={c} value={c}>{towns[c]}</option>);
  const kindOptions=kinds.map(k=><option key={k} value={k}>{services[k][lang]}</option>);
  return <div className={manage?'space-y-5':'mx-auto max-w-5xl px-4 py-8 sm:py-14 space-y-6'}>
    <div className="flex justify-between items-center flex-wrap gap-3">
      <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{u.title[lang]}</h1>
      {manage && <button disabled={busy} className="btn-primary" onClick={()=>edit(blank)}><Plus size={18}/>{u.add[lang]}</button>}
    </div>
    {!manage && <p className="text-forest-600">{u.intro[lang]}</p>}
    <div className="grid sm:grid-cols-2 gap-3 text-sm font-medium">
      <label>{u.city[lang]}<select className={input} value={d.city} onChange={e=>d.setCity(e.target.value)}><option value="">{u.all[lang]}</option>{townOptions}</select></label>
      <label>{u.service[lang]}<select className={input} value={d.kind} onChange={e=>d.setKind(e.target.value)}><option value="">{u.any[lang]}</option>{kindOptions}</select></label>
    </div>
    {!manage && d.status==='ready' && !d.items.length && !d.kind && <div className="flex flex-wrap gap-2">
      {kinds.map(k=>{
        const Icon=icons[k];
        return <button key={k} className="btn-secondary text-sm" onClick={()=>d.setKind(k)}><Icon size={17}/>{services[k][lang]}</button>;
      })}
    </div>}
    {error && !draft && <p className="text-red-700" role="alert">{error}</p>}
    {d.status==='loading' ? <p role="status">{t('common.loading')}</p> : d.status==='failed' ?
      <div role="alert">{u.failed[lang]} <button className="btn-secondary" onClick={d.refresh}>{u.retry[lang]}</button></div> :
      !d.items.length ? <div className="text-center py-10 rounded-2xl bg-forest-50 text-forest-700" role="status">
        {d.defaultView?u.noCapital[lang]:d.city||d.kind?u.none[lang]:u.empty[lang]}
        {(d.city||d.kind)&&<button className="block mx-auto mt-3 underline" onClick={d.clear}>{d.defaultView?u.all[lang]:u.reset[lang]}</button>}
      </div> :
      <div className="grid gap-4 lg:grid-cols-2">
        {d.items.map(b=>{
          const Icon=icons[b.category];
          return <article className="card p-5 min-w-0 space-y-3 break-words" key={b.id}>
            <div className="flex items-center gap-2 text-sm font-medium text-forest-700"><Icon size={18}/>{services[b.category][lang]} · {towns[b.city]}</div>
            <h2 className="font-bold text-xl">{b.name}</h2>
            <p>{b.phone} {b.nonstop?' · 24/7':b.hours?' · '+b.hours:''}</p>
            {manage && <strong className={b.published?'text-forest-700':'text-amber-800'}>{b.published?u.live[lang]:u.draft[lang]}</strong>}
            <div className="flex flex-wrap gap-2">
            {manage ? <>
              <button className="btn-secondary" disabled={busy} onClick={()=>edit(b)}>{t('common.edit')}</button>
              {b.published && <button className="btn-secondary text-red-700" disabled={busy} onClick={()=>void save({...b,published:false})}>{u.hide[lang]}</button>}
            </> : <>
              <a className="btn-primary" href={'tel:'+b.phone}><Phone size={17}/>{u.call[lang]}</a>
              {b.whatsapp && <a className="btn-secondary" href={whatsappUrl(b.phone)} rel="noreferrer" target="_blank"><MessageCircle size={17}/>WhatsApp</a>}
            </>}
            </div>
          </article>;
        })}
      </div>}
    {d.status==='more' && <p role="status">{t('common.loading')}</p>}
    {d.status==='ready' && d.more && <button className="btn-secondary" onClick={d.next}>{u.more[lang]}</button>}
    {manage && draft && <Modal open title={draft.id?t('common.edit'):u.add[lang]} onClose={()=>{if(!busy)setDraft(null);}}>
      <form onSubmit={e=>{e.preventDefault();void save(draft);}}>
        <fieldset disabled={busy} className="space-y-4 text-sm font-medium min-w-0">
          <label className="block">{u.name[lang]}<input className={input} required minLength={2} maxLength={90} value={draft.name} onChange={e=>change({name:e.target.value})}/></label>
          <label className="block">{u.city[lang]}<select className={input} value={draft.city} onChange={e=>change({city:e.target.value as Business['city']})}>{townOptions}</select></label>
          <label className="block">{u.service[lang]}<select className={input} value={draft.category} onChange={e=>change({category:e.target.value as Business['category']})}>{kindOptions}</select></label>
          <label className="block">{u.phone[lang]}<input type="tel" placeholder="+382…" required className={input} value={draft.phone} pattern="[+][1-9][0-9]{7,14}" onChange={e=>change({phone:e.target.value.replace(/[\s()-]/g,'')})}/></label>
          <label className="flex gap-2"><input type="checkbox" checked={draft.whatsapp} onChange={e=>change({whatsapp:e.target.checked})}/>WhatsApp</label>
          <label className="block">{u.hours[lang]}<input placeholder="09:00 – 18:00" className={input} disabled={draft.nonstop} maxLength={80} value={draft.hours} onChange={e=>change({hours:e.target.value})}/></label>
          <label className="flex gap-2"><input type="checkbox" checked={draft.nonstop} onChange={e=>change({nonstop:e.target.checked,hours:''})}/>{u.nonstop[lang]}</label>
          <label className="flex gap-2"><input type="checkbox" checked={draft.consent} onChange={e=>change({consent:e.target.checked,published:false},false)}/>{u.consent[lang]}</label>
          <label className="flex gap-2"><input type="checkbox" disabled={!draft.consent} checked={draft.published} onChange={e=>change({published:e.target.checked},false)}/>{u.publish[lang]}</label>
          {error && <p role="alert" className="text-red-700">{error}</p>}
          <button type="submit" className="btn-primary w-full">{t('common.save')} · {draft.published?u.live[lang]:u.draft[lang]}</button>
        </fieldset>
      </form>
    </Modal>}
  </div>;
}
