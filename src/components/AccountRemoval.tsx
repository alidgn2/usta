import { cases } from '@/help/cases';
import { useEffect, useState } from 'react';
import { useSession } from '@/session/context';
import { useI18n } from '@/i18n/context';
import { supabase, confirmationClient } from '@/lib/supabase';
import { erasure as c } from '@/help/erasure';
import { Modal } from './Modal';

export function AccountRemoval() {
  const { user, signOut } = useSession();
  const { lang, t } = useI18n();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [state, setState] = useState('loading');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [revision, refresh] = useState(0);
  useEffect(() => {
    let current = true;
    setState('loading');
    supabase.rpc('priskoci_erasure_state').then(({ data, error }) => {
      if (current) setState(error || !['pending','ready','processing'].includes(data) ? 'error' : data);
    });
    return () => { current = false; };
  }, [user?.id, revision]);
  if (!user || user.role === 'admin') return null;
  const pending = state === 'pending';
  const close = () => { if (!busy) { setOpen(false); setPassword(''); setError(''); } };
  const submit = async () => {
    if (busy || (!pending && !password)) return;
    setBusy(true);
    setError('');
    const proof = confirmationClient();
    try {
      if (pending) {
        const result = await supabase.rpc('priskoci_account_erasure', { p_action: 'cancel' });
        if (result.error || result.data !== 'ready') throw Error();
        setState('ready');
      } else {
        const { data: current } = await supabase.auth.getUser();
        if (!current.user?.email || current.user.id !== user.id) throw Error();
        const { data, error } = await proof.auth.signInWithPassword({ email: current.user.email, password });
        if (error || data.user?.id !== user.id) { setError(c.invalid[lang]); return; }
        const result = await proof.rpc('priskoci_account_erasure', { p_action: 'delete_both_roles' });
        if (result.error) throw Error();
        if (result.data === 'deleted') {
          await supabase.auth.signOut({ scope: 'local' });
          signOut();
          window.alert(c.deleted[lang]);
        } else if (result.data === 'pending') setState('pending');
        else throw Error();
      }
      setOpen(false);
    } catch { setError(c.problem[lang]); refresh(n => n + 1); setOpen(false); }
    finally { setBusy(false); setPassword(''); void proof.auth.signOut({ scope: 'local' }).catch(() => {}); }
  };
  return <section className="card mt-5 max-w-2xl p-5 text-sm">
    {pending && <p role="status" className="mb-3">{c.pending[lang]}</p>}
    {!open && error && <p role="alert">{error}</p>}
    {state === 'processing' ? <p role="status">{cases.processing[lang]}</p> : state === 'error' ? <button className="btn-secondary" onClick={() => refresh(n => n + 1)}>{t('common.retry')}</button> :
      <button disabled={busy || state === 'loading'} className="text-red-700 font-semibold py-2" onClick={() => { setError(''); setOpen(true); }}>{pending ? c.withdraw[lang] : c.erase[lang]}</button>}
    {open && <Modal open title={pending ? c.withdraw[lang] : c.erase[lang]} onClose={close}>
      <p className="mb-4 text-forest-700">{pending ? c.pending[lang] : c.impact[lang]}</p>
      {!pending && <label className="label">{c.password[lang]}<input autoComplete="current-password" type="password" className="input mt-2" value={password} onChange={e => setPassword(e.target.value)} /></label>}
      {error && <p role="alert" className="text-red-700">{error}</p>}
      <div className="flex flex-wrap justify-end gap-3 mt-5">
        <button className="btn-secondary" disabled={busy} onClick={close}>{c.cancel[lang]}</button>
        <button className="rounded-lg bg-red-700 text-white px-4 py-3 disabled:opacity-50" disabled={busy || (!pending && !password)} onClick={() => void submit()}>{busy ? '…' : pending ? c.withdraw[lang] : c.confirm[lang]}</button>
      </div>
    </Modal>}
  </section>;
}
