import {copyUI as d} from '@/help/design';
import { titles } from '@/help/topics';
import { useState, type FormEvent } from 'react';
import { ArrowRight, Eye, EyeOff, Mail, Lock, User as UserIcon, Wrench } from 'lucide-react';
import { useI18n } from '@/i18n/context';
import { useSession } from '@/session/context';
import { CITIES } from '@/constants';
import type { UserRole } from '@/types';
import { supabase } from '@/lib/supabase';
import { rowToUser, type UserProfileRow } from '@/lib/mappers';
import { isAuthError } from '@supabase/supabase-js';

interface AuthProps {
  navigate: (r: string) => void;
}

export function Auth({ navigate }: AuthProps) {
  const { t, lang } = useI18n();
  const { signIn } = useSession();
  const [mode, setMode] = useState<'signup' | 'signin' | 'forgot'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [visible, setVisible] = useState(false);
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('podgorica');
  const [role, setRole] = useState<UserRole>('customer');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);

  const finishSignIn = async (userId: string) => {
    const { data, error: profileError } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (profileError || !data) {
      throw new Error(t('auth.profileMissing'));
    }

    const user = rowToUser(data as UserProfileRow);
    signIn(user);
    navigate(user.role);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;
    setVisible(false);
    setError('');
    setNotice('');
    setLoading(true);

    try {
      if (mode === 'forgot') {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
          redirectTo: `${window.location.origin}/?auth_callback=recovery`,
        });
        if (resetError) throw resetError;
        setNotice(t('auth.resetEmailSent'));
      } else if (mode === 'signup') {
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim().toLowerCase(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/?auth_callback=signup`,
            data: {
              name: name.trim(),
              phone: phone.trim() || '',
              city,
              role,
            },
          },
        });

        if (authError) throw authError;

        if (!data.session) {
          setNotice(t('auth.confirmEmail'));
          return;
        }
        if (!data.user) throw new Error(t('auth.signInFailed'));

        await finishSignIn(data.user.id);
      } else {
        const { data, error: authError } = await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password,
        });

        if (authError) throw authError;
        if (!data.user) throw new Error(t('auth.signInFailed'));
        await finishSignIn(data.user.id);
      }
    } catch (err) {
      if (isAuthError(err)) {
        const keys: Record<string, string> = {
          invalid_credentials: 'auth.invalidCredentials', email_not_confirmed: 'auth.emailUnconfirmed',
          user_already_exists: 'auth.userExists', weak_password: 'auth.weakPassword',
        };
        setError(t(keys[err.code ?? ''] ?? 'auth.genericError'));
      } else {
        setError(err instanceof Error ? err.message : t('auth.genericError'));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-gradient-to-b from-forest-50 to-white">
      <div className="card w-full max-w-md lg:max-w-5xl grid lg:grid-cols-2 overflow-hidden animate-slide-up">
        <div className="hidden lg:block relative"><img className="absolute inset-0 w-full h-full object-cover" src="/services/carpentry.webp" alt=""/></div>
        <div className="p-6 sm:p-9 lg:p-12">
          <h1 className="text-2xl font-bold text-forest-900">
            {mode === 'forgot' ? t('auth.forgotPassword') : mode === 'signup' ? t('auth.createAccount') : t('auth.title')}
          </h1>
          <p className="text-sm text-forest-600 mt-1">{mode==='signin'?d.welcome[lang]:t(mode==='forgot'?'auth.resetInstructions':'auth.subtitle')}</p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'signup' && (
              <>
                <div>
                  <label htmlFor="auth-name" className="label">{t('auth.name')}</label>
                  <input id="auth-name"
                    className="input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t('auth.namePlaceholder')}
                    autoComplete="name"
                    required
                  />
                </div>
                <div>
                  <label className="label">{t('auth.role')}</label>
                  <div className="grid grid-cols-1 min-[400px]:grid-cols-2 gap-2">
                    <button type="button" onClick={() => setRole('customer')} className={`rounded-lg border p-3 text-sm flex items-center justify-center gap-2 ${role === 'customer' ? 'border-forest-600 bg-forest-50 text-forest-800' : 'border-sand-200'}`}>
                      <UserIcon size={17} /> {t('auth.asCustomer')}
                    </button>
                    <button type="button" onClick={() => setRole('provider')} className={`rounded-lg border p-3 text-sm flex items-center justify-center gap-2 ${role === 'provider' ? 'border-forest-600 bg-forest-50 text-forest-800' : 'border-sand-200'}`}>
                      <Wrench size={17} /> {t('auth.asProvider')}
                    </button>
                  </div>
                </div>
                <div>
                  <label htmlFor="auth-city" className="label">{t('auth.city')}</label>
                  <select id="auth-city" className="input" value={city} onChange={(e) => setCity(e.target.value)}>
                    {CITIES.map((c) => <option key={c} value={c}>{t(`city.${c}`)}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="auth-phoneOptional" className="label">{t('auth.phoneOptional')}</label>
                  <input id="auth-phoneOptional"
                    className="input"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+382 6X XXX XXX"
                    autoComplete="tel"
                  />
                </div>
              </>
            )}

            <div>
              <label htmlFor="auth-email" className="label">{t('auth.email')}</label>
              <div className="relative">
                <Mail size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-forest-400" />
                <input id="auth-email"
                  className="input pl-10"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  autoComplete="email"
                  required
                />
              </div>
            </div>
            {mode !== 'forgot' && <div>
              <label htmlFor="auth-password" className="label">{t('auth.password')}</label>
              <div className="relative">
                <Lock size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-forest-400" />
                <input id="auth-password"
                  className="input pl-10 pr-12"
                  type={visible ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  minLength={6}
                  required
                />
                <button type="button" className="absolute right-0 top-1/2 -translate-y-1/2 size-11 grid place-items-center text-forest-600 hover:text-forest-900 rounded-xl"
                  aria-label={(visible ? d.hide : d.show)[lang] + ' · ' + t('auth.password')}
                  onClick={() => setVisible(v => !v)}>
                  {visible ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </div>}

            {mode === 'signin' && <div className="text-right"><button type="button" className="min-h-11 text-sm font-semibold text-forest-700 underline underline-offset-4" onClick={() => { setPassword(''); setVisible(false); setMode('forgot'); setError(''); setNotice(''); }}>{t('auth.forgotPassword')}</button></div>}

            {mode === 'signup' && <div className="flex flex-wrap gap-x-4 text-sm text-forest-700">
              {(['terms', 'privacy'] as const).map(key => <a className="underline" key={key} href={'#' + key} target="_blank" rel="noopener noreferrer">{titles[key][lang]} ↗</a>)}
            </div>}
            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
            {notice && <p role="status" className="text-sm text-forest-700 bg-forest-50 rounded-lg p-3">{notice}</p>}

            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? t('common.loading') : mode === 'forgot' ? t('auth.sendResetLink') : mode === 'signup' ? t('auth.createAccount') : t('auth.signIn')}
              {!loading && <ArrowRight size={18} />}
            </button>
          </form>

          <p className="text-center text-sm text-forest-600 mt-5">
            {mode === 'forgot' ? '' : mode === 'signup' ? t('auth.haveAccount') : t('auth.noAccount')}{' '}
            <button
              type="button"
              className="font-semibold text-forest-800 underline"
              onClick={() => { setPassword(''); setVisible(false); setMode(mode === 'signin' ? 'signup' : 'signin'); setError(''); setNotice(''); }}
            >
              {mode === 'forgot' ? t('auth.backToSignIn') : mode === 'signup' ? t('auth.signIn') : t('auth.createAccount')}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
