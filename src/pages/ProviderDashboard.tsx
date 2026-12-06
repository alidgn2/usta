import { useEffect, useMemo, useState } from 'react';
import {
  Inbox, FilePlus2, MessageSquare, Wallet, TrendingUp, ArrowRight,
  MapPin, Calendar, Check, Eye, AlertCircle, Star, Wrench, Send, ShieldCheck,
} from 'lucide-react';
import { useI18n } from '@/i18n/context';
import { useSession } from '@/session/context';
import { useDataStore } from '@/data/dataStore';
import { useToasts } from '@/hooks/useToasts';
import { CATEGORIES, CITIES, OFFER_FEE_EUR } from '@/constants';
import type { ServiceRequest, Offer } from '@/types';
import { ProviderSidebar, type ProviderTab } from '@/components/DashLayout';
import { Modal } from '@/components/Modal';
import { EmptyState } from '@/components/Feedback';
import { CategoryIcon } from '@/components/CategoryIcon';
import { RequestStatusBadge, OfferStatusBadge, VerificationBadge, Stars, DemoBadge } from '@/components/Badges';
import { Avatar } from '@/components/Avatar';
import { formatEur, formatDate, relativeTime } from '@/lib/format';
import { fetchProviderProfile, fetchOpenRequestsForProvider, fetchOffersForProvider, createOffer as createOfferApi, updateProviderProfile as updateProviderProfileApi, createProviderProfileRow } from '@/data/api';

export function ProviderDashboard() {
  const [tab, setTab] = useState<ProviderTab>('overview');
  return (
    <ProviderSidebar tab={tab} onTab={setTab}>
      {tab === 'overview' && <Overview onTab={setTab} />}
      {tab === 'browse' && <BrowseRequests />}
      {tab === 'offers' && <SentOffers />}
      {tab === 'messages' && <Messages />}
      {tab === 'payments' && <Payments />}
      {tab === 'profile' && <ProfileView />}
    </ProviderSidebar>
  );
}

