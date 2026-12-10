import { Globe, LogOut, Menu, X, Wrench } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useI18n } from '@/i18n/context';
import { useSession } from '@/session/context';
import { languageLabels } from '@/i18n/translations';
import type { Language } from '@/types';
import { Avatar } from './Avatar';
import { Modal } from './Modal';
import { fetchProviderProfile } from '@/data/api';
import { logoUrl } from '@/lib/images';

interface HeaderProps {
  onNavigate: (route: string) => void;
  current: string;
}

export function Header({ onNavigate, current }: HeaderProps) {
  const { t, lang, setLang } = useI18n();
  const { user, signOut } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [providerLogo, setProviderLogo] = useState<string | undefined>();

  useEffect(() => {
    let active = true;
    const updateLogo = () => {
      if (user?.role !== 'provider') { setProviderLogo(undefined); return; }
      fetchProviderProfile(user.id).then((profile) => { if (active) setProviderLogo(profile?.logoPath); });
    };
    updateLogo();
    window.addEventListener('provider-profile-updated', updateLogo);
    window.addEventListener('focus', updateLogo);
    return () => { active = false; window.removeEventListener('provider-profile-updated', updateLogo); window.removeEventListener('focus', updateLogo); };
  }, [user?.id, user?.role]);

  const navItems = [
    { key: 'landing', label: t('nav.home') },
    { key: 'how', label: t('nav.howItWorks') },
  ];

  const go = (r: string) => {
    onNavigate(r);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-forest-100">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <button onClick={() => go('landing')} className="flex items-center gap-2 group">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-forest-600 text-white group-hover:bg-forest-700 transition-colors">
              <Wrench size={18} />
            </span>
            <span className="font-display text-xl font-extrabold text-forest-900 tracking-tight">
              PRISKO<span className="text-forest-500">ČI</span>
            </span>
          </button>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((n) => (
              <button
                key={n.key}
                onClick={() => go(n.key)}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  current === n.key ? 'text-forest-700 bg-forest-50' : 'text-forest-600 hover:text-forest-800 hover:bg-forest-50'
                }`}
              >
                {n.label}
              </button>
            ))}
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-2">
            {/* Language */}
            <div className="relative">
              <button
                onClick={() => setLangOpen((o) => !o)}
                className="flex items-center gap-1 rounded-lg px-2.5 py-2 text-sm font-medium text-forest-600 hover:bg-forest-50 transition-colors"
              >
                <Globe size={16} />
                <span className="hidden sm:inline">{languageLabels[lang]}</span>
              </button>
              {langOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setLangOpen(false)} />
                  <div className="absolute right-0 mt-1 z-20 w-36 rounded-lg border border-forest-100 bg-white py-1 shadow-lg animate-scale-in">
                    {(Object.keys(languageLabels) as Language[]).map((l) => (
                      <button
                        key={l}
                        onClick={() => { setLang(l); setLangOpen(false); }}
                        className={`flex w-full items-center justify-between px-3 py-2 text-sm transition-colors ${
                          lang === l ? 'bg-forest-50 text-forest-700 font-semibold' : 'text-forest-600 hover:bg-forest-50'
                        }`}
                      >
                        {languageLabels[l]}
                        {lang === l && <span className="h-1.5 w-1.5 rounded-full bg-forest-500" />}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {user ? (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => go(`${user.role}`)}
                  className="hidden sm:flex items-center gap-2 rounded-lg px-2 py-1 hover:bg-forest-50 transition-colors"
                >
                  <Avatar name={user.name} color={user.avatarColor} imageUrl={logoUrl(providerLogo)} size={32} />
                  <span className="text-sm font-medium text-forest-700 max-w-[120px] truncate">{user.name}</span>
                </button>
                <button onClick={signOut} className="rounded-lg p-2 text-forest-500 hover:bg-forest-50 hover:text-forest-700 transition-colors" title={t('auth.logout')}>
                  <LogOut size={18} />
                </button>
              </div>
            ) : (
              <button onClick={() => go('auth')} className="btn-primary text-sm px-4 py-2">
                {t('nav.signIn')}
              </button>
            )}

            {/* Mobile menu toggle */}
            <button onClick={() => setMobileOpen((o) => !o)} className="md:hidden rounded-lg p-2 text-forest-600 hover:bg-forest-50">
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile nav */}
        {mobileOpen && (
          <div className="md:hidden border-t border-forest-100 py-2 animate-slide-up">
            {navItems.map((n) => (
              <button key={n.key} onClick={() => go(n.key)} className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-forest-700 hover:bg-forest-50">
                {n.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </header>
  );
}

export function Footer({ onNavigate }: { onNavigate: (r: string) => void }) {
  const { t } = useI18n();
  const [info, setInfo] = useState<'contact' | 'terms' | 'privacy' | null>(null);
  return (
    <footer className="border-t border-forest-100 bg-forest-50 mt-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10">
        <div className="flex flex-col sm:flex-row items-start justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-forest-600 text-white">
                <Wrench size={14} />
              </span>
              <span className="font-display text-lg font-bold text-forest-900">PRISKOČI</span>
            </div>
            <p className="text-sm text-forest-500 max-w-xs">{t('app.description')}</p>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <button onClick={() => onNavigate('how')} className="text-forest-600 hover:text-forest-800">{t('footer.about')}</button>
            <button onClick={() => setInfo('contact')} className="text-forest-600 hover:text-forest-800">{t('footer.contact')}</button>
            <button onClick={() => setInfo('terms')} className="text-forest-600 hover:text-forest-800">{t('footer.terms')}</button>
            <button onClick={() => setInfo('privacy')} className="text-forest-600 hover:text-forest-800">{t('footer.privacy')}</button>
          </div>
        </div>
        <div className="mt-8 pt-6 border-t border-forest-100 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="text-xs text-forest-400">© {new Date().getFullYear()} PRISKOČI. {t('footer.rights')}</p>
          <p className="text-xs text-forest-400">{t('footer.demoNote')}</p>
        </div>
      </div>
      {info && <Modal open onClose={() => setInfo(null)} title={t(`footer.${info}`)} size="sm"><p className="text-sm text-forest-600">{t('footer.preparing')}</p></Modal>}
    </footer>
  );
}
