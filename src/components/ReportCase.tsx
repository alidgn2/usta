import { useState } from 'react';
import { Flag } from 'lucide-react';
import { cases as c, type Report } from '@/help/cases';
import { Modal } from './Modal';
import { supabase } from '@/lib/supabase';
import { useI18n } from '@/i18n/context';

export function ReportCase({ offer, name, title }: { offer: string; name: string; title: string }) {
  const { lang, t } = useI18n();
  const [open, show] = useState(false);
  const [busy, wait] = useState(false);
  const [item, set] = useState<Report | null>(null);
  const [reason, edit] = useState('');
  const [failed, fail] = useState(false);
  async function load(send = false) {
    if (busy) return;
    show(true); wait(true); fail(false);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw Error();
      if (send) {
        const result = await supabase.rpc('priskoci_report', { p_offer: offer, p_reason: reason.trim() });
        if (result.error && result.error.code !== '23505') throw result.error;
      }
      const { data, error } = await supabase.from('complaints').select('status,reason,resolution')
        .eq('filed_by', user.id).eq('offer_id', offer).maybeSingle();
      if (error || (send && !data)) throw Error();
      set(data);
    } catch { fail(true); } finally { wait(false); }
  }
  return <>
    <button className="ml-auto shrink-0 p-2 flex gap-2 items-center text-sm text-forest-600 hover:bg-forest-50 rounded-lg" aria-label={c.report[lang]} title={c.report[lang]} onClick={() => void load()}>
      <Flag size={17}/><span className="hidden lg:inline">{c.report[lang]}</span>
    </button>
    {open && <Modal open title={c.report[lang]} onClose={() => show(false)}>
      <p className="font-semibold break-words">{name} · {title}</p>
      {busy ? <p role="status">{t('common.loading')}</p> : failed ?
        <button className="btn-secondary mt-3" onClick={() => void load()}>{c.fail[lang]} {t('common.retry')}</button> :
        item ? <div className="mt-4 space-y-3 break-words">
          <strong role="status" className="badge bg-forest-100 text-forest-700">{c[item.status][lang]}</strong>
          <p>{item.reason}</p>{item.resolution && <p className="border-t pt-3 text-forest-700">{item.resolution}</p>}
        </div> : <form onSubmit={e => { e.preventDefault(); void load(true); }}>
          <label className="block my-4 text-sm text-forest-700">{c.hint[lang]}
            <textarea className="input mt-2" required minLength={10} maxLength={1500} rows={5} value={reason} onChange={e => edit(e.target.value)} />
          </label>
          <button className="btn-primary" disabled={reason.trim().length < 10}>{c.action[lang]}</button>
        </form>}
    </Modal>}
  </>;
}
