import { useMemo, useState, type ReactNode } from 'react';
import { I18nContext, type I18nContextValue } from '@/i18n/context';
import { SessionContext, type SessionContextValue } from '@/session/context';
import { translate, languageLabels } from '@/i18n/translations';
import { DEFAULT_LANG } from '@/constants';
import type { Language, User } from '@/types';

export function AppProviders({ children }: { children: (args: { route: string; navigate: (r: string) => void }) => ReactNode }) {
  const [lang, setLang] = useState<Language>(() => {
    const stored = typeof localStorage !== 'undefined' ? localStorage.getItem('usta-lang') : null;
    return (stored && stored in languageLabels ? stored : DEFAULT_LANG) as Language;
  });
  const [user, setUser] = useState<User | null>(() => {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem('usta-user') : null;
    return raw ? (JSON.parse(raw) as User) : null;
  });
  const [route, setRoute] = useState<string>(() => {
    const hash = typeof window !== 'undefined' ? window.location.hash.replace('#', '') : '';
    return hash || 'landing';
  });

  const i18n: I18nContextValue = useMemo(() => ({
    lang,
    setLang: (l) => {
      setLang(l);
      try { localStorage.setItem('usta-lang', l); } catch { /* noop */ }
    },
    t: (key: string) => translate(lang, key),
  }), [lang]);

  const session: SessionContextValue = useMemo(() => ({
    user,
    signIn: (u) => {
      setUser(u);
      try { localStorage.setItem('usta-user', JSON.stringify(u)); } catch { /* noop */ }
    },
    signOut: () => {
      setUser(null);
      try { localStorage.removeItem('usta-user'); } catch { /* noop */ }
      navigate('landing');
    },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [user]);

  const navigate = (r: string) => {
    setRoute(r);
    try { window.location.hash = r; } catch { /* noop */ }
    window.scrollTo({ top: 0 });
  };

  return (
    <I18nContext.Provider value={i18n}>
      <SessionContext.Provider value={session}>
        {children({ route, navigate })}
      </SessionContext.Provider>
    </I18nContext.Provider>
  );
}
