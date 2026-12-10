import { useState, type FormEvent } from 'react';
import { useI18n } from '@/i18n/context';
import { useSession } from '@/session/context';
import { updatePhone } from '@/data/api';

export function PhoneEditor() {
  const { t } = useI18n();
  const { user, signIn } = useSession();
  const [value, setValue] = useState(user?.phone ?? '');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState('');
  const [failed, setFailed] = useState(false);
  if (!user) return null;
  const save = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true); setResult(''); setFailed(false);
    try { signIn(await updatePhone(user.id, value.trim())); setResult(t('profile.phoneSaved')); }
    catch { setFailed(true); setResult(t('profile.phoneError')); }
    finally { setBusy(false); }
  };
  return <form onSubmit={save} className="mt-5 border-t border-forest-100 pt-5">
    <label className="label" htmlFor="profile-phone">{t('auth.phone')}</label>
    <div className="flex gap-2"><input id="profile-phone" className="input min-w-0" type="tel" autoComplete="tel" maxLength={30} value={value} onChange={(event) => setValue(event.target.value)} placeholder="+382 6X XXX XXX" /><button className="btn-secondary shrink-0" disabled={busy || value.trim() === (user.phone ?? '')}>{busy ? t('common.loading') : t('common.save')}</button></div>
    {result && <p role={failed ? 'alert' : 'status'} className={`text-sm mt-2 ${failed ? 'text-red-600' : 'text-forest-700'}`}>{result}</p>}
  </form>;
}
