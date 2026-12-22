import { topics } from '@/help/topics';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { I18nContext, type I18nContextValue } from '@/i18n/context';
import { translate, languageLabels } from '@/i18n/translations';
import { DEFAULT_LANG } from '@/constants';
import type { Language } from '@/types';
import { useSession } from '@/session/context';

const VALID_ROUTES = new Set([...topics, 'emergency', 'landing', 'how', 'auth', 'reset-password', 'customer', 'provider', 'admin']);

// Read the callback before Supabase consumes its URL fragment.
const initialSignupCallback = typeof window !== 'undefined' && (
  new URLSearchParams(window.location.search).get('auth_callback') === 'signup' ||
  new URLSearchParams(window.location.search).get('auth_callback') === 'email_change' ||
  new URLSearchParams(window.location.hash.slice(1)).get('type') === 'signup'
);

function getInitialRoute(): string {
  if (typeof window === 'undefined') return 'landing';
  if (new URLSearchParams(window.location.search).get('auth_callback') === 'recovery' || new URLSearchParams(window.location.hash.slice(1)).get('type') === 'recovery') return 'reset-password';
  const hash = window.location.hash.slice(1);
  const route = hash.replace(/^\/+/, '').split('?')[0];
  return VALID_ROUTES.has(route) ? route : 'landing';
}

export function AppProviders({ children }: { children: (args: { route: string; navigate: (r: string) => void }) => ReactNode }) {
  const { user, loading, passwordRecovery } = useSession();
  const [signupCallback, setSignupCallback] = useState(initialSignupCallback);
  const [lang, setLang] = useState<Language>(() => {
    try {
      const stored = localStorage.getItem('usta-lang');
      return (stored && Object.prototype.hasOwnProperty.call(languageLabels, stored) ? stored : DEFAULT_LANG) as Language;
    } catch { return DEFAULT_LANG; }
  });
  const [route, setRoute] = useState<string>(getInitialRoute);

  useEffect(() => {
    const syncRoute = () => setRoute(getInitialRoute());
    window.addEventListener('hashchange', syncRoute);
    return () => window.removeEventListener('hashchange', syncRoute);
  }, []);

  useEffect(() => { document.documentElement.lang = lang === 'cnr' ? 'sr-Latn-ME' : lang; }, [lang]);

  useEffect(() => { if (passwordRecovery) setRoute('reset-password'); }, [passwordRecovery]);

  useEffect(() => {
    if (!signupCallback || loading || !user) return;
    const url = new URL(window.location.href);
    url.searchParams.delete('auth_callback');
    url.hash = user.role;
    window.history.replaceState(window.history.state, '', url);
    setRoute(user.role);
    setSignupCallback(false);
  }, [signupCallback, loading, user]);

  const i18n: I18nContextValue = useMemo(() => ({
    lang,
    setLang: (l) => {
      setLang(l);
      try { localStorage.setItem('usta-lang', l); } catch { /* noop */ }
    },
    t: (key: string) => translate(lang, key),
  }), [lang]);

  const navigate = (r: string) => {
    setRoute(r.split('?')[0]);
    try { window.location.hash = r; } catch { /* noop */ }
    window.scrollTo({ top: 0 });
  };

  return (
    <I18nContext.Provider value={i18n}>
      {children({ route, navigate })}
    </I18nContext.Provider>
  );
}
