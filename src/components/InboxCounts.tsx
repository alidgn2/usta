import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useSession } from '@/session/context';
import { useI18n } from '@/i18n/context';
import { supabase } from '@/lib/supabase';
import { local } from '@/help/topics';

type Panel = 'customer' | 'provider';
type Entry = { offer_id: string; panel: Panel; unread: number };
const Inbox = createContext({ counts: {} as Record<string, number>, total: 0, refresh: () => {} });
export const useCounts = () => useContext(Inbox);

export function InboxCounts({ panel, children }: { panel: Panel; children: ReactNode }) {
  const owner = useSession().user?.id;
  const [snapshot, set] = useState<{ owner: string; entries: Entry[] }>();
  const seq = useRef(0);
  const refresh = useCallback(async () => {
    if (!owner || document.hidden) return;
    const id = ++seq.current;
    const { data, error } = await supabase.rpc('priskoci_mobile_inbox');
    if (!error && id === seq.current && Array.isArray(data)) set({ owner, entries: data });
  }, [owner]);
  useEffect(() => {
    if (!owner) return;
    const sequence = seq;
    void refresh();
    const channel = supabase.channel('web-inbox-' + owner)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, refresh)
      .subscribe(status => { if (status === 'SUBSCRIBED') void refresh(); });
    const timer = window.setInterval(refresh, 15000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      sequence.current++;
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
      void supabase.removeChannel(channel);
    };
  }, [owner, refresh]);
  const value = useMemo(() => {
    const entries = snapshot && snapshot.owner === owner ? snapshot.entries.filter(e => e.panel === panel) : [];
    const counts = Object.fromEntries(entries.map(e => [e.offer_id, e.unread]));
    return { counts, total: entries.reduce((n, e) => n + e.unread, 0), refresh };
  }, [owner, panel, refresh, snapshot]);
  return <Inbox.Provider value={value}>{children}</Inbox.Provider>;
}

export function Unread({ offer }: { offer?: string }) {
  const { lang } = useI18n();
  const { counts, total } = useCounts();
  const n = offer ? counts[offer] : total;
  if (!n) return null;
  return <span className="ml-auto inline-flex min-w-5 shrink-0 items-center justify-center rounded-full bg-forest-700 px-1.5 py-0.5 text-xs font-bold text-white ring-1 ring-white">
    <span className="sr-only">{local('Nepročitano', 'Okunmamış mesaj', 'Unread messages', 'Непрочитанные')[lang]} </span>{n > 99 ? '99+' : n}
  </span>;
}
