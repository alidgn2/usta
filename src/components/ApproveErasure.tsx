import { useState } from 'react';
import { useI18n } from '@/i18n/context';
import { supabase } from '@/lib/supabase';
import { Modal } from './Modal';
import { cases } from '@/help/cases';
import { erasure } from '@/help/erasure';
import { useToasts } from '@/hooks/useToasts';

export function ApproveErasure({ request, reload, identity }: {
  identity: string;
  request: { user_id: string; requested_at: string; processing: boolean }; reload: () => Promise<void>;
}) {
  const { lang } = useI18n();
  const { toast } = useToasts();
  const [confirming, confirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const approve = async () => {
    if (busy || !confirming) return;
    confirm(false);
    setBusy(true);
    setMessage('');
    try {
      const { data, error } = await supabase.functions.invoke('review-erasure', {
        body: { user: request.user_id, requested: request.requested_at },
      });
      if (error) throw error;
      if (data.state === 'deleted') toast(erasure.deleted[lang], 'success');
      else if (['jobs','reports','finance','ownership','processing'].includes(data.state))
        setMessage(cases[data.state as 'jobs' | 'reports' | 'finance' | 'ownership' | 'processing'][lang]);
      else throw Error();
    } catch { setMessage(cases.fail[lang]); }
    finally { await reload(); setBusy(false); }
  };
  return <div className="mt-3">
    {request.processing && <p>{cases.processing[lang]}</p>}
    <button onClick={() => confirm(true)} disabled={busy} className="btn-secondary text-red-700 text-sm">{busy ? '…' : cases.approve[lang]}</button>
    {confirming && <Modal open onClose={() => confirm(false)} title={cases.approve[lang]}>
      <strong className="block break-words">{identity}</strong>
      <p className="my-4">{cases.warning[lang]}</p>
      <div className="flex flex-wrap gap-3 justify-end">
        <button className="btn-secondary" onClick={() => confirm(false)}>{erasure.cancel[lang]}</button>
        <button className="rounded-lg bg-red-700 text-white px-4 py-3" disabled={busy} onClick={() => void approve()}>{erasure.confirm[lang]}</button>
      </div>
    </Modal>}
    {message && <p role="status" className="mt-2 text-forest-800">{message}</p>}
  </div>;
}
