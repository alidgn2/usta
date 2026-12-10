import { useCallback, useEffect, useRef, useState } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import { useI18n } from '@/i18n/context';
import { useSession } from '@/session/context';
import { fetchMyRequests, fetchOffersForProvider, fetchOffersForRequest, fetchRequestById, fetchMessagesForThread, sendMessage } from '@/data/api';
import type { Message, ServiceRequest } from '@/types';
import { relativeTime } from '@/lib/format';
import { supabase } from '@/lib/supabase';

export function Conversations({ role }: { role: 'customer' | 'provider' }) {
  const { user } = useSession();
  const { t, lang } = useI18n();
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [messages, setMessages] = useState<Record<string, Message[]>>({});
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState<string | null>(null);
  const refreshVersion = useRef(0);
  const userId = user?.id;

  const refresh = useCallback(async () => {
    if (!userId) return;
    const version = ++refreshVersion.current;
    try {
      let threads: ServiceRequest[];
      if (role === 'customer') {
        const rows = await fetchMyRequests(userId, true);
        const offers = await Promise.all(rows.map((r) => fetchOffersForRequest(r.id, true)));
        threads = rows.filter((_, index) => offers[index].some((o) => o.status === 'accepted'));
      } else {
        const offers = await fetchOffersForProvider(userId, true);
        const rows = await Promise.all(offers.filter((o) => o.status === 'accepted').map((o) => fetchRequestById(o.requestId, true)));
        threads = rows.filter((row): row is ServiceRequest => row !== null);
      }
      const pairs = await Promise.all(threads.map(async (r) => [r.id, await fetchMessagesForThread(r.id)] as const));
      if (version !== refreshVersion.current) return;
      setRequests(threads);
      setMessages(Object.fromEntries(pairs));
      setError('');
    } catch {
      if (version === refreshVersion.current) setError(t('msg.loadError'));
    } finally {
      if (version === refreshVersion.current) setLoading(false);
    }
  }, [role, t, userId]);

  useEffect(() => {
    const versionRef = refreshVersion;
    void refresh();
    const channel = supabase.channel(`conversations-${userId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, () => { void refresh(); })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'offers' }, () => { void refresh(); })
      .subscribe((status) => { if (status === 'SUBSCRIBED') void refresh(); });
    const timer = window.setInterval(() => { void refresh(); }, 5000);
    const onFocus = () => { void refresh(); };
    window.addEventListener('focus', onFocus);
    return () => {
      versionRef.current++;
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
      void supabase.removeChannel(channel);
    };
  }, [refresh, userId]);

  const handleSend = async (id: string) => {
    const value = drafts[id]?.trim();
    if (!value || !userId || sending) return;
    setSending(id);
    try {
      await sendMessage(userId, id, value);
      setDrafts((previous) => ({ ...previous, [id]: '' }));
      await refresh();
    } catch {
      setError(t('msg.sendError'));
    } finally {
      setSending(null);
    }
  };

  return <div>
    <h1 className="text-2xl font-bold text-forest-900 mb-6">{t('dash.messages')}</h1>
    {error && <p role="alert" className="text-sm text-red-600 mb-4">{error}</p>}
    {loading ? <p>{t('common.loading')}</p> : requests.length === 0 ? <div className="text-forest-500 flex gap-2"><MessageSquare size={20} />{t('msg.empty')}</div> :
      <div className="space-y-4">{requests.map((request) => <div key={request.id} className="card p-4">
        <p className="font-medium text-forest-900">{request.title}</p>
        <div className="mt-3 space-y-2">{(messages[request.id] ?? []).map((message) => <div key={message.id} className={`flex ${message.senderId === userId ? 'justify-end' : 'justify-start'}`}><span className={`max-w-[80%] rounded-lg px-3 py-2 text-sm ${message.senderId === userId ? 'bg-forest-600 text-white' : 'bg-forest-100 text-forest-800'}`}>{message.text}<span className="block text-xs opacity-70">{relativeTime(message.createdAt, lang)}</span></span></div>)}</div>
        <form className="flex gap-2 mt-3" onSubmit={(event) => { event.preventDefault(); void handleSend(request.id); }}>
          <input className="input flex-1" value={drafts[request.id] ?? ''} onChange={(event) => setDrafts((old) => ({ ...old, [request.id]: event.target.value }))} placeholder={t('msg.placeholder')} maxLength={4000} />
          <button className="btn-primary px-4" disabled={sending !== null || !drafts[request.id]?.trim()} aria-label={t('common.send')}><Send size={18} /></button>
        </form>
      </div>)}</div>}
  </div>;
}