function Overview({ onTab }: { onTab: (t: ProviderTab) => void }) {
  const { t } = useI18n();
  const { user } = useSession();
  const store = useDataStore();
  const profile = store.profiles.find((p) => p.userId === user?.id);
  const myOffers = store.offers.filter((o) => o.providerId === user?.id);
  const accepted = myOffers.filter((o) => o.status === 'accepted').length;
  const spent = myOffers.reduce((s, o) => s + o.feeAmount, 0);

  // relevant open requests in coverage area + categories
  const relevant = store.requests.filter((r) =>
    r.status === 'open' &&
    profile?.coverageAreas.includes(r.city) &&
    profile?.categories.includes(r.category),
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-forest-900">{t('auth.welcome')}, {user?.name}</h1>
        <p className="text-sm text-forest-500 mt-1">{profile?.businessName}</p>
      </div>

      {profile && <VerificationBadge status={profile.verification} />}

      <div className="grid sm:grid-cols-3 gap-4">
        <StatCard icon={<FilePlus2 size={20} />} label={t('dash.sentOffers')} value={String(myOffers.length)} />
        <StatCard icon={<Check size={20} />} label={t('offer.accept')} value={String(accepted)} />
        <StatCard icon={<Wallet size={20} />} label={t('dash.payments')} value={formatEur(spent)} />
      </div>

      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-forest-900">{t('dash.browseRequests')}</h2>
          <button onClick={() => onTab('browse')} className="btn-primary text-sm px-4 py-2">
            <Inbox size={16} /> {relevant.length} {t('req.open').toLowerCase()}
          </button>
        </div>
        {relevant.length === 0 ? (
          <EmptyState icon={<Inbox size={40} />} title={t('req.empty')} />
        ) : (
          <div className="space-y-2">
            {relevant.slice(0, 3).map((r) => {
              const alreadySent = myOffers.some((o) => o.requestId === r.id);
              return (
                <button key={r.id} onClick={() => onTab('browse')} className="flex items-center gap-3 w-full p-3 rounded-lg hover:bg-forest-50 transition-colors text-left">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-forest-100 text-forest-700 shrink-0">
                    <CategoryIcon category={r.category} className="size-5" />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm font-medium text-forest-900 truncate">{r.title}</span>
                    <span className="block text-xs text-forest-500">{t(`city.${r.city}`)} • {relativeTime(r.createdAt)}</span>
                  </span>
                  {alreadySent && <DemoBadge />}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="card p-5">
      <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-forest-100 text-forest-700">{icon}</span>
      <p className="mt-3 font-display text-2xl font-bold text-forest-900">{value}</p>
      <p className="text-xs text-forest-500 mt-0.5">{label}</p>
    </div>
  );
}

function BrowseRequests() {
  const { t } = useI18n();
  const { user } = useSession();
  const { toast } = useToasts();
  const [profile, setProfile] = useState<import('@/types').ProviderProfile | null>(null);
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [myOffers, setMyOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [offerTarget, setOfferTarget] = useState<ServiceRequest | null>(null);
  const [filterCat, setFilterCat] = useState<string>('all');
  const [filterCity, setFilterCity] = useState<string>('all');

  const refresh = async () => {
    if (!user) return;
    setLoading(true);
    const providerProfile = await fetchProviderProfile(user.id);
    setProfile(providerProfile);
    if (providerProfile) {
      const [openRequests, offers] = await Promise.all([
        fetchOpenRequestsForProvider(providerProfile),
        fetchOffersForProvider(user.id),
      ]);
      setRequests(openRequests);
      setMyOffers(offers);
    } else {
      setRequests([]);
      setMyOffers([]);
    }
    setLoading(false);
  };

  useEffect(() => { refresh(); }, [user?.id]);

  const visibleRequests = useMemo(() => requests.filter((r) => {
    if (filterCat !== 'all' && r.category !== filterCat) return false;
    if (filterCity !== 'all' && r.city !== filterCity) return false;
    return true;
  }), [requests, filterCat, filterCity]);

  const hasSent = (reqId: string) => myOffers.some((o) => o.requestId === reqId);

  return (
    <div>
      <h1 className="text-2xl font-bold text-forest-900 mb-6">{t('dash.browseRequests')}</h1>
      <div className="card p-4 mb-4 flex flex-wrap gap-3">
        <div className="flex-1 min-w-[140px]"><select className="input" value={filterCat} onChange={(e) => setFilterCat(e.target.value)}><option value="all">{t('common.all')} — {t('req.category')}</option>{CATEGORIES.map((cat) => <option key={cat} value={cat}>{t(`cat.${cat}`)}</option>)}</select></div>
        <div className="flex-1 min-w-[140px]"><select className="input" value={filterCity} onChange={(e) => setFilterCity(e.target.value)}><option value="all">{t('common.all')} — {t('req.city')}</option>{CITIES.map((city) => <option key={city} value={city}>{t(`city.${city}`)}</option>)}</select></div>
      </div>
      {loading ? <p className="text-sm text-forest-500 py-8 text-center">{t('common.loading')}</p> : !profile || profile.categories.length === 0 || profile.coverageAreas.length === 0 ? (
        <EmptyState icon={<Wrench size={40} />} title={t('prov.businessName')} description={t('prov.coverage')} />
      ) : visibleRequests.length === 0 ? (
        <EmptyState icon={<Inbox size={40} />} title={t('req.empty')} />
      ) : (
        <div className="space-y-3">
          {visibleRequests.map((r) => {
            const sent = hasSent(r.id);
            return <div key={r.id} className="card p-5 hover:shadow-card-hover transition-shadow">
              <div className="flex items-start gap-4">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-forest-100 text-forest-700 shrink-0"><CategoryIcon category={r.category} className="size-5" /></span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2"><div className="min-w-0"><h3 className="font-semibold text-forest-900 truncate">{r.title}</h3><div className="flex items-center gap-2 mt-1 text-xs text-forest-500 flex-wrap"><span className="flex items-center gap-1"><MapPin size={12} />{t(`city.${r.city}`)}</span><span className="flex items-center gap-1"><Calendar size={12} />{formatDate(r.preferredDate)}</span>{r.budget && <span className="flex items-center gap-1"><Wallet size={12} />{formatEur(r.budget)}</span>}<span>· {relativeTime(r.createdAt)}</span></div></div></div>
                  <p className="text-sm text-forest-600 mt-2 line-clamp-2">{r.description}</p>
                  <div className="flex items-center justify-end mt-3 pt-3 border-t border-forest-50">
                    {sent ? <span className="badge bg-forest-100 text-forest-700"><Check size={12} /> {t('offer.alreadySent')}</span> : <button onClick={() => setOfferTarget(r)} className="btn-primary text-sm px-4 py-2"><Send size={14} /> {t('offer.send')}</button>}
                  </div>
                </div>
              </div>
            </div>;
          })}
        </div>
      )}
      {offerTarget && <OfferModal request={offerTarget} onClose={() => setOfferTarget(null)} onSent={async () => { toast(t('offer.sent'), 'success'); setOfferTarget(null); await refresh(); }} />}
    </div>
  );
}
function OfferModal({ request, onClose, onSent }: { request: ServiceRequest; onClose: () => void; onSent: () => void | Promise<void> }) {
  const { t } = useI18n();
  const { user } = useSession();
  const [price, setPrice] = useState('');
  const [days, setDays] = useState('1');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSend = async () => {
    if (!price.trim() || !user || saving || Number(price) < 0) return;
    setSaving(true);
    setError('');
    const result = await createOfferApi(user.id, {
      requestId: request.id,
      price: Number(price),
      estimatedDays: Math.max(1, Number(days) || 1),
      message: message.trim() || '—',
    });
    setSaving(false);
    if (result.error || !result.offer) {
      setError(result.error === 'already_sent' ? t('offer.alreadySent') : result.error ?? 'Teklif gönderilemedi.');
      return;
    }
    await onSent();
  };

  return (
    <Modal open onClose={onClose} title={t('offer.send')}>
      <div className="space-y-4">
        <div className="p-3 rounded-lg bg-forest-50"><p className="text-sm font-medium text-forest-900">{request.title}</p><p className="text-xs text-forest-500">{t(`cat.${request.category}`)} · {t(`city.${request.city}`)}</p></div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label">{t('offer.yourPrice')} (€)</label><input type="number" className="input" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="0" min={0} /></div>
          <div><label className="label">{t('offer.estimatedDays')}</label><input type="number" className="input" value={days} onChange={(e) => setDays(e.target.value)} min={1} /></div>
        </div>
        <div><label className="label">{t('offer.yourMessage')}</label><textarea className="input min-h-[90px] resize-y" value={message} onChange={(e) => setMessage(e.target.value)} /></div>
        <div className="p-3 rounded-lg bg-sand-50 border border-sand-100 flex items-start gap-2"><Wallet size={18} className="text-sand-600 shrink-0 mt-0.5" /><div><p className="text-sm font-medium text-sand-800">{t('offer.fee')}: {formatEur(OFFER_FEE_EUR)}</p><p className="text-xs text-sand-700 mt-0.5">Şimdilik test aşamasında teklif gönderimi ücretsizdir. Gerçek tahsilat henüz etkin değil.</p></div></div>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <button onClick={handleSend} disabled={!price.trim() || saving} className="btn-primary w-full">{saving ? t('common.loading') : t('offer.send')} <ArrowRight size={18} /></button>
      </div>
    </Modal>
  );
}
function SentOffers() {
  const { t } = useI18n();
  const { user } = useSession();
  const store = useDataStore();
  const myOffers = store.offers.filter((o) => o.providerId === user?.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  if (myOffers.length === 0) {
    return (
      <div>
        <h1 className="text-2xl font-bold text-forest-900 mb-6">{t('dash.sentOffers')}</h1>
        <EmptyState icon={<FilePlus2 size={40} />} title={t('offer.empty')} />
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-forest-900 mb-6">{t('dash.sentOffers')}</h1>
      <div className="space-y-3">
        {myOffers.map((o) => {
          const req = store.requests.find((r) => r.id === o.requestId);
          if (!req) return null;
          return (
            <div key={o.id} className="card p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-forest-100 text-forest-700 shrink-0">
                    <CategoryIcon category={req.category} className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold text-forest-900 truncate">{req.title}</p>
                    <p className="text-xs text-forest-500">{t(`city.${req.city}`)} · {relativeTime(o.createdAt)}</p>
                    <p className="text-sm text-forest-600 mt-1 line-clamp-1">{o.message}</p>
                  </div>
                </div>
                <OfferStatusBadge status={o.status} />
              </div>
              <div className="flex items-center justify-between mt-3 pt-3 border-t border-forest-50">
                <span className="font-display text-lg font-bold text-forest-900">{formatEur(o.price)}</span>
                <span className="text-xs text-forest-500">{o.estimatedDays} {t('offer.estimatedDays').toLowerCase()} · {formatEur(o.feeAmount)} {t('offer.fee').toLowerCase()}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Messages() {
  const { t } = useI18n();
  const { user } = useSession();
  const store = useDataStore();
  const myOffers = store.offers.filter((o) => o.providerId === user?.id);
  const acceptedReqIds = myOffers.filter((o) => o.status === 'accepted').map((o) => o.requestId);
  const threads = acceptedReqIds
    .map((rid) => ({
      request: store.requests.find((r) => r.id === rid)!,
      messages: store.messages.filter((m) => m.threadId === rid).sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    }))
    .filter((x) => x.request);

  return (
    <div>
      <h1 className="text-2xl font-bold text-forest-900 mb-6">{t('dash.messages')}</h1>
      {threads.length === 0 ? (
        <EmptyState icon={<MessageSquare size={40} />} title={t('msg.empty')} />
      ) : (
        <div className="space-y-3">
          {threads.map(({ request, messages }) => (
            <div key={request.id} className="card p-4">
              <p className="font-medium text-forest-900 text-sm">{request.title}</p>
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
                {messages.length === 0 && <p className="text-xs text-forest-400">{t('msg.empty')}</p>}
              </div>
              <MessageInput threadId={request.id} myId={user!.id} />
            </div>
          ))}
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
      <button onClick={() => { if (text.trim()) { store.createMessage({ threadId, senderId: myId, text: text.trim() }); setText(''); } }} className="btn-primary px-4">
        <ArrowRight size={18} />
      </button>
    </div>
  );
}

function Payments() {
  const { t } = useI18n();
  const { user } = useSession();
  const store = useDataStore();
  const myPayments = store.payments.filter((p) => p.providerId === user?.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const total = myPayments.reduce((s, p) => s + p.amount, 0);

  return (
    <div>
      <h1 className="text-2xl font-bold text-forest-900 mb-6">{t('dash.payments')}</h1>
      <div className="card p-5 mb-4">
        <p className="text-sm text-forest-500">{t('admin.totalRevenue')}</p>
        <p className="font-display text-3xl font-bold text-forest-900 mt-1">{formatEur(total)}</p>
        <p className="text-xs text-sand-600 mt-1 flex items-center gap-1"><AlertCircle size={12} />{t('offer.feeNote')}</p>
      </div>
      <div className="card divide-y divide-forest-50">
        {myPayments.length === 0 ? (
          <EmptyState icon={<Wallet size={40} />} title={t('offer.empty')} />
        ) : (
          myPayments.map((p) => {
            const req = store.requests.find((r) => r.id === p.requestId);
            return (
              <div key={p.id} className="flex items-center justify-between p-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-forest-900 truncate">{req?.title ?? '—'}</p>
                  <p className="text-xs text-forest-500">{relativeTime(p.createdAt)} · {t('offer.fee')}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-semibold text-forest-900">{formatEur(p.amount)}</p>
                  <span className="badge bg-forest-100 text-forest-600">{t('common.demo')}</span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

function ProfileView() {
  const { t } = useI18n();
  const { user } = useSession();
  const { toast } = useToasts();
  const [profile, setProfile] = useState<import('@/types').ProviderProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);

  const refresh = async () => {
    if (!user) return;
    const result = await fetchProviderProfile(user.id);
    setProfile(result);
    setLoading(false);
  };

  useEffect(() => { refresh(); }, [user?.id]);
  if (!user) return null;

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-forest-900 mb-6">{t('dash.profile')}</h1>
      {loading ? <p className="text-sm text-forest-500">{t('common.loading')}</p> : !profile ? (
        <div className="card p-6 text-center"><Wrench size={40} className="mx-auto text-forest-300" /><p className="mt-4 text-forest-700">{t('prov.businessName')}</p><button onClick={() => setEditing(true)} className="btn-primary mt-4">{t('common.save')}</button></div>
      ) : (
        <div className="card p-6">
          <div className="flex items-center gap-4"><Avatar name={user.name} color={user.avatarColor} size={64} /><div className="flex-1 min-w-0"><p className="font-semibold text-lg text-forest-900">{profile.businessName || user.name}</p><p className="text-sm text-forest-500">{user.name}</p><div className="flex items-center gap-2 mt-1"><Stars rating={profile.rating} size={12} /><VerificationBadge status={profile.verification} /></div></div></div>
          <p className="text-sm text-forest-600 mt-4 leading-relaxed">{profile.bio}</p>
          <div className="grid sm:grid-cols-2 gap-4 mt-5">
            <div><p className="text-xs text-forest-400 mb-2">{t('prov.categories')}</p><div className="flex flex-wrap gap-1.5">{profile.categories.map((cat) => <span key={cat} className="badge bg-forest-100 text-forest-700"><CategoryIcon category={cat} className="size-3" />{t(`cat.${cat}`)}</span>)}</div></div>
            <div><p className="text-xs text-forest-400 mb-2">{t('prov.coverage')}</p><div className="flex flex-wrap gap-1.5">{profile.coverageAreas.map((city) => <span key={city} className="badge bg-forest-50 text-forest-600 border border-forest-100"><MapPin size={10} />{t(`city.${city}`)}</span>)}</div></div>
          </div>
          <div className="grid grid-cols-3 gap-4 mt-5 pt-5 border-t border-forest-50"><div><p className="font-display text-xl font-bold text-forest-900">{profile.jobsCompleted}</p><p className="text-xs text-forest-500">{t('prov.jobsCompleted')}</p></div><div><p className="font-display text-xl font-bold text-forest-900">{profile.reviewCount}</p><p className="text-xs text-forest-500">{t('dash.reviews')}</p></div><div><p className="font-display text-xl font-bold text-forest-900">{profile.rating.toFixed(1)}★</p><p className="text-xs text-forest-500">{t('prov.rating')}</p></div></div>
          <button onClick={() => setEditing(true)} className="btn-secondary mt-6 w-full">{t('common.save')}</button>
        </div>
      )}
      {editing && <ProfileEditor user={user} existing={profile ?? undefined} onClose={() => setEditing(false)} onSaved={async () => { await refresh(); toast(t('common.save'), 'success'); setEditing(false); }} />}
    </div>
  );
}

function ProfileEditor({ user, existing, onClose, onSaved }: { user: import('@/types').User; existing?: import('@/types').ProviderProfile; onClose: () => void; onSaved: () => void | Promise<void> }) {
  const { t } = useI18n();
  const [businessName, setBusinessName] = useState(existing?.businessName ?? '');
  const [bio, setBio] = useState(existing?.bio ?? '');
  const [categories, setCategories] = useState<string[]>(existing?.categories ?? []);
  const [coverage, setCoverage] = useState<string[]>(existing?.coverageAreas ?? []);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const toggle = (arr: string[], set: (v: string[]) => void, val: string) => set(arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val]);

  const handleSave = async () => {
    if (!businessName.trim() || categories.length === 0 || coverage.length === 0 || saving) {
      setError('İşletme adı, en az bir hizmet kategorisi ve hizmet bölgesi seçmelisin.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      let saved = false;
      if (existing) {
        saved = await updateProviderProfileApi(existing.id, { business_name: businessName.trim(), bio: bio.trim(), categories, coverage_areas: coverage });
      } else {
        const created = await createProviderProfileRow(user.id, businessName.trim(), bio.trim(), categories, coverage);
        saved = Boolean(created);
      }
      if (!saved) throw new Error('Profil kaydedilemedi. Birazdan tekrar deneyelim.');
      await onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Profil kaydedilemedi.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open onClose={onClose} title={t('dash.profile')} size="lg">
      <div className="space-y-4">
        <div><label className="label">{t('prov.businessName')}</label><input className="input" value={businessName} onChange={(e) => setBusinessName(e.target.value)} placeholder={user.name} /></div>
        <div><label className="label">{t('prov.bio')}</label><textarea className="input min-h-[90px] resize-y" value={bio} onChange={(e) => setBio(e.target.value)} /></div>
        <div><label className="label">{t('prov.categories')}</label><div className="flex flex-wrap gap-2">{CATEGORIES.map((cat) => <button key={cat} type="button" onClick={() => toggle(categories, setCategories, cat)} className={`badge px-3 py-1.5 transition-colors ${categories.includes(cat) ? 'bg-forest-600 text-white' : 'bg-forest-50 text-forest-600 border border-forest-100'}`}><CategoryIcon category={cat} className="size-3" />{t(`cat.${cat}`)}</button>)}</div></div>
        <div><label className="label">{t('prov.coverage')}</label><div className="flex flex-wrap gap-2">{CITIES.map((city) => <button key={city} type="button" onClick={() => toggle(coverage, setCoverage, city)} className={`badge px-3 py-1.5 transition-colors ${coverage.includes(city) ? 'bg-forest-600 text-white' : 'bg-forest-50 text-forest-600 border border-forest-100'}`}><MapPin size={10} />{t(`city.${city}`)}</button>)}</div></div>
        <div className="p-3 rounded-lg bg-sand-50 border border-sand-100 flex items-center gap-2"><ShieldCheck size={18} className="text-sand-600" /><p className="text-xs text-sand-700">{t('prov.uploadDoc')}</p></div>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <button onClick={handleSave} disabled={saving} className="btn-primary w-full">{saving ? t('common.loading') : t('common.save')}</button>
      </div>
    </Modal>
  );
}
