import { useState } from 'react';
import { ArrowRight, ArrowLeft, Phone, ShieldCheck, User as UserIcon, Wrench } from 'lucide-react';
import { useI18n } from '@/i18n/context';
import { useSession } from '@/session/context';
import { CITIES } from '@/constants';
import type { UserRole } from '@/types';
import { Avatar } from '@/components/Avatar';
import { supabase } from '@/lib/supabase';
import { createProviderProfileRow, createUserProfile, fetchUserById } from '@/data/api';

interface AuthProps {
  navigate: (r: string) => void;
}

export function Auth({ navigate }: AuthProps) {
  const { t, lang } = useI18n();
  const { signIn } = useSession();

  const [step, setStep] = useState<'phone' | 'role' | 'otp'>('phone');
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [city, setCity] = useState<string>('podgorica');
  const [role, setRole] = useState<Exclude<UserRole, 'admin'>>('customer');
  const [otp, setOtp] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const normalizedPhone = phone.replace(/[\s()-]/g, '');

  const handleContinue = () => {
    setError('');
    if (!/^\+[1-9]\d{7,14}$/.test(normalizedPhone)) {
      setError(lang === 'tr'
        ? 'Lütfen ülke koduyla birlikte geçerli bir numara gir. Örnek: +38267123456'
        : 'Enter a valid phone number with country code, e.g. +38267123456.');
      return;
    }
    setStep('role');
  };

  const handleRoleSelect = async (selectedRole: Exclude<UserRole, 'admin'>) => {
    setRole(selectedRole);
    setError('');
    if (!name.trim()) {
      setError(lang === 'tr' ? 'Lütfen adını ve soyadını gir.' : 'Please enter your full name.');
      setStep('phone');
      return;
    }

    setBusy(true);
    const { error: otpError } = await supabase.auth.signInWithOtp({
      phone: normalizedPhone,
      options: { shouldCreateUser: true },
    });
    setBusy(false);

    if (otpError) {
      setError(otpError.message);
      return;
    }
    setStep('otp');
  };

  const handleVerify = async () => {
    setError('');
    if (!/^\d{6}$/.test(otp)) {
      setError(lang === 'tr' ? '6 haneli SMS kodunu gir.' : 'Enter the 6-digit SMS code.');
      return;
    }

    setBusy(true);
    const { data, error: verifyError } = await supabase.auth.verifyOtp({
      phone: normalizedPhone,
      token: otp,
      type: 'sms',
    });

    if (verifyError || !data.user) {
      setBusy(false);
      setError(verifyError?.message ?? 'Verification failed. Please try again.');
      return;
    }

    let user = await fetchUserById(data.user.id);
    if (!user) {
      user = await createUserProfile(data.user.id, role, name.trim(), normalizedPhone, city);
      if (!user) {
        setBusy(false);
        setError(lang === 'tr'
          ? 'Hesap doğrulandı ancak profil oluşturulamadı. Lütfen tekrar dene.'
          : 'Your phone is verified, but your profile could not be created. Please try again.');
        return;
      }
      if (role === 'provider') {
        await createProviderProfileRow(data.user.id, name.trim(), '', [], [city]);
      }
    }

    setBusy(false);
    signIn(user);
    navigate(user.role);
  };

  const otpMessage = lang === 'tr'
    ? `SMS doğrulama kodunu ${normalizedPhone} numarasına gönderdik.`
    : lang === 'ru'
      ? `Мы отправили SMS-код на номер ${normalizedPhone}.`
      : lang === 'en'
        ? `We sent an SMS verification code to ${normalizedPhone}.`
        : `Poslali smo SMS verifikacioni kod na broj ${normalizedPhone}.`;

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-gradient-to-b from-forest-50 to-white">
      <div className="w-full max-w-md">
        <div className="card p-6 sm:p-8 animate-slide-up">
          <div className="flex items-center gap-1.5 mb-6">
            {['phone', 'role', 'otp'].map((s, i) => (
              <span
                key={s}
                className={`h-1.5 flex-1 rounded-full transition-colors ${
                  ['phone', 'role', 'otp'].indexOf(step) >= i ? 'bg-forest-500' : 'bg-forest-100'
                }`}
              />
            ))}
          </div>

          <h1 className="text-2xl font-bold text-forest-900">{t('auth.title')}</h1>
          <p className="text-sm text-forest-500 mt-1">{t('auth.subtitle')}</p>

          <div className="mt-6">
            {step === 'phone' && (
              <div className="space-y-4 animate-fade-in">
                <div>
                  <label className="label">{t('auth.name')}</label>
                  <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder={t('auth.namePlaceholder')} autoComplete="name" />
                </div>
                <div>
                  <label className="label">{t('auth.phone')}</label>
                  <div className="relative">
                    <Phone size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-forest-400" />
                    <input
                      className="input pl-10"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder={t('auth.phonePlaceholder')}
                      inputMode="tel"
                      autoComplete="tel"
                    />
                  </div>
                </div>
                <div>
                  <label className="label">{t('auth.city')}</label>
                  <select className="input" value={city} onChange={(e) => setCity(e.target.value)}>
                    {CITIES.map((c) => (
                      <option key={c} value={c}>{t(`city.${c}`)}</option>
                    ))}
                  </select>
                </div>
                <button onClick={handleContinue} disabled={!phone.trim() || busy} className="btn-primary w-full">
                  {t('auth.continue')}
                  <ArrowRight size={18} />
                </button>
              </div>
            )}

            {step === 'role' && (
              <div className="space-y-3 animate-fade-in">
                <p className="text-sm font-medium text-forest-700 mb-3">{t('auth.selectRoleDesc')}</p>
                <RoleCard icon={<UserIcon size={20} />} title={t('auth.asCustomer')} desc={t('auth.asCustomerDesc')} disabled={busy} onClick={() => handleRoleSelect('customer')} />
                <RoleCard icon={<Wrench size={20} />} title={t('auth.asProvider')} desc={t('auth.asProviderDesc')} disabled={busy} onClick={() => handleRoleSelect('provider')} />
                <button onClick={() => setStep('phone')} disabled={busy} className="btn-ghost w-full mt-2 text-sm">
                  <ArrowLeft size={16} /> {t('common.back')}
                </button>
              </div>
            )}

            {step === 'otp' && (
              <div className="space-y-4 animate-fade-in">
                <div className="flex items-center gap-3 p-3 rounded-lg bg-sand-50 border border-sand-100">
                  <ShieldCheck size={20} className="text-sand-600 shrink-0" />
                  <p className="text-xs text-sand-800">{otpMessage}</p>
                </div>
                <div>
                  <label className="label">{t('auth.otp')}</label>
                  <input
                    className="input text-center text-lg tracking-widest"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder={t('auth.otpPlaceholder')}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                  />
                </div>
                {name && (
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-forest-50">
                    <Avatar name={name} color="#2e6150" size={36} />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-forest-800 truncate">{name}</p>
                      <p className="text-xs text-forest-500">{normalizedPhone} • {t(`city.${city}`)}</p>
                    </div>
                  </div>
                )}
                <button onClick={handleVerify} disabled={busy || otp.length !== 6} className="btn-primary w-full">
                  {busy ? t('common.loading') : t('auth.verify')}
                  <ArrowRight size={18} />
                </button>
                <button onClick={() => setStep('role')} disabled={busy} className="btn-ghost w-full text-sm">
                  <ArrowLeft size={16} /> {t('common.back')}
                </button>
              </div>
            )}
          </div>

          {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          {busy && <p className="mt-3 text-center text-xs text-forest-500">{t('common.loading')}</p>}
        </div>
      </div>
    </div>
  );
}

function RoleCard({ icon, title, desc, onClick, disabled }: { icon: React.ReactNode; title: string; desc: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="group flex items-center gap-4 w-full p-4 rounded-xl border border-forest-200 text-left hover:border-forest-400 hover:bg-forest-50 transition-all active:scale-[0.99] disabled:opacity-60"
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-forest-100 text-forest-700 group-hover:bg-forest-600 group-hover:text-white transition-colors">
        {icon}
      </span>
      <span className="flex-1 min-w-0">
        <span className="block font-semibold text-forest-900">{title}</span>
        <span className="block text-sm text-forest-500">{desc}</span>
      </span>
      <ArrowRight size={18} className="text-forest-300 group-hover:text-forest-600 transition-colors" />
    </button>
  );
}
