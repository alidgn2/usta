import { useOfferTerms } from '@/help/useOfferTerms';
import { urgent } from '@/help/emergency';
import { PhoneCall, CircleHelp, Globe, LogOut, Menu, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useI18n } from '@/i18n/context';
import { useSession } from '@/session/context';
import { languageLabels } from '@/i18n/translations';
import type { Language } from '@/types';
import { Avatar } from './Avatar';
import { titles, topics, ui } from '@/help/topics';
import { fetchProviderProfile } from '@/data/api';
import { logoUrl } from '@/lib/images';
import { Brand } from './Brand';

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
      if (!user || current !== 'provider') { setProviderLogo(undefined); return; }
      fetchProviderProfile(user.id).then((profile) => { if (active) setProviderLogo(profile?.logoPath); }).catch(() => { if (active) setProviderLogo(undefined); });
    };
    updateLogo();
    window.addEventListener('provider-profile-updated', updateLogo);
    window.addEventListener('focus', updateLogo);
    return () => { active = false; window.removeEventListener('provider-profile-updated', updateLogo); window.removeEventListener('focus', updateLogo); };
  }, [user, current]);

  const navItems = user ? [] : [
    { key: 'landing', label: t('nav.home') },
    { key: 'how', label: t('nav.howItWorks') },
    { key: 'emergency', label: urgent.title[lang] },
    { key: 'help', label: ui.center[lang] },
  ];

  const go = (r: string) => {
    onNavigate(r);
    setMobileOpen(false);
  };
  const dashboardHome = current === 'provider' ? 'provider?tab=overview' : current === 'customer' ? 'customer' : user?.role;

  return (
    <header className="sticky print:hidden top-0 z-40 bg-white/90 backdrop-blur border-b border-forest-100">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <button onClick={() => go(dashboardHome ?? 'landing')} aria-label={t(user ? 'dash.overview' : 'nav.home')}><span className="hidden sm:inline"><Brand /></span><span className="sm:hidden"><Brand compact /></span></button>

          {/* Desktop nav */}
          <nav className="hidden lg:flex items-center gap-1">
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
          <div className="flex items-center gap-0.5 sm:gap-2">
            {user && <button aria-label={urgent.title[lang]} title={urgent.title[lang]} onClick={()=>go('emergency')} className="flex items-center gap-2 text-sm font-semibold text-orange-900 bg-orange-50 rounded-xl p-2"><PhoneCall size={17}/><span className="hidden lg:inline">{urgent.title[lang]}</span></button>}
            {user && <button type="button" className="p-2.5 text-forest-600 hover:bg-forest-50 rounded-lg" onClick={() => go('help')} aria-label={ui.center[lang]} title={ui.center[lang]}><CircleHelp size={20} /></button>}
            {/* Language */}
            <div className="relative">
              <button
                onClick={() => setLangOpen((o) => !o)}
                className="flex items-center gap-1 rounded-lg px-1 sm:px-2.5 py-2 text-sm font-medium text-forest-600 hover:bg-forest-50 transition-colors"
              >
                <Globe size={16} />
                <span>{languageLabels[lang]}</span>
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
                  onClick={() => go(dashboardHome ?? user.role)}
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
              <button onClick={() => go('auth')} className="btn-primary text-sm px-2 sm:px-4 py-2 whitespace-nowrap">
                {t('nav.signIn')}
              </button>
            )}

            {/* Mobile menu toggle */}
            {!user && <button onClick={() => setMobileOpen((o) => !o)} aria-label={mobileOpen ? t('common.close') : t('nav.menu')} aria-expanded={mobileOpen} className="lg:hidden rounded-lg p-2 sm:p-2.5 text-forest-600 hover:bg-forest-50">
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>}
          </div>
        </div>

        {/* Mobile nav */}
        {mobileOpen && !user && (
          <div className="lg:hidden border-t border-forest-100 py-2 animate-slide-up">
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
  const { t, lang } = useI18n();
  const terms = useOfferTerms();
  const { user } = useSession();
  return (
    <footer className="print:hidden border-t border-forest-100 bg-forest-50 mt-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10">
        <div className="flex flex-col sm:flex-row items-start justify-between gap-6">
          <div>
            <div className="mb-3"><Brand compact /></div>
            <p className="text-sm text-forest-500 max-w-xs">{t('app.description')}</p>
          </div>
          <nav aria-label={ui.center[lang]} className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 text-sm text-forest-700">
            {topics.map(key => <a key={key} className="min-h-11 flex items-center hover:underline" href={'#' + key}>{titles[key][lang]}</a>)}
            {!user && <button className="text-left min-h-11 hover:underline" onClick={() => onNavigate('how')}>{t('nav.howItWorks')}</button>}
          </nav>
        </div>
        <div className="mt-8 pt-6 border-t border-forest-100 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="text-xs text-forest-400">© {new Date().getFullYear()} PRISKOČI. {t('footer.rights')}</p>
          <p className="text-xs text-forest-400">{terms.title[lang] + (terms.launch ? ' · ' + terms.period[lang] : '')}</p>
        </div>
      </div>
    </footer>
  );
}
