import { useEffect, useMemo, useState } from 'react';
import {
  FilePlus2, Inbox, MessageSquare, Star, TrendingUp, ArrowRight,
  Check, X, MapPin, Calendar, Wallet, Eye, AlertCircle,
} from 'lucide-react';
import { useI18n } from '@/i18n/context';
import { useSession } from '@/session/context';
import { useDataStore } from '@/data/dataStore';
import { useToasts } from '@/hooks/useToasts';
import { CATEGORIES, CITIES, OFFER_FEE_EUR } from '@/constants';
import type { ServiceRequest, Offer } from '@/types';
import { CustomerSidebar, type CustomerTab } from '@/components/DashLayout';
import { Modal } from '@/components/Modal';
import { EmptyState } from '@/components/Feedback';
import { CategoryIcon } from '@/components/CategoryIcon';
import { RequestStatusBadge, OfferStatusBadge, VerificationBadge, Stars, DemoBadge } from '@/components/Badges';
import { Avatar } from '@/components/Avatar';
import { formatEur, formatDate, relativeTime } from '@/lib/format';
import { createRequest as createRequestApi, fetchMyRequests, fetchOffersForRequest, type CreateRequestInput } from '@/data/api';

export function CustomerDashboard() {
  const [tab, setTab] = useState<CustomerTab>('overview');

  return (
    <CustomerSidebar tab={tab} onTab={setTab}>
      {tab === 'overview' && <Overview onTab={setTab} />}
      {tab === 'create' && <CreateRequest onDone={() => setTab('requests')} />}
      {tab === 'requests' && <MyRequests onView={() => {}} />}
      {tab === 'messages' && <Messages />}
      {tab === 'reviews' && <Reviews />}
      {tab === 'profile' && <Profile />}
    </CustomerSidebar>
  );
}

