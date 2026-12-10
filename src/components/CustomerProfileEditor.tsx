import { useState, type FormEvent } from 'react';
import { CITIES } from '@/constants';
import { updateCity } from '@/data/api';
import { useI18n } from '@/i18n/context';
import { supabase } from '@/lib/supabase';
import { useSession } from '@/session/context';

export function CustomerProfileEditor() {
  const { user, signIn } = useSession();
  const { t } = useI18n();
  const [city, setCity] = useState(user?.city ?? 'podgorica');
  const [email, setEmail] = useState('');
  const [cityBusy, setCityBusy] = useState(false);
  const [emailBusy, setEmailBusy] = useState(false);
  const [cityMessage, setCityMessage] = useState('');
  const [emailMessage, setEmailMessage] = useState('');
  const [cityError, setCityError] = useState(false);
  const [emailError, setEmailError] = useState(false);
  if (!user) return null;

  const saveCity = async (event: FormEvent) => {
    event.preventDefault(); setCityBusy(true); setCityMessage(''); setCityError(false);
    try { signIn(await updateCity(user.id, city)); setCityMessage(t('profile.citySaved')); }
    catch { setCityError(true); setCityMessage(t('profile.cityError')); }
    finally { setCityBusy(false); }
  };

  const requestEmailChange = async (event: FormEvent) => {
    event.preventDefault(); setEmailBusy(true); setEmailMessage(''); setEmailError(false);
    try {
      const { error } = await supabase.auth.updateUser({ email: email.trim().toLowerCase() }, { emailRedirectTo: `${window.location.origin}/?auth_callback=email_change` });
      if (error) throw error;
      setEmail(''); setEmailMessage(t('profile.emailRequested'));
    } catch { setEmailError(true); setEmailMessage(t('profile.emailError')); }
    finally { setEmailBusy(false); }
  };

  return <>
    <form onSubmit={saveCity} className="mt-5 border-t border-forest-100 pt-5">
      <label className="label" htmlFor="profile-city">{t('auth.city')}</label>
      <div className="flex gap-2"><select id="profile-city" className="input min-w-0" value={city} onChange={(event) => setCity(event.target.value)}>{CITIES.map((item) => <option key={item} value={item}>{t(`city.${item}`)}</option>)}</select><button className="btn-secondary shrink-0" disabled={cityBusy || city === user.city}>{cityBusy ? t('common.loading') : t('common.save')}</button></div>
      {cityMessage && <p role={cityError ? 'alert' : 'status'} className={`text-sm mt-2 ${cityError ? 'text-red-600' : 'text-forest-700'}`}>{cityMessage}</p>}
    </form>
    <form onSubmit={requestEmailChange} className="mt-5 border-t border-forest-100 pt-5">
      <label className="label" htmlFor="profile-email">{t('profile.newEmail')}</label>
      <p className="text-xs text-forest-500 mb-2">{t('profile.emailHelp')}</p>
      <div className="flex gap-2"><input id="profile-email" className="input min-w-0" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required /><button className="btn-secondary shrink-0" disabled={emailBusy || !email.trim() || email.trim().toLowerCase() === (user.email ?? '').toLowerCase()}>{emailBusy ? t('common.loading') : t('profile.changeEmail')}</button></div>
      {emailMessage && <p role={emailError ? 'alert' : 'status'} className={`text-sm mt-2 ${emailError ? 'text-red-600' : 'text-forest-700'}`}>{emailMessage}</p>}
    </form>
  </>;
}
