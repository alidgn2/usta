import { useCallback, useEffect, useState } from 'react';

export function useDashboardTab<T extends string>(role: string, allowed: readonly T[], fallback: T): [T, (tab: T) => void] {
  const read = useCallback((): T => {
    const [route, query = ''] = window.location.hash.slice(1).split('?');
    const tab = new URLSearchParams(query).get('tab');
    return route === role && tab && allowed.includes(tab as T) ? tab as T : fallback;
  }, [role, allowed, fallback]);
  const [tab, setTab] = useState<T>(read);
  useEffect(() => {
    const sync = () => setTab(read());
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, [read]);
  const navigate = (next: T) => {
    setTab(next);
    const hash = next === fallback ? role : `${role}?tab=${encodeURIComponent(next)}`;
    if (window.location.hash.slice(1) !== hash) window.location.hash = hash;
    window.scrollTo({ top: 0 });
  };
  return [tab, navigate];
}
