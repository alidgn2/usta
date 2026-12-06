import { useState } from 'react';
import { ArrowRight, ArrowLeft, Phone, ShieldCheck, User as UserIcon, Wrench, LayoutDashboard } from 'lucide-react';
import { useI18n } from '@/i18n/context';
import { useSession } from '@/session/context';
import { useDataStore } from '@/data/dataStore';
import { CITIES } from '@/constants';
import type { UserRole } from '@/types';
import { Avatar } from '@/components/Avatar';

interface AuthProps {
  navigate: (r: string) => void;
}

export function Auth({ navigate }: AuthProps) {
  const { t, lang } = useI18n();
  const { signIn } = useSession();
  const store = useDataStore();

  const [step, setStep] = useState<'phone' | 'role' | 'otp'>('phone');
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [city, setCity] = useState<string>('podgorica');
  const [role, setRole] = useState<UserRole>('customer');
  const [otp, setOtp] = useState('');

  const handleContinue = () => {
    if (!phone.trim()) return;
    setStep('role');
  };

  const handleRoleSelect = (r: UserRole) => {
    setRole(r);
    setStep('otp');
  };

  const handleVerify = () => {
    // Demo OTP: accept anything (000000 shown as hint)
    if (role === 'admin') {
      const admin = store.users.find((u) => u.role === 'admin');
      if (admin) { signIn(admin); navigate('admin'); return; }
    }
    const newUser = store.createUser({ role, name: name || 'Novi korisnik', phone, city });
    signIn(newUser);
    navigate(role);
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-gradient-to-b from-forest-50 to-white">
      <div className="w-full max-w-md">
        <div className="card p-6 sm:p-8 animate-slide-up">
          {/* Progress dots */}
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
                  <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder={t('auth.namePlaceholder')} />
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
                <button onClick={handleContinue} disabled={!phone.trim()} className="btn-primary w-full">
                  {t('auth.continue')}
                  <ArrowRight size={18} />
                </button>
              </div>
            )}

            {step === 'role' && (
              <div className="space-y-3 animate-fade-in">
                <p className="text-sm font-medium text-forest-700 mb-3">{t('auth.selectRoleDesc')}</p>
                <RoleCard
                  icon={<UserIcon size={20} />}
                  title={t('auth.asCustomer')}
                  desc={t('auth.asCustomerDesc')}
                  onClick={() => handleRoleSelect('customer')}
                />
                <RoleCard
                  icon={<Wrench size={20} />}
                  title={t('auth.asProvider')}
                  desc={t('auth.asProviderDesc')}
                  onClick={() => handleRoleSelect('provider')}
                />
                <RoleCard
                  icon={<LayoutDashboard size={20} />}
                  title={t('auth.asAdmin')}
                  desc={t('auth.asAdminDesc')}
                  onClick={() => handleRoleSelect('admin')}
                />
                <button onClick={() => setStep('phone')} className="btn-ghost w-full mt-2 text-sm">
                  <ArrowLeft size={16} /> {t('common.back')}
                </button>
              </div>
            )}

            {step === 'otp' && (
              <div className="space-y-4 animate-fade-in">
                <div className="flex items-center gap-3 p-3 rounded-lg bg-sand-50 border border-sand-100">
                  <ShieldCheck size={20} className="text-sand-600 shrink-0" />
                  <p className="text-xs text-sand-800">{t('auth.otpSent')}</p>
                </div>
                <div>
                  <label className="label">{t('auth.otp')}</label>
                  <input
                    className="input text-center text-lg tracking-widest"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    placeholder={t('auth.otpPlaceholder')}
                    inputMode="numeric"
                    maxLength={6}
                  />
                </div>
                {name && (
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-forest-50">
                    <Avatar name={name} color="#2e6150" size={36} />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-forest-800 truncate">{name}</p>
                      <p className="text-xs text-forest-500">{phone} • {t(`city.${city}`)}</p>
                    </div>
                  </div>
                )}
                <button onClick={handleVerify} className="btn-primary w-full">
                  {t('auth.verify')}
                  <ArrowRight size={18} />
                </button>
                <button onClick={() => setStep('role')} className="btn-ghost w-full text-sm">
                  <ArrowLeft size={16} /> {t('common.back')}
                </button>
              </div>
            )}
          </div>
        </div>
        {lang === 'cnr' && (
          <p className="text-center text-xs text-forest-400 mt-4">
            Za demo pristup administratoru: izaberite „Administrator".
          </p>
        )}
      </div>
    </div>
  );
}

function RoleCard({ icon, title, desc, onClick }: { icon: React.ReactNode; title: string; desc: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="group flex items-center gap-4 w-full p-4 rounded-xl border border-forest-200 text-left hover:border-forest-400 hover:bg-forest-50 transition-all active:scale-[0.99]"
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