function Overview({ onTab }: { onTab: (t: CustomerTab) => void }) {
  const { t } = useI18n();
  const { user } = useSession();
  const store = useDataStore();
  const myRequests = store.requests.filter((r) => r.customerId === user?.id);
  const openCount = myRequests.filter((r) => r.status === 'open').length;
  const totalOffers = myRequests.reduce((sum, r) => sum + store.offers.filter((o) => o.requestId === r.id).length, 0);
  const completed = myRequests.filter((r) => r.status === 'completed').length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-forest-900">{t('auth.welcome')}, {user?.name}</h1>
        <p className="text-sm text-forest-500 mt-1">{t('dash.overview')}</p>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <StatCard icon={<Inbox size={20} />} label={t('dash.myRequests')} value={String(myRequests.length)} sub={`${openCount} ${t('req.open').toLowerCase()}`} />
        <StatCard icon={<MessageSquare size={20} />} label={t('dash.offers')} value={String(totalOffers)} />
        <StatCard icon={<Check size={20} />} label={t('req.completed')} value={String(completed)} />
      </div>

      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-forest-900">{t('dash.createRequest')}</h2>
          <button onClick={() => onTab('create')} className="btn-primary text-sm px-4 py-2">
            <FilePlus2 size={16} /> {t('dash.createRequest')}
          </button>
        </div>
        {myRequests.length === 0 ? (
          <EmptyState icon={<Inbox size={40} />} title={t('req.empty')} description={t('app.description')} action={
            <button onClick={() => onTab('create')} className="btn-primary">{t('req.emptyCta')}</button>
          } />
        ) : (
          <div className="space-y-2">
            {myRequests.slice(0, 3).map((r) => (
              <button key={r.id} onClick={() => onTab('requests')} className="flex items-center gap-3 w-full p-3 rounded-lg hover:bg-forest-50 transition-colors text-left">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-forest-100 text-forest-700 shrink-0">
                  <CategoryIcon category={r.category} className="size-5" />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-medium text-forest-900 truncate">{r.title}</span>
                  <span className="block text-xs text-forest-500">{t(`city.${r.city}`)} • {relativeTime(r.createdAt)}</span>
                </span>
                <RequestStatusBadge status={r.status} />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: string; sub?: string }) {
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-forest-100 text-forest-700">{icon}</span>
      </div>
      <p className="mt-3 font-display text-2xl font-bold text-forest-900">{value}</p>
      <p className="text-xs text-forest-500 mt-0.5">{label}{sub && ` · ${sub}`}</p>
    </div>
  );
}

function CreateRequest({ onDone }: { onDone: () => void }) {
  const { t } = useI18n();
  const { user } = useSession();
  const [saving, setSaving] = useState(false);
  const { toast } = useToasts();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>('plumbing');
  const [city, setCity] = useState<string>(user?.city ?? 'podgorica');
  const [description, setDescription] = useState('');
  const [preferredDate, setPreferredDate] = useState('');
  const [budget, setBudget] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);

  const handleSubmit = async () => {
    if (!title.trim() || !description.trim() || !user || saving) return;
    setSaving(true);
    const input: CreateRequestInput = {
      customerId: user.id,
      title: title.trim(),
      category,
      city,
      description: description.trim(),
      preferredDate: preferredDate || new Date().toISOString().slice(0, 10),
      budget: budget ? Number(budget) : undefined,
      photoUrls: [],
    };
    try {
      const created = await createRequestApi(user.id, input);
      if (!created) throw new Error('Talep kaydedilemedi. Supabase izinlerini ve veritabanını kontrol edelim.');
      toast(t('req.created'), 'success');
      onDone();
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Talep oluşturulamadı.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-forest-900 mb-6">{t('dash.createRequest')}</h1>
      <div className="card p-6 space-y-5">
        <div>
          <label className="label">{t('req.title')}</label>
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t('req.titlePlaceholder')} />
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="label">{t('req.category')}</label>
            <select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{t(`cat.${c}`)}</option>)}
            </select>
          </div>
          <div>
            <label className="label">{t('req.city')}</label>
            <select className="input" value={city} onChange={(e) => setCity(e.target.value)}>
              {CITIES.map((c) => <option key={c} value={c}>{t(`city.${c}`)}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label className="label">{t('req.description')}</label>
          <textarea className="input min-h-[120px] resize-y" value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t('req.descriptionPlaceholder')} />
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="label">{t('req.preferredDate')}</label>
            <input type="date" className="input" value={preferredDate} onChange={(e) => setPreferredDate(e.target.value)} />
          </div>
          <div>
            <label className="label">{t('req.budget')}</label>
            <input type="number" className="input" value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="€" min={0} />
          </div>
        </div>
        <div>
          <label className="label">{t('req.photos')}</label>
          <div className="flex gap-2 flex-wrap">
            {photos.map((p, i) => (
              <div key={i} className="relative h-20 w-20 rounded-lg bg-forest-100 flex items-center justify-center">
                <span className="text-xs text-forest-500">{i + 1}</span>
                <button onClick={() => setPhotos((prev) => prev.filter((_, idx) => idx !== i))} className="absolute -top-1.5 -right-1.5 h-5 w-5 rounded-full bg-red-500 text-white flex items-center justify-center">
                  <X size={12} />
                </button>
              </div>
            ))}
            {photos.length < 3 && (
              <button onClick={() => setPhotos((p) => [...p, `demo-photo-${p.length + 1}`])} className="h-20 w-20 rounded-lg border-2 border-dashed border-forest-200 flex items-center justify-center text-forest-400 hover:border-forest-400 hover:text-forest-600 transition-colors">
                <FilePlus2 size={20} />
              </button>
            )}
          </div>
          <p className="text-xs text-forest-400 mt-1.5">{t('req.photosHint')}</p>
        </div>
        <button onClick={handleSubmit} disabled={!title.trim() || !description.trim() || saving} className="btn-primary w-full">
          {saving ? t('common.loading') : t('req.submit')}
          <ArrowRight size={18} />
        </button>
      </div>
    </div>
  );
}

function MyRequests({ onView }: { onView: (r: ServiceRequest) => void }) {
  const { t } = useI18n();
  const { user } = useSession();
  const store = useDataStore();
  const { toast } = useToasts();
  const [selected, setSelected] = useState<ServiceRequest | null>(null);

  const myRequests = useMemo(
    () => store.requests.filter((r) => r.customerId === user?.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [store.requests, user?.id],
  );

  if (myRequests.length === 0) {
    return (
      <div>
        <h1 className="text-2xl font-bold text-forest-900 mb-6">{t('dash.myRequests')}</h1>
        <EmptyState icon={<Inbox size={40} />} title={t('req.empty')} />
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-forest-900 mb-6">{t('dash.myRequests')}</h1>
      <div className="space-y-3">
        {myRequests.map((r) => {
          const reqOffers = store.offers.filter((o) => o.requestId === r.id);
          return (
            <div key={r.id} className="card p-5 hover:shadow-card-hover transition-shadow">
              <div className="flex items-start gap-4">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-forest-100 text-forest-700 shrink-0">
                  <CategoryIcon category={r.category} className="size-5" />
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-forest-900 truncate">{r.title}</h3>
                      <div className="flex items-center gap-2 mt-1 text-xs text-forest-500 flex-wrap">
                        <span className="flex items-center gap-1"><MapPin size={12} />{t(`city.${r.city}`)}</span>
                        <span className="flex items-center gap-1"><Calendar size={12} />{formatDate(r.preferredDate)}</span>
                        {r.budget && <span className="flex items-center gap-1"><Wallet size={12} />{formatEur(r.budget)}</span>}
                        <span>· {relativeTime(r.createdAt)}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {r.isDemo && <DemoBadge />}
                      <RequestStatusBadge status={r.status} />
                    </div>
                  </div>
                  <p className="text-sm text-forest-600 mt-2 line-clamp-2">{r.description}</p>
                  <div className="flex items-center justify-between mt-3 pt-3 border-t border-forest-50">
                    <span className="text-sm text-forest-600">
                      <span className="font-semibold text-forest-800">{reqOffers.length}</span> {t('req.offersCount')}
                    </span>
                    <button onClick={() => setSelected(r)} className="btn-secondary text-sm px-3 py-1.5">
                      <Eye size={14} /> {t('common.viewDetails')}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {selected && (
        <RequestDetailModal
          request={selected}
          onClose={() => setSelected(null)}
          onAction={(msg) => { toast(msg, 'success'); }}
        />
      )}
    </div>
  );
}

function RequestDetailModal({ request, onClose, onAction }: { request: ServiceRequest; onClose: () => void; onAction: (msg: string) => void }) {
  const { t } = useI18n();
  const store = useDataStore();
  const { user } = useSession();
  const [activeOffer, setActiveOffer] = useState<Offer | null>(null);

  const reqOffers = store.offers.filter((o) => o.requestId === request.id);

  const handleAccept = (offer: Offer) => {
    store.updateOffer(offer.id, { status: 'accepted' });
    store.updateRequest(request.id, { status: 'in_progress' });
    // decline other offers
    reqOffers.filter((o) => o.id !== offer.id && o.status === 'pending').forEach((o) => store.updateOffer(o.id, { status: 'declined' }));
    onAction(t('offer.accepted'));
    setActiveOffer(null);
  };

  const handleDecline = (offer: Offer) => {
    store.updateOffer(offer.id, { status: 'declined' });
    onAction(t('offer.declined'));
    setActiveOffer(null);
  };

  return (
    <Modal open onClose={onClose} title={request.title} size="lg">
      <div className="space-y-5">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="badge bg-forest-100 text-forest-700"><CategoryIcon category={request.category} className="size-3" /> {t(`cat.${request.category}`)}</span>
          <span className="flex items-center gap-1 text-sm text-forest-500"><MapPin size={14} />{t(`city.${request.city}`)}</span>
          <RequestStatusBadge status={request.status} />
          {request.isDemo && <DemoBadge />}
        </div>
        <p className="text-sm text-forest-700 leading-relaxed">{request.description}</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
          <div><p className="text-xs text-forest-400">{t('req.preferredDate')}</p><p className="font-medium text-forest-800">{formatDate(request.preferredDate)}</p></div>
          {request.budget && <div><p className="text-xs text-forest-400">{t('req.budget')}</p><p className="font-medium text-forest-800">{formatEur(request.budget)}</p></div>}
          <div><p className="text-xs text-forest-400">{t('req.offersCount')}</p><p className="font-medium text-forest-800">{reqOffers.length}</p></div>
        </div>

        <div>
          <h4 className="font-semibold text-forest-900 mb-3">{t('dash.offers')} ({reqOffers.length})</h4>
          {reqOffers.length === 0 ? (
            <EmptyState icon={<MessageSquare size={32} />} title={t('offer.empty')} />
          ) : (
            <div className="space-y-3">
              {reqOffers.map((o) => {
                const profile = store.profiles.find((p) => p.userId === o.providerId);
                const providerUser = store.users.find((u) => u.id === o.providerId);
                const accepted = o.status === 'accepted';
                return (
                  <div key={o.id} className={`rounded-xl border p-4 ${accepted ? 'border-forest-300 bg-forest-50/50' : 'border-forest-100'}`}>
                    <div className="flex items-start gap-3">
                      {providerUser && <Avatar name={providerUser.name} color={providerUser.avatarColor} size={40} />}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-semibold text-forest-900 truncate">{profile?.businessName ?? providerUser?.name}</p>
                            {profile && <div className="flex items-center gap-2 mt-0.5"><Stars rating={profile.rating} size={12} /><VerificationBadge status={profile.verification} /></div>}
                          </div>
                          <OfferStatusBadge status={o.status} />
                        </div>
                        <p className="text-sm text-forest-600 mt-2">{o.message}</p>
                        <div className="flex items-center gap-4 mt-3 text-sm">
                          <span className="font-display text-lg font-bold text-forest-900">{formatEur(o.price)}</span>
                          <span className="text-forest-500">{o.estimatedDays} {t('offer.estimatedDays').toLowerCase()}</span>
                        </div>
                        {o.status === 'pending' && (
                          <div className="flex gap-2 mt-3">
                            <button onClick={() => handleAccept(o)} className="btn-primary text-sm px-4 py-2"><Check size={16} /> {t('offer.accept')}</button>
                            <button onClick={() => handleDecline(o)} className="btn-secondary text-sm px-4 py-2"><X size={16} /> {t('offer.decline')}</button>
                            <button onClick={() => setActiveOffer(o)} className="btn-ghost text-sm px-4 py-2"><MessageSquare size={16} /> {t('offer.contact')}</button>
                          </div>
                        )}
                        {accepted && (
                          <div className="mt-3 p-3 rounded-lg bg-forest-100 text-sm text-forest-700">
                            <p className="font-medium">{t('msg.consent')}</p>
                            <p className="mt-1 text-forest-600">{providerUser?.phone} {providerUser?.email && `· ${providerUser.email}`}</p>
                            <button onClick={() => setActiveOffer(o)} className="btn-secondary text-sm px-3 py-1.5 mt-2"><MessageSquare size={14} /> {t('dash.messages')}</button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {activeOffer && (
          <MessageModal
            threadId={request.id}
            otherUserId={activeOffer.providerId}
            myId={user!.id}
            onClose={() => setActiveOffer(null)}
            onSent={() => onAction(t('common.send'))}
          />
        )}
      </div>
    </Modal>
  );
}

function Messages() {
  const { t } = useI18n();
  const { user } = useSession();
  const store = useDataStore();
  const myRequests = store.requests.filter((r) => r.customerId === user?.id);
  const threads = myRequests
    .map((r) => ({
      request: r,
      messages: store.messages.filter((m) => m.threadId === r.id).sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    }))
    .filter((x) => x.messages.length > 0);

  return (
    <div>
      <h1 className="text-2xl font-bold text-forest-900 mb-6">{t('dash.messages')}</h1>
      {threads.length === 0 ? (
        <EmptyState icon={<MessageSquare size={40} />} title={t('msg.empty')} />
      ) : (
        <div className="space-y-3">
          {threads.map(({ request, messages }) => {
            const otherMsg = messages.find((m) => m.senderId !== user?.id);
            const provider = store.users.find((u) => u.id === otherMsg?.senderId);
            return (
              <div key={request.id} className="card p-4">
                <p className="font-medium text-forest-900 text-sm">{request.title}</p>
                <p className="text-xs text-forest-500">{provider?.name}</p>
                <div className="mt-3 space-y-2">
                  {messages.map((m) => {
                    const mine = m.senderId === user?.id;
                    return (
                      <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                        <span className={`max-w-[80%] rounded-lg px-3 py-2 text-sm ${mine ? 'bg-forest-600 text-white' : 'bg-forest-100 text-forest-800'}`}>
                          {m.text}
                          <span className={`block text-[10px] mt-1 ${mine ? 'text-forest-100' : 'text-forest-400'}`}>{relativeTime(m.createdAt)}</span>
                        </span>
                      </div>
                    );
                  })}
                </div>
                <MessageInput threadId={request.id} myId={user!.id} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function MessageInput({ threadId, myId }: { threadId: string; myId: string }) {
  const { t } = useI18n();
  const store = useDataStore();
  const [text, setText] = useState('');
  return (
    <div className="flex gap-2 mt-3">
      <input
        className="input flex-1"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={t('msg.placeholder')}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && text.trim()) {
            store.createMessage({ threadId, senderId: myId, text: text.trim() });
            setText('');
          }
        }}
      />
      <button
        onClick={() => { if (text.trim()) { store.createMessage({ threadId, senderId: myId, text: text.trim() }); setText(''); } }}
        className="btn-primary px-4"
      >
        <ArrowRight size={18} />
      </button>
    </div>
  );
}

function MessageModal({ threadId, otherUserId, myId, onClose, onSent }: { threadId: string; otherUserId: string; myId: string; onClose: () => void; onSent: () => void }) {
  const { t } = useI18n();
  const store = useDataStore();
  const [text, setText] = useState('');
  const messages = store.messages.filter((m) => m.threadId === threadId).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const other = store.users.find((u) => u.id === otherUserId);

  return (
    <Modal open onClose={onClose} title={other?.name ?? t('dash.messages')}>
      <div className="space-y-3 min-h-[200px]">
        {messages.length === 0 && <p className="text-sm text-forest-400 text-center py-8">{t('msg.empty')}</p>}
        {messages.map((m) => {
          const mine = m.senderId === myId;
          return (
            <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <span className={`max-w-[80%] rounded-lg px-3 py-2 text-sm ${mine ? 'bg-forest-600 text-white' : 'bg-forest-100 text-forest-800'}`}>
                {m.text}
                <span className={`block text-[10px] mt-1 ${mine ? 'text-forest-100' : 'text-forest-400'}`}>{relativeTime(m.createdAt)}</span>
              </span>
            </div>
          );
        })}
      </div>
      <div className="flex gap-2 mt-4">
        <input
          className="input flex-1"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t('msg.placeholder')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && text.trim()) {
              store.createMessage({ threadId, senderId: myId, text: text.trim() });
              setText('');
              onSent();
            }
          }}
        />
        <button
          onClick={() => { if (text.trim()) { store.createMessage({ threadId, senderId: myId, text: text.trim() }); setText(''); onSent(); } }}
          className="btn-primary px-4"
        >
          {t('common.send')}
        </button>
      </div>
    </Modal>
  );
}

function Reviews() {
  const { t } = useI18n();
  const { user } = useSession();
  const store = useDataStore();
  const { toast } = useToasts();
  const [reviewTarget, setReviewTarget] = useState<{ requestId: string; providerId: string } | null>(null);

  const completedReqs = store.requests.filter((r) => r.customerId === user?.id && r.status === 'completed');
  const myReviews = store.reviews.filter((r) => r.customerId === user?.id);

  const alreadyReviewed = (reqId: string) => myReviews.some((r) => r.requestId === reqId);

  return (
    <div>
      <h1 className="text-2xl font-bold text-forest-900 mb-6">{t('dash.reviews')}</h1>
      <div className="space-y-4">
        <div>
          <h2 className="font-semibold text-forest-800 mb-2">{t('review.submit')}</h2>
          {completedReqs.length === 0 ? (
            <EmptyState icon={<Star size={40} />} title={t('req.completed')} />
          ) : (
            <div className="space-y-2">
              {completedReqs.map((r) => {
                const accepted = store.offers.find((o) => o.requestId === r.id && o.status === 'accepted');
                const provider = store.users.find((u) => u.id === accepted?.providerId);
                const reviewed = alreadyReviewed(r.id);
                const review = myReviews.find((rv) => rv.requestId === r.id);
                return (
                  <div key={r.id} className="card p-4 flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-forest-100 text-forest-700 shrink-0">
                      <CategoryIcon category={r.category} className="size-5" />
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-forest-900 truncate">{r.title}</p>
                      <p className="text-xs text-forest-500">{provider?.name}</p>
                      {review && <Stars rating={review.rating} size={12} />}
                    </div>
                    {!reviewed ? (
                      <button onClick={() => setReviewTarget({ requestId: r.id, providerId: accepted!.providerId })} className="btn-primary text-sm px-3 py-2">
                        <Star size={14} /> {t('review.submit')}
                      </button>
                    ) : (
                      <DemoBadge />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
        {myReviews.length > 0 && (
          <div>
            <h2 className="font-semibold text-forest-800 mb-2">{t('dash.reviews')}</h2>
            <div className="space-y-2">
              {myReviews.map((rv) => {
                const req = store.requests.find((r) => r.id === rv.requestId);
                const provider = store.users.find((u) => u.id === rv.providerId);
                return (
                  <div key={rv.id} className="card p-4">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-forest-900">{req?.title}</p>
                      <Stars rating={rv.rating} size={12} />
                    </div>
                    <p className="text-sm text-forest-600 mt-1">{rv.comment}</p>
                    <p className="text-xs text-forest-400 mt-1">{provider?.name} · {relativeTime(rv.createdAt)}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {reviewTarget && (
        <ReviewModal
          target={reviewTarget}
          onClose={() => setReviewTarget(null)}
          onSubmit={(rating, comment) => {
            store.createReview({ ...reviewTarget, customerId: user!.id, rating, comment });
            toast(t('review.submitted'), 'success');
            setReviewTarget(null);
          }}
        />
      )}
    </div>
  );
}

function ReviewModal({ target, onClose, onSubmit }: { target: { requestId: string; providerId: string }; onClose: () => void; onSubmit: (rating: number, comment: string) => void }) {
  const { t } = useI18n();
  const store = useDataStore();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const req = store.requests.find((r) => r.id === target.requestId);
  const provider = store.users.find((u) => u.id === target.providerId);

  return (
    <Modal open onClose={onClose} title={t('review.submit')}>
      <div className="space-y-4">
        <div className="p-3 rounded-lg bg-forest-50">
          <p className="text-sm font-medium text-forest-900">{req?.title}</p>
          <p className="text-xs text-forest-500">{provider?.name}</p>
        </div>
        <div>
          <label className="label">{t('review.rating')}</label>
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} onClick={() => setRating(n)} className="transition-transform hover:scale-110 active:scale-95">
                <Star size={32} className={n <= rating ? 'fill-sand-400 text-sand-400' : 'text-forest-200'} />
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="label">{t('review.comment')}</label>
          <textarea className="input min-h-[100px] resize-y" value={comment} onChange={(e) => setComment(e.target.value)} />
        </div>
        <button onClick={() => onSubmit(rating, comment.trim() || '—')} className="btn-primary w-full">{t('review.submit')}</button>
      </div>
    </Modal>
  );
}

function Profile() {
  const { t } = useI18n();
  const { user } = useSession();
  if (!user) return null;
  return (
    <div className="max-w-lg">
      <h1 className="text-2xl font-bold text-forest-900 mb-6">{t('dash.profile')}</h1>
      <div className="card p-6">
        <div className="flex items-center gap-4">
          <Avatar name={user.name} color={user.avatarColor} size={64} />
          <div>
            <p className="font-semibold text-lg text-forest-900">{user.name}</p>
            <p className="text-sm text-forest-500">{t('role.customer')}</p>
          </div>
        </div>
        <div className="mt-6 space-y-3 text-sm">
          <Row label={t('auth.phone')} value={user.phone} />
          <Row label={t('auth.city')} value={t(`city.${user.city}`)} />
          {user.email && <Row label="Email" value={user.email} />}
        </div>
        {user.isDemo && <p className="mt-4 text-xs text-sand-600 flex items-center gap-1.5"><AlertCircle size={14} />{t('footer.demoNote')}</p>}
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between border-b border-forest-50 pb-2">
      <span className="text-forest-500">{label}</span>
      <span className="font-medium text-forest-800">{value}</span>
    </div>
  );
}
