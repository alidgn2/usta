import { useState, type FormEvent } from 'react';
import { LockKeyhole } from 'lucide-react';
import { useI18n } from '@/i18n/context';
import { supabase } from '@/lib/supabase';
import { useSession } from '@/session/context';
import { rowToUser, type UserProfileRow } from '@/lib/mappers';

export function AdminAccess({ navigate }: { navigate: (route: string) => void }) {
  const { t } = useI18n();
  const { signIn } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setError('');
    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
      if (authError || !data.user) throw authError ?? new Error('Authentication failed');
      const { data: profile, error: profileError } = await supabase.from('user_profiles').select('*').eq('id', data.user.id).single();
      if (profileError || !profile || profile.role !== 'admin') {
        await supabase.auth.signOut({ scope: 'local' });
        throw new Error('Admin access required');
      }
      signIn(rowToUser(profile as UserProfileRow));
      setPassword('');
      navigate('admin');
    } catch { setError(t('admin.accessError')); }
    finally { setBusy(false); }
  };
  return <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-forest-50">
    <div className="card w-full max-w-md p-6 sm:p-8"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-forest-100 text-forest-700 mb-4"><LockKeyhole size={22} /></div>
      <h1 className="text-2xl font-bold text-forest-900">{t('admin.loginTitle')}</h1><p className="text-sm text-forest-500 mt-2">{t('admin.loginDescription')}</p>
      <form onSubmit={handleSubmit} className="mt-6 space-y-4"><div><label className="label" htmlFor="admin-email">{t('auth.email')}</label><input id="admin-email" className="input" type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required /></div><div><label className="label" htmlFor="admin-password">{t('auth.password')}</label><input id="admin-password" className="input" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></div>{error && <p role="alert" className="text-sm text-red-600">{error}</p>}<button className="btn-primary w-full" disabled={busy}>{busy ? t('common.loading') : t('auth.signIn')}</button></form>
    </div>
  </div>;
}
