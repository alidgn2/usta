import { useMemo, useState, type ReactNode } from 'react';
import { I18nContext, type I18nContextValue } from '@/i18n/context';
import { translate, languageLabels } from '@/i18n/translations';
import { DEFAULT_LANG } from '@/constants';
import type { Language } from '@/types';

const VALID_ROUTES = new Set(['landing', 'how', 'auth', 'customer', 'provider', 'admin']);

function getInitialRoute(): string {
  if (typeof window === 'undefined') return 'landing';
  const hash = window.location.hash.slice(1);
  const route = hash.replace(/^\\/+/, '').split('?')[0];
  return VALID_ROUTES.has(route) ? route : 'landing';
}

export function AppProviders({ children }: { children: (args: { route: string; navigate: (r: string) => void }) => ReactNode }) {
  const [lang, setLang] = useState<Language>(() => {
    const stored = typeof localStorage !== 'undefined' ? localStorage.getItem('usta-lang') : null;
    return (stored && stored in languageLabels ? stored : DEFAULT_LANG) as Language;
  });
  const [route, setRoute] = useState<string>(getInitialRoute);

  const i18n: I18nContextValue = useMemo(() => ({
    lang,
    setLang: (l) => {
      setLang(l);
      try { localStorage.setItem('usta-lang', l); } catch { /* noop */ }
    },
    t: (key: string) => translate(lang, key),
  }), [lang]);

  const navigate = (r: string) => {
    setRoute(r);
    try { window.location.hash = r; } catch { /* noop */ }
    window.scrollTo({ top: 0 });
  };

  return (
    <I18nContext.Provider value={i18n}>
      {children({ route, navigate })}
    </I18nContext.Provider>
  );
}
