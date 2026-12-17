import { useState } from 'react';
import { useI18n } from '@/i18n/context';
import { supabase } from '@/lib/supabase';
import { cases } from '@/help/cases';
import { erasure } from '@/help/erasure';
import { useToasts } from '@/hooks/useToasts';

export function ApproveErasure({ request, reload }: {
  request: { user_id: string; requested_at: string; processing: boolean }; reload: () => Promise<void>;
}) {
  const { lang } = useI18n();
  const { toast } = useToasts();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const approve = async () => {
    if (busy || !window.confirm(cases.warning[lang])) return;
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
    <button onClick={approve} disabled={busy} className="btn-secondary text-red-700 text-sm">{busy ? '…' : cases.approve[lang]}</button>
    {message && <p role="status" className="mt-2 text-forest-800">{message}</p>}
  </div>;
}
