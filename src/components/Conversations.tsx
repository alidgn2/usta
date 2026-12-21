import { BlockControl } from '@/components/BlockControl';
import { blockText, useBlocks } from '@/help/blocks';
import { ReportCase } from './ReportCase';
import { useCounts } from '@/hooks/useCounts';
import { Unread } from './InboxCounts';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, MessageCircle, MessageSquare, Send } from 'lucide-react';
import { useI18n } from '@/i18n/context';
import { useSession } from '@/session/context';
import {
  fetchConversations,
  fetchConversationMessages,
  fetchOfferDisplay,
  sendMessage,
  type Conversation,
} from '@/data/api';
import { logoUrl } from '@/lib/images';
import { Avatar } from '@/components/Avatar';
import type { Message } from '@/types';
import { local } from '@/help/topics';
import { relativeTime } from '@/lib/format';
import { supabase } from '@/lib/supabase';

const earlierLabel = local('Ranije poruke', 'Önceki mesajlar', 'Earlier messages', 'Предыдущие сообщения');
const lastOf = <T,>(items: T[] | undefined): T | undefined => items?.[items.length - 1];

export function Conversations({
  role,
  initialOffer,
}: {
  initialOffer?: string;
  role: 'customer' | 'provider';
}) {
  const { user } = useSession();
  const { t, lang } = useI18n();
  const [threads, setThreads] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<Record<string, Message[]>>({});
  const [logos, setLogos] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [pageSize, setPageSize] = useState(100);
  const [earlier, setEarlier] = useState(false);
  const { counts, previews, refresh: refreshCounts } = useCounts();
  const requested = useRef(initialOffer);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const refreshVersion = useRef(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const nearBottom = useRef(true);
  const previousThread = useRef<string | null>(null);
  const userId = user?.id;

  const refresh = useCallback(async () => {
    if (!userId || document.hidden) return;
    const version = ++refreshVersion.current;
    try {
      const conversations = await fetchConversations(role);
      if (version !== refreshVersion.current) return;
      const current = conversations.find(c => c.offerId === selected);
      const history = current ? await fetchConversationMessages(
        [current.offerId, ...(current.legacyThreadId ? [current.legacyThreadId] : [])], pageSize,
      ) : undefined;
      if (version !== refreshVersion.current) return;
      setThreads(conversations);
      if (requested.current) {
        if (conversations.some(c => c.offerId === requested.current)) setSelected(requested.current);
        requested.current = undefined;
      }
      if (current && history) {
        setMessages({ [current.offerId]: history.messages });
        setEarlier(history.earlier);
      } else if (selected) {
        setSelected(null);
        setMessages({});
      }
      setError('');
    } catch {
      if (version === refreshVersion.current) setError(t('msg.loadError'));
    } finally {
      if (version === refreshVersion.current) setLoading(false);
    }
  }, [role, t, userId, selected, pageSize]);

  // Logo lookups must not delay messages or repeat for each new message.
  const requestIds = JSON.stringify([...new Set(threads.map(thread => thread.requestId))].sort());
  useEffect(() => {
    if (role !== 'customer') return;
    let active = true;
    const ids: string[] = JSON.parse(requestIds);
    void Promise.all(ids.map(id => fetchOfferDisplay(id).catch(() => ({})))).then(displays => {
      if (active) setLogos(Object.fromEntries(displays.flatMap(display =>
        Object.entries(display).flatMap(([id, value]) => value.logoPath ? [[id, value.logoPath]] : []),
      )));
    });
    return () => { active = false; };
  }, [requestIds, role, userId]);

  useEffect(() => {
    const versionRef = refreshVersion;
    void refresh();
    const channel = supabase
      .channel(`conversations-${role}-${userId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, () => {
        void refresh();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'offers' }, () => {
        void refresh();
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') void refresh();
      });
    const timer = window.setInterval(() => {
      if (!document.hidden) void refresh();
    }, 12000);
    const onFocus = () => {
      void refresh();
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      versionRef.current++;
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
      void supabase.removeChannel(channel);
    };
  }, [refresh, role, userId]);

  const sortedThreads = useMemo(
    () =>
      [...threads].sort((a, b) => {
        const lastA = previews[a.offerId]?.sent_at ?? '';
        const lastB = previews[b.offerId]?.sent_at ?? '';
        return lastB.localeCompare(lastA);
      }),
    [threads, previews],
  );
  const activeThread = threads.find((thread) => thread.offerId === selected);
  const blocks = useBlocks(supabase);
  const limit = selected ? blocks.forOffer(selected) : undefined;
  const canSend =
    blocks.ready &&
    !blocks.busy &&
    !limit &&
    activeThread &&
    ['open', 'in_progress'].includes(activeThread.requestStatus);
  const activeMessages = selected ? (messages[selected] ?? []) : [];
  const lastMessage = lastOf(activeMessages);

  useLayoutEffect(() => {
    const panel = scrollRef.current;
    if (!panel || !selected) return;
    const changedThread = previousThread.current !== selected;
    if (changedThread || nearBottom.current || lastMessage?.senderId === userId)
      panel.scrollTop = panel.scrollHeight;
    if (changedThread) nearBottom.current = true;
    previousThread.current = selected;
  }, [selected, lastMessage?.id, lastMessage?.senderId, userId]);

  const unread = selected ? counts[selected] : 0;
  const marking = useRef('');
  const markVisible = useCallback(async () => {
    if (
      !selected ||
      !lastMessage ||
      !unread ||
      !nearBottom.current ||
      document.hidden ||
      !document.hasFocus() ||
      !scrollRef.current?.clientHeight ||
      marking.current === lastMessage.id
    )
      return;
    marking.current = lastMessage.id;
    try {
      const { error } = await supabase.rpc('priskoci_read_through', {
        p_offer: selected,
        p_message: lastMessage.id,
      });
      if (!error) refreshCounts();
    } finally {
      if (marking.current === lastMessage.id) marking.current = '';
    }
  }, [lastMessage, selected, unread, refreshCounts]);
  useEffect(() => {
    const frame = requestAnimationFrame(() => void markVisible());
    window.addEventListener('focus', markVisible);
    document.addEventListener('visibilitychange', markVisible);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('focus', markVisible);
      document.removeEventListener('visibilitychange', markVisible);
    };
  }, [markVisible]);

  const openThread = (id: string) => {
    if (selected === id) return;
    setMessages({});
    setPageSize(100);
    setEarlier(false);
    previousThread.current = null;
    nearBottom.current = true;
    setSelected(id);
  };

  const handleSend = async () => {
    if (!selected || !userId || sending || !canSend) return;
    const original = drafts[selected];
    const value = original?.trim();
    if (!value) return;
    setSending(true);
    try {
      const sent = await sendMessage(userId, selected, value);
      setDrafts((previous) => previous[selected] === original ? { ...previous, [selected]: '' } : previous);
      refreshCounts();
      if (previousThread.current !== selected) return;
      nearBottom.current = true;
      if (sent)
        setMessages((previous) => ({
          ...previous,
          [selected]: [...(previous[selected] ?? []).filter((item) => item.id !== sent.id), sent],
        }));
      await refresh();
    } catch {
      void blocks.refresh();
      setError(t('msg.sendError'));
    } finally {
      setSending(false);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-forest-900 mb-6">{t('dash.messages')}</h1>
      {error && (
        <p role="alert" className="text-sm text-red-600 mb-4">
          {error}
        </p>
      )}
      {loading ? (
        <p>{t('common.loading')}</p>
      ) : threads.length === 0 ? (
        <div className="card py-16 px-5 text-center text-forest-500">
          <MessageSquare size={32} className="mx-auto mb-3 text-forest-300" />
          <p>{t('msg.noConversations')}</p>
        </div>
      ) : (
        <div className="card overflow-hidden flex h-[calc(100dvh-225px)] md:h-[min(680px,calc(100dvh-210px))] min-h-[260px]">
          <div
            className={`${selected ? 'hidden md:flex' : 'flex'} flex-col w-full md:w-52 lg:w-72 xl:w-80 shrink-0 md:border-r border-forest-100`}
          >
            <div className="px-4 py-4 border-b border-forest-100">
              <p className="font-semibold text-forest-900">{t('msg.conversations')}</p>
              {!activeThread && <p className="text-xs text-forest-500 mt-1">{t('msg.selectHint')}</p>}
            </div>
            <div className="overflow-y-auto min-h-0 flex-1">
              {sortedThreads.map((thread) => {
                const row = blocks.forOffer(thread.offerId);
                const last = row ? undefined : previews[thread.offerId];
                return (
                  <button
                    key={thread.offerId}
                    onClick={() => openThread(thread.offerId)}
                    aria-pressed={selected === thread.offerId}
                    className={`w-full flex gap-3 px-4 py-4 text-left border-b border-forest-50 hover:bg-forest-50 transition-colors ${selected === thread.offerId ? 'bg-forest-50' : ''}`}
                  >
                    <Avatar
                      name={thread.otherName || '?'}
                      color="#306552"
                      imageUrl={logoUrl(logos[thread.offerId])}
                      size={42}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex justify-between gap-2">
                        <span className="font-semibold text-sm text-forest-900 truncate">
                          {thread.otherName}
                        </span>
                        <Unread offer={thread.offerId} />
                        {last?.sent_at && (
                          <span className="text-xs text-forest-600 shrink-0">
                            {relativeTime(last.sent_at, lang)}
                          </span>
                        )}
                      </span>
                      <span className="block text-xs text-forest-500 truncate mt-1">
                        {thread.requestTitle}
                      </span>
                      <span className="block text-sm text-forest-600 truncate mt-1">
                        {row
                          ? row.block_id
                            ? blockText.blocked[lang]
                            : blockText.unavailable[lang]
                          : last?.preview || t('msg.startConversation')}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          {activeThread ? (
            <section className="flex flex-col flex-1 min-w-0" aria-label={activeThread.otherName}>
              <div className="flex items-center gap-1 lg:gap-3 px-2 lg:px-4 py-3 border-b border-forest-100 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setSelected(null);
                    setPageSize(100);
                    setEarlier(false);
                    previousThread.current = null;
                  }}
                  className="md:hidden grid place-items-center size-11 shrink-0 -ml-2 text-forest-700"
                  aria-label={t('msg.backToConversations')}
                >
                  <ArrowLeft size={20} />
                </button>
                <Avatar
                  name={activeThread.otherName || '?'}
                  color="#306552"
                  imageUrl={logoUrl(logos[activeThread.offerId])}
                  size={40}
                />
                <div className="min-w-0">
                  <p className="font-semibold text-forest-900 truncate">{activeThread.otherName}</p>
                  <p className="text-xs text-forest-500 truncate">{activeThread.requestTitle}</p>
                </div>
                <div className="ml-auto flex items-center shrink-0">
                  <BlockControl
                    blocks={blocks}
                    offer={activeThread.offerId}
                    name={activeThread.otherName}
                    compact
                  />
                  <ReportCase
                    key={activeThread.offerId}
                    name={activeThread.otherName}
                    title={activeThread.requestTitle}
                    offer={activeThread.offerId}
                  />
                </div>
              </div>
              <div
                ref={scrollRef}
                onScroll={(event) => {
                  const el = event.currentTarget;
                  nearBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 100;
                  if (nearBottom.current) void markVisible();
                }}
                className="flex-1 min-h-0 overflow-y-auto overscroll-contain bg-[#f6f8f6] px-4 sm:px-6 py-5 space-y-3"
                aria-label={t('dash.messages')}
              >
                {earlier && (
                  <button type="button" className="btn-ghost mx-auto flex text-sm" onClick={() => {
                    nearBottom.current = false;
                    setPageSize(n => n + 100);
                  }}>{earlierLabel[lang]}</button>
                )}
                {activeMessages.length === 0 && !messages[activeThread.offerId] && !error && (
                  <p role="status" className="text-center text-forest-600">{t('common.loading')}</p>
                )}
                {activeMessages.length === 0 && messages[activeThread.offerId] && (
                  <p className="text-center text-sm text-forest-500 mt-6">{t('msg.startConversation')}</p>
                )}
                {activeMessages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex ${message.senderId === userId ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-2.5 text-sm break-words whitespace-pre-wrap ${message.senderId === userId ? 'bg-[#235441] text-white rounded-br-sm' : 'bg-white text-forest-900 border border-forest-100 rounded-bl-sm'}`}
                    >
                      {message.text}
                      <span className="block text-xs opacity-70 mt-1">
                        {relativeTime(message.createdAt, lang)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
              {canSend ? (
                <form
                  className="flex gap-2 p-3 sm:p-4 border-t border-forest-100 bg-white shrink-0"
                  onSubmit={(event) => {
                    event.preventDefault();
                    void handleSend();
                  }}
                >
                  <input
                    className="input flex-1 min-w-0 rounded-full bg-forest-50 border-transparent"
                    value={drafts[activeThread.offerId] ?? ''}
                    onChange={(event) =>
                      setDrafts((old) => ({ ...old, [activeThread.offerId]: event.target.value }))
                    }
                    placeholder={t('msg.placeholder')}
                    aria-label={t('msg.placeholder')}
                    maxLength={4000}
                  />
                  <button
                    className="btn-primary rounded-full size-12 p-0"
                    disabled={sending || !drafts[activeThread.offerId]?.trim()}
                    aria-label={t('common.send')}
                  >
                    <Send size={18} />
                  </button>
                </form>
              ) : (
                <p
                  className="p-4 border-t border-forest-100 bg-white text-sm text-forest-600 text-center"
                  role="status"
                >
                  {blocks.error
                    ? blockText.error[lang]
                    : limit
                      ? limit.block_id
                        ? blockText.blocked[lang]
                        : blockText.unavailable[lang]
                      : !blocks.ready || blocks.busy
                        ? '…'
                        : t(
                            activeThread.requestStatus === 'completed'
                              ? 'msg.closedCompleted'
                              : 'msg.closedCancelled',
                          )}
                </p>
              )}
            </section>
          ) : (
            <div className="hidden md:flex flex-1 flex-col items-center justify-center text-center px-6 text-forest-500">
              <MessageCircle size={36} className="text-forest-300 mb-3" />
              <p className="font-medium text-forest-800">{t('msg.chooseConversation')}</p>
              <p className="text-sm mt-1">{t('msg.selectHint')}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
