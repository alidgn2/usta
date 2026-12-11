import { useState } from 'react';
import { useI18n } from '@/i18n/context';
import { supabase } from '@/lib/supabase';

export function PasswordEditor() {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState(false);
  const requestChange = async () => {
    setBusy(true); setError(false); setMessage('');
    try {
      const { data, error: userError } = await supabase.auth.getUser();
      if (userError || !data.user?.email || !data.user.email_confirmed_at) throw userError ?? new Error('Confirmed email required');
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(data.user.email, { redirectTo: `${window.location.origin}/?auth_callback=recovery` });
      if (resetError) throw resetError;
      setMessage(t('profile.passwordEmailSent'));
    } catch { setError(true); setMessage(t('profile.passwordEmailError')); }
    finally { setBusy(false); }
  };
  return <div className="mt-5 border-t border-forest-100 pt-5"><p className="label">{t('profile.changePassword')}</p><p className="mb-3 text-sm text-forest-600">{t('profile.passwordEmailHelp')}</p><button type="button" className="btn-secondary" disabled={busy} onClick={() => void requestChange()}>{busy ? t('common.loading') : t('profile.sendPasswordLink')}</button>{message && <p role={error ? 'alert' : 'status'} className={`mt-2 text-sm ${error ? 'text-red-600' : 'text-forest-700'}`}>{message}</p>}</div>;
}
