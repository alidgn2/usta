import { useEffect, useState, type FormEvent } from 'react';
import { Lock } from 'lucide-react';
import { useI18n } from '@/i18n/context';
import { useSession } from '@/session/context';
import { supabase } from '@/lib/supabase';

export function ResetPassword({ navigate }: { navigate: (route: string) => void }) {
  const { t } = useI18n();
  const { user, loading, passwordRecovery, finishPasswordRecovery } = useSession();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [complete, setComplete] = useState(false);
  const [waited, setWaited] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(() => setWaited(true), 8000);
    return () => window.clearTimeout(timer);
  }, []);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!passwordRecovery || busy) return;
    if (password !== confirm) { setError(t('auth.passwordMismatch')); return; }
    setBusy(true);
    setError('');
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      setPassword('');
      setConfirm('');
      finishPasswordRecovery();
      const url = new URL(window.location.href);
      url.searchParams.delete('auth_callback');
      url.hash = 'reset-password';
      window.history.replaceState(window.history.state, '', url);
      setComplete(true);
    } catch {
      setError(t('auth.resetFailed'));
    } finally {
      setBusy(false);
    }
  };

  return <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-gradient-to-b from-forest-50 to-white">
    <div className="card w-full max-w-md p-6 sm:p-8">
      <h1 className="text-2xl font-bold text-forest-900">{t('auth.newPasswordTitle')}</h1>
      {complete ? <div className="mt-5 space-y-4"><p role="status" className="text-forest-700">{t('auth.passwordUpdated')}</p><button className="btn-primary w-full" onClick={() => navigate(user?.role ?? 'auth')}>{t('auth.continue')}</button></div> :
        passwordRecovery && !loading ? <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <p className="text-sm text-forest-500">{t('auth.newPasswordInstructions')}</p>
          <div><label className="label" htmlFor="new-password">{t('auth.newPassword')}</label><div className="relative"><Lock size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-forest-400" /><input id="new-password" className="input pl-10" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" minLength={6} required /></div></div>
          <div><label className="label" htmlFor="confirm-password">{t('auth.confirmPassword')}</label><input id="confirm-password" className="input" type="password" value={confirm} onChange={(event) => setConfirm(event.target.value)} autoComplete="new-password" minLength={6} required /></div>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <button className="btn-primary w-full" disabled={busy}>{busy ? t('common.loading') : t('auth.updatePassword')}</button>
        </form> : !waited || loading ? <p className="text-sm text-forest-500 mt-5">{t('common.loading')}</p> : <div className="mt-5 space-y-4"><p role="alert" className="text-sm text-red-600">{t('auth.resetLinkInvalid')}</p><button className="btn-secondary w-full" onClick={() => { const url = new URL(window.location.href); url.searchParams.delete('auth_callback'); window.history.replaceState(window.history.state, '', url); navigate('auth'); }}>{t('auth.backToSignIn')}</button></div>}
    </div>
  </div>;
}
