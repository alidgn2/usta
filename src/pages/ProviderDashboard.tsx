import { useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { feedback, useProviderReviews } from '@/help/useProviderReviews';
import { formatDate as reviewDate } from '@/lib/format';
import { Portfolio } from '@/components/Portfolio';
import { Settings } from '@/components/Settings';
import { copyUI as d } from '@/help/design';
import { parseOffer } from '@/help/offerInput';
import { useOfferTerms } from '@/help/useOfferTerms';
import { useEffect, useMemo, useState } from 'react';
import {
  Inbox,
  FilePlus2,
  Wallet,
  ArrowRight,
  MapPin,
  Calendar,
  Check,
  Wrench,
  Search,
  Pencil,
  SlidersHorizontal,
  AlertCircle,
} from 'lucide-react';
import { useI18n } from '@/i18n/context';
import { useSession } from '@/session/context';
import { Conversations } from '@/components/Conversations';
import { useToasts } from '@/hooks/useToasts';
import { useDashboardTab } from '@/hooks/useDashboardTab';
import { CATEGORIES, CITIES } from '@/constants';
import type { ServiceRequest, Offer } from '@/types';
import { ProviderSidebar, type ProviderTab } from '@/components/DashLayout';
import { Modal } from '@/components/Modal';
import { EmptyState } from '@/components/Feedback';
import { CategoryIcon } from '@/components/CategoryIcon';
import { OfferStatusBadge, VerificationBadge, Stars } from '@/components/Badges';
import { Avatar } from '@/components/Avatar';
import { RequestPhotos } from '@/components/RequestPhotos';
import { ProviderVerificationForm } from '@/components/ProviderVerification';
import { WalletPanel } from '@/components/WalletPanel';
import { uploadImage, removeImages, validImage, logoUrl } from '@/lib/images';
import { formatEur, formatDate, relativeTime } from '@/lib/format';
import {
  fetchProviderProfile,
  fetchOpenRequestsForProvider,
  fetchOffersForProvider,
  fetchRequestById,
  createOffer as createOfferApi,
  updateProviderProfile as updateProviderProfileApi,
  createProviderProfileRow,
} from '@/data/api';

const PROVIDER_TABS: readonly ProviderTab[] = [
  'overview',
  'browse',
  'offers',
  'messages',
  'payments',
  'profile',
];

export function ProviderDashboard({ navigate }: { navigate: (route: string) => void }) {
  const [tab, setTab] = useDashboardTab<ProviderTab>('provider', PROVIDER_TABS, 'browse');
  const [chat, target] = useState<string>();
  useEffect(() => {
    if (tab !== 'messages') target(undefined);
  }, [tab]);
  return (
    <ProviderSidebar tab={tab} onTab={setTab}>
      {tab === 'overview' && <Overview onTab={setTab} />}
      {tab === 'browse' && <BrowseRequests onTab={setTab} />}
      {tab === 'offers' && (
        <SentOffers
          onChat={(id) => {
            target(id);
            setTab('messages');
          }}
        />
      )}
      {tab === 'messages' && <Conversations initialOffer={chat} role="provider" />}
      {tab === 'payments' && <WalletPanel browse={() => setTab('browse')} />}
      {tab === 'profile' && <ProfileView navigate={navigate} />}
    </ProviderSidebar>
  );
}

function Overview({ onTab }: { onTab: (t: ProviderTab) => void }) {
  const { t, lang } = useI18n();
  const { user } = useSession();
  const [profile, setProfile] = useState<import('@/types').ProviderProfile | null>(null);
  const [myOffers, setMyOffers] = useState<Offer[]>([]);
  const [relevant, setRelevant] = useState<ServiceRequest[]>([]);

  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    let active = true;
    fetchProviderProfile(userId)
      .then(async (providerProfile) => {
        if (!active) return;
        setProfile(providerProfile);
        if (!providerProfile) return;
        const [offers, openRequests] = await Promise.all([
          fetchOffersForProvider(userId),
          fetchOpenRequestsForProvider(providerProfile),
        ]);
        if (active) {
          setMyOffers(offers);
          setRelevant(openRequests);
        }
      })
      .catch(() => {
        if (active) setProfile(null);
      });
    return () => {
      active = false;
    };
  }, [userId]);

  const accepted = myOffers.filter((o) => o.status === 'accepted').length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-forest-900">
          {t('auth.welcome')}, {user?.name}
        </h1>
        <p className="text-sm text-forest-500 mt-1">{profile?.businessName}</p>
      </div>
      {profile && <VerificationBadge status={profile.verification} />}
      <div className="grid sm:grid-cols-3 gap-4">
        <StatCard
          icon={<FilePlus2 size={20} />}
          label={t('dash.sentOffers')}
          value={String(myOffers.length)}
        />
        <StatCard icon={<Check size={20} />} label={t('offer.accept')} value={String(accepted)} />
        <StatCard icon={<Wallet size={20} />} label={t('wallet.title')} value={'0 €'} />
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
            {relevant.slice(0, 3).map((r) => (
              <button
                key={r.id}
                onClick={() => onTab('browse')}
                className="flex items-center gap-3 w-full p-3 rounded-lg hover:bg-forest-50 transition-colors text-left"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-forest-100 text-forest-700 shrink-0">
                  <CategoryIcon category={r.category} className="size-5" />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-medium text-forest-900 truncate">{r.title}</span>
                  <span className="block text-xs text-forest-500">
                    {t(`city.${r.city}`)} • {relativeTime(r.createdAt, lang)}
                  </span>
                </span>
                {myOffers.some((o) => o.requestId === r.id) && (
                  <span className="badge bg-forest-100 text-forest-700">{t('offer.sent')}</span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="card p-5">
      <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-forest-100 text-forest-700">
        {icon}
      </span>
      <p className="mt-3 font-display text-2xl font-bold text-forest-900">{value}</p>
      <p className="text-xs text-forest-500 mt-0.5">{label}</p>
    </div>
  );
}

function BrowseRequests({ onTab }: { onTab: (tab: ProviderTab) => void }) {
  const terms = useOfferTerms();
  const { t, lang } = useI18n();
  const { user } = useSession();
  const { toast } = useToasts();
  const [profile, setProfile] = useState<import('@/types').ProviderProfile | null>(null);
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [myOffers, setMyOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [offerTarget, setOfferTarget] = useState<ServiceRequest | null>(null);
  const [profileError, setProfileError] = useState(false);
  const [query, setQuery] = useState('');
  const [filters, showFilters] = useState(false);
  const [sort, setSort] = useState('newest');
  const [filterCat, setFilterCat] = useState<string>('all');
  const [filterCity, setFilterCity] = useState<string>('all');

  const userId = user?.id;
  const refresh = useCallback(async (quiet = false) => {
    if (!userId) return;
    if (!quiet) {
      setLoading(true);
      setProfileError(false);
    }
    try {
      const providerProfile = await fetchProviderProfile(userId);
      setProfile(providerProfile);
      if (providerProfile) {
        const [openRequests, offers] = await Promise.all([
          fetchOpenRequestsForProvider(providerProfile),
          fetchOffersForProvider(userId),
        ]);
        setRequests(openRequests);
        setMyOffers(offers);
      } else {
        setRequests([]);
        setMyOffers([]);
      }
      setProfileError(false);
    } catch {
      if (!quiet) setProfileError(true);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => {
      void refresh(true);
    }, 10000);
    const onFocus = () => {
      void refresh(true);
    };
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [refresh]);

  const visibleRequests = useMemo(
    () =>
      requests
        .filter((r) => {
          if (filterCat !== 'all' && r.category !== filterCat) return false;
          if (filterCity !== 'all' && r.city !== filterCity) return false;
          const normalize = (value: string) => value.toLocaleLowerCase(lang === 'tr' ? 'tr' : 'en');
          return normalize(
            [r.title, r.description, t('cat.' + r.category), t('city.' + r.city)].join(' '),
          ).includes(normalize(query.trim()));
        })
        .sort((a, b) =>
          sort === 'highest'
            ? (b.budget ?? 0) - (a.budget ?? 0)
            : Date.parse(b.createdAt) - Date.parse(a.createdAt),
        ),
    [requests, filterCat, filterCity, sort, query, t, lang],
  );

  const hasSent = (reqId: string) => myOffers.some((o) => o.requestId === reqId);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 justify-between mb-6">
        <h1 className="text-2xl min-w-0 font-bold">{d.jobs[lang]}</h1>
        <button
          onClick={() => onTab('payments')}
          className="badge py-2 px-3 gap-2 bg-[#fbefdf] text-[#894822]"
        >
          <Wallet size={16} />
          {terms.title[lang]}
        </button>
      </div>
      <div className="mb-5 flex flex-wrap gap-3">
        <label className="relative flex-auto min-w-0 w-full lg:w-auto">
          <Search size={18} className="absolute left-4 top-3.5 text-forest-500" />
          <input
            type="search"
            className="input pl-11"
            aria-label={d.search[lang]}
            placeholder={d.search[lang]}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <select
          className="input w-auto flex-1 lg:flex-none min-w-0 text-sm"
          aria-label={d.newest[lang]}
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option value="newest">{d.newest[lang]}</option>
          <option value="highest">{d.highest[lang]}</option>
        </select>
        <button
          aria-expanded={filters}
          onClick={() => showFilters(!filters)}
          className="btn-secondary text-sm px-4"
        >
          <SlidersHorizontal size={16} />
          {d.filter[lang]}
          {(filterCat !== 'all' || filterCity !== 'all') && ' •'}
        </button>
      </div>
      {filters && (
        <div className="card p-4 mb-4 flex flex-wrap gap-3">
          <div className="flex-1 min-w-[140px]">
            <select
              aria-label={t('req.category')}
              className="input"
              value={filterCat}
              onChange={(e) => setFilterCat(e.target.value)}
            >
              <option value="all">
                {t('common.all')} — {t('req.category')}
              </option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {t(`cat.${cat}`)}
                </option>
              ))}
            </select>
          </div>
          <div className="flex-1 min-w-[140px]">
            <select
              aria-label={t('req.city')}
              className="input"
              value={filterCity}
              onChange={(e) => setFilterCity(e.target.value)}
            >
              <option value="all">
                {t('common.all')} — {t('req.city')}
              </option>
              {CITIES.map((city) => (
                <option key={city} value={city}>
                  {t(`city.${city}`)}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
      {loading ? (
        <p className="text-sm text-forest-500 py-8 text-center">{t('common.loading')}</p>
      ) : profileError ? (
        <EmptyState
          icon={<AlertCircle size={40} />}
          title={t('common.loadError')}
          action={
            <button className="btn-primary" onClick={() => void refresh()}>
              {t('common.retry')}
            </button>
          }
        />
      ) : !profile || profile.categories.length === 0 || profile.coverageAreas.length === 0 ? (
        <EmptyState
          icon={<Wrench size={40} />}
          title={t('prov.completeProfileTitle')}
          description={t('prov.completeProfileDescription')}
          action={
            <button className="btn-primary" onClick={() => onTab('profile')}>
              {t('prov.completeProfileAction')}
            </button>
          }
        />
      ) : visibleRequests.length === 0 ? (
        <EmptyState icon={<Inbox size={40} />} title={t('req.empty')} />
      ) : (
        <div className="space-y-3">
          {visibleRequests.map((r) => {
            const sent = hasSent(r.id);
            return (
              <button key={r.id} className="card job-card" onClick={() => setOfferTarget(r)}>
                <RequestPhotos paths={r.photoUrls} cover={r.category} />
                <span className="min-w-0">
                  <span className="flex gap-2 text-xs items-center text-forest-500 flex-wrap">
                    <span className="badge bg-forest-50 text-forest-700">{t('cat.' + r.category)}</span>
                    {relativeTime(r.createdAt, lang)}
                  </span>
                  <strong className="block font-display tracking-tight text-lg mt-2 break-words">
                    {r.title}
                  </strong>
                  <span className="line-clamp-2 text-sm text-forest-600 mt-1 break-words">
                    {r.description}
                  </span>
                  <span className="flex gap-2 text-xs items-center mt-3 text-forest-600 flex-wrap">
                    <MapPin size={14} />
                    {t('city.' + r.city)}
                    <Calendar className="ml-2" size={14} />
                    {formatDate(r.preferredDate, lang)}
                  </span>
                </span>
                <span className="flex flex-wrap sm:flex-col sm:items-end items-center justify-between gap-3">
                  <strong className="font-display text-xl">{r.budget ? formatEur(r.budget) : ''}</strong>
                  <span className="btn bg-forest-50 text-forest-700 text-sm px-4 py-3">
                    {sent ? (
                      <>
                        <Check size={15} />
                        {t('offer.sent')}
                      </>
                    ) : (
                      <>
                        {d.view[lang]}
                        <ArrowRight size={16} />
                      </>
                    )}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}
      {offerTarget && (
        <OfferModal
          sent={hasSent(offerTarget.id)}
          request={offerTarget}
          onClose={() => setOfferTarget(null)}
          onSent={async () => {
            toast(t('offer.sent'), 'success');
            setOfferTarget(null);
            await refresh();
          }}
        />
      )}
    </div>
  );
}
function OfferModal({
  sent,
  request,
  onClose,
  onSent,
}: {
  sent: boolean;
  request: ServiceRequest;
  onClose: () => void;
  onSent: () => void | Promise<void>;
}) {
  const { t, lang } = useI18n();
  const terms = useOfferTerms();
  const { user } = useSession();
  const [price, setPrice] = useState('');
  const [days, setDays] = useState('1');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSend = async () => {
    if (!user || saving) return;
    const parsed = parseOffer(price, days);
    if (!parsed) return setError(d.invalidOffer[lang]);
    setSaving(true);
    setError('');
    const result = await createOfferApi(user.id, {
      requestId: request.id,
      price: parsed.amount,
      estimatedDays: parsed.duration,
      message: message.trim() || '—',
    });
    setSaving(false);
    if (result.error || !result.offer) {
      setError(result.error === 'already_sent' ? t('offer.alreadySent') : t('offer.sendError'));
      return;
    }
    await onSent();
  };

  return (
    <Modal open onClose={onClose} title={request.title}>
      <div className="space-y-4">
        <div className="rounded-xl bg-forest-50 p-4 space-y-2 text-sm break-words">
          <strong>
            {t('cat.' + request.category)} · {t('city.' + request.city)} ·{' '}
            {formatDate(request.preferredDate, lang)} {request.budget ? '· ' + formatEur(request.budget) : ''}
          </strong>
          <p className="whitespace-pre-wrap">{request.description}</p>
          {request.contactPhone && (
            <a
              className="block font-semibold underline"
              href={'tel:' + request.contactPhone.replace(/[^+0-9]/g, '')}
            >
              {t('auth.phone')} {request.contactPhone}
            </a>
          )}
          <RequestPhotos paths={request.photoUrls} />
        </div>
        {sent ? (
          <p>{t('offer.alreadySent')}</p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">{t('offer.yourPrice')} (€)</label>
                <input
                  type="text"
                  inputMode="decimal"
                  aria-label={t('offer.yourPrice') + ' (€)'}
                  className="input"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="0"
                />
              </div>
              <div>
                <label className="label">{t('offer.estimatedDays')}</label>
                <input
                  type="number"
                  aria-label={t('offer.estimatedDays')}
                  className="input"
                  value={days}
                  onChange={(e) => setDays(e.target.value)}
                  min={1}
                />
              </div>
            </div>
            <div>
              <label className="label">{t('offer.yourMessage')}</label>
              <textarea
                className="input min-h-[90px] resize-y"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </div>
            <div className="p-3 rounded-lg bg-sand-50 border border-sand-100 flex items-start gap-2">
              <Wallet size={18} className="text-sand-600 shrink-0 mt-0.5" />
              <p className="text-sm text-sand-800">{terms.detail[lang]}</p>
            </div>
            {error && (
              <p role="alert" className="text-sm text-red-600">
                {error}
              </p>
            )}
            <button onClick={handleSend} disabled={!price.trim() || saving} className="btn-primary w-full">
              {saving ? t('common.loading') : t('offer.send')} <ArrowRight size={18} />
            </button>
          </>
        )}
      </div>
    </Modal>
  );
}
function SentOffers({ onChat }: { onChat: (id: string) => void }) {
  const { t, lang } = useI18n();
  const { user } = useSession();
  const [myOffers, setMyOffers] = useState<Offer[]>([]);
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    let active = true;
    fetchOffersForProvider(userId).then(async (offers) => {
      const rows = await Promise.all(offers.map((offer) => fetchRequestById(offer.requestId)));
      if (active) {
        setMyOffers(offers);
        setRequests(rows.filter((r): r is ServiceRequest => Boolean(r)));
      }
    });
    return () => {
      active = false;
    };
  }, [userId]);

  if (myOffers.length === 0)
    return (
      <div>
        <h1 className="text-2xl font-bold text-forest-900 mb-6">{t('dash.sentOffers')}</h1>
        <EmptyState icon={<FilePlus2 size={40} />} title={t('offer.empty')} />
      </div>
    );

  return (
    <div>
      <h1 className="text-2xl font-bold text-forest-900 mb-6">{t('dash.sentOffers')}</h1>
      <div className="space-y-3">
        {myOffers.map((offer) => {
          const req = requests.find((r) => r.id === offer.requestId);
          if (!req) return null;
          return (
            <div key={offer.id} className="card p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <RequestPhotos paths={req.photoUrls} cover={req.category} />
                  <div className="min-w-0">
                    <p className="font-semibold text-forest-900 truncate">{req.title}</p>
                    <p className="text-xs text-forest-500">
                      {t(`city.${req.city}`)} · {relativeTime(offer.createdAt, lang)}
                    </p>
                    <p className="text-sm text-forest-600 mt-1 line-clamp-1">{offer.message}</p>
                  </div>
                </div>
                <OfferStatusBadge status={offer.status} />
              </div>
              <div className="flex items-center flex-wrap gap-3 mt-3 pt-3 border-t border-forest-50">
                <span className="font-display text-lg font-bold text-forest-900">
                  {formatEur(offer.price)}
                </span>
                <span className="text-xs text-forest-500">
                  {offer.estimatedDays} {t('offer.estimatedDays').toLowerCase()}
                  {offer.feePaid ? ` · ${t('payment.paid')}` : ''}
                </span>
                {['open', 'in_progress'].includes(req.status) && (
                  <button className="btn-secondary ml-auto text-sm" onClick={() => onChat(offer.id)}>
                    {d.message[lang]}
                    <ArrowRight size={16} />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
function ProfileView({ navigate }: { navigate: (route: string) => void }) {
  const { t, lang } = useI18n();
  const { user } = useSession();
  const { toast } = useToasts();
  const [profile, setProfile] = useState<import('@/types').ProviderProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const {
    data: received,
    loading: fetching,
    failed,
    refresh: refreshReviews,
    page,
    changePage,
  } = useProviderReviews(supabase, user?.id);
  useEffect(() => {
    const reload = () => {
      if (!document.hidden) void refreshReviews();
    };
    const timer = window.setInterval(reload, 15000);
    window.addEventListener('focus', reload);
    document.addEventListener('visibilitychange', reload);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', reload);
      document.removeEventListener('visibilitychange', reload);
    };
  }, [refreshReviews]);
  const [loadError, setLoadError] = useState(false);

  const userId = user?.id;
  const refresh = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setLoadError(false);
    try {
      const result = await fetchProviderProfile(userId);
      setProfile(result);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    refresh();
  }, [refresh]);
  if (!user) return null;

  return (
    <div>
      <h1 className="text-2xl font-bold text-forest-900 mb-6">{t('dash.profile')}</h1>
      {loading ? (
        <p className="text-sm text-forest-500">{t('common.loading')}</p>
      ) : loadError ? (
        <EmptyState
          icon={<AlertCircle size={40} />}
          title={t('common.loadError')}
          action={
            <button className="btn-primary" onClick={() => void refresh()}>
              {t('common.retry')}
            </button>
          }
        />
      ) : !profile ? (
        <div className="card p-6 text-center">
          <Wrench size={40} className="mx-auto text-forest-300" />
          <p className="mt-4 text-forest-700">{t('prov.businessName')}</p>
          <button onClick={() => setEditing(true)} className="btn-primary mt-4">
            {t('common.edit')}
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          <section className="rounded-[22px] bg-[#1e493a] text-white p-5 sm:p-8">
            <div className="flex flex-wrap items-center gap-4">
              <Avatar
                name={user.name}
                color={user.avatarColor}
                imageUrl={logoUrl(profile.logoPath)}
                size={80}
              />
              <div className="flex-1 min-w-[130px] break-words">
                <h2 className="text-2xl font-bold">{profile.businessName || user.name}</h2>
                <p className="mt-1 mb-2 text-sm text-forest-100">{user.name}</p>
                <VerificationBadge status={profile.verification} />
              </div>
              <button onClick={() => setEditing(true)} className="btn-secondary text-sm">
                <Pencil size={16} />
                {t('common.edit')}
              </button>
            </div>
            <div className="grid grid-cols-3 gap-3 mt-6 pt-5 border-t border-white/20 text-center">
              {[
                [d.score[lang], (received?.rating ?? profile.rating).toFixed(1) + ' ★'],
                [d.reviews[lang], received?.count ?? profile.reviewCount],
                [d.done[lang], profile.jobsCompleted],
              ].map(([label, value]) => (
                <div key={label}>
                  <strong className="block font-display text-xl">{value}</strong>
                  <span className="text-xs text-forest-100">{label}</span>
                </div>
              ))}
            </div>
          </section>
          <div className="grid lg:grid-cols-[1.35fr_1fr] items-start gap-5">
            <div className="space-y-5 min-w-0">
              <Portfolio user={user.id} />
              <section className="card p-5">
                <h2 className="font-bold text-lg">{d.about[lang]}</h2>
                <p className="text-sm text-forest-600 mt-4 whitespace-pre-wrap break-words leading-relaxed">
                  {profile.bio}
                </p>
                <div className="grid sm:grid-cols-2 gap-4 mt-5">
                  <div>
                    <p className="text-xs text-forest-400 mb-2">{t('prov.categories')}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {profile.categories.map((cat) => (
                        <span key={cat} className="badge bg-forest-100 text-forest-700">
                          <CategoryIcon category={cat} className="size-3" />
                          {t(`cat.${cat}`)}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-forest-400 mb-2">{t('prov.coverage')}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {profile.coverageAreas.map((city) => (
                        <span
                          key={city}
                          className="badge bg-forest-50 text-forest-600 border border-forest-100"
                        >
                          <MapPin size={10} />
                          {t(`city.${city}`)}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </section>
            </div>
            <section className="card p-5 space-y-3 min-w-0">
              <h2 className="font-semibold text-forest-900">{feedback.title[lang]}</h2>
              {failed && (
                <p role="alert">
                  {feedback.failed[lang]}{' '}
                  <button className="underline" onClick={() => void refreshReviews()}>
                    {feedback.retry[lang]}
                  </button>
                </p>
              )}
              {fetching ? (
                <p>{t('common.loading')}</p>
              ) : received?.count === 0 ? (
                <p className="text-sm text-forest-500">{feedback.none[lang]}</p>
              ) : (
                received?.entries.map((entry) => (
                  <article key={entry.id} className="rounded-xl bg-forest-50 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <Stars rating={entry.rating} />
                      <time dateTime={entry.created_at} className="text-xs text-forest-600">
                        {reviewDate(entry.created_at, lang)}
                      </time>
                    </div>
                    {entry.comment && (
                      <p className="mt-2 break-words whitespace-pre-wrap text-sm text-forest-900">
                        {entry.comment}
                      </p>
                    )}
                  </article>
                ))
              )}
              {received && received.count > 5 && (
                <div className="flex justify-between items-center">
                  <button
                    className="btn-secondary"
                    disabled={!page || fetching}
                    onClick={() => changePage(page - 1)}
                  >
                    {t('common.back')}
                  </button>
                  <span>
                    {page + 1} / {Math.ceil(received.count / 5)}
                  </span>
                  <button
                    className="btn-secondary"
                    disabled={fetching || (page + 1) * 5 >= received.count}
                    onClick={() => changePage(page + 1)}
                  >
                    {feedback.more[lang]}
                  </button>
                </div>
              )}
            </section>
          </div>
        </div>
      )}
      {editing && (
        <ProfileEditor
          user={user}
          existing={profile ?? undefined}
          onClose={() => setEditing(false)}
          onSaved={async () => {
            await refresh();
            window.dispatchEvent(new Event('provider-profile-updated'));
            toast(t('common.save'), 'success');
            setEditing(false);
          }}
        />
      )}
      <Settings
        verification={
          profile && (
            <ProviderVerificationForm userId={user.id} status={profile.verification} onSubmitted={refresh} />
          )
        }
      >
        <button className="btn-secondary w-full mt-6" onClick={() => navigate('customer')}>
          {t('profile.switchCustomer')}
        </button>
      </Settings>
    </div>
  );
}

function ProfileEditor({
  user,
  existing,
  onClose,
  onSaved,
}: {
  user: import('@/types').User;
  existing?: import('@/types').ProviderProfile;
  onClose: () => void;
  onSaved: () => void | Promise<void>;
}) {
  const { t } = useI18n();
  const [businessName, setBusinessName] = useState(existing?.businessName ?? '');
  const [bio, setBio] = useState(existing?.bio ?? '');
  const [categories, setCategories] = useState<string[]>(existing?.categories ?? []);
  const [coverage, setCoverage] = useState<string[]>(existing?.coverageAreas ?? []);
  const [logo, setLogo] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const toggle = (arr: string[], set: (v: string[]) => void, val: string) =>
    set(arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val]);

  const handleSave = async () => {
    if (!businessName.trim() || categories.length === 0 || coverage.length === 0 || saving) {
      setError(t('prov.requiredFields'));
      return;
    }
    setSaving(true);
    setError('');
    let newLogo: string | undefined;
    let committed = false;
    try {
      let saved = false;
      if (existing) {
        if (logo) newLogo = await uploadImage('provider-logos', user.id, logo);
        saved = await updateProviderProfileApi(existing.id, {
          business_name: businessName.trim(),
          bio: bio.trim(),
          categories,
          coverage_areas: coverage,
          ...(newLogo ? { logo_path: newLogo } : {}),
        });
      } else {
        const created = await createProviderProfileRow(
          user.id,
          businessName.trim(),
          bio.trim(),
          categories,
          coverage,
        );
        saved = Boolean(created);
        if (created && logo) {
          newLogo = await uploadImage('provider-logos', user.id, logo);
          saved = await updateProviderProfileApi(created.id, { logo_path: newLogo });
        }
      }
      if (!saved) throw new Error('Profil kaydedilemedi. Birazdan tekrar deneyelim.');
      committed = true;
      if (newLogo && existing?.logoPath) await removeImages('provider-logos', [existing.logoPath]);
      await onSaved();
    } catch (err) {
      if (newLogo && !committed) await removeImages('provider-logos', [newLogo]);
      console.error(err);
      setError(t('prov.saveError'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open onClose={onClose} title={t('dash.profile')} size="lg">
      <div className="space-y-4">
        <div>
          <label className="label">{t('prov.businessName')}</label>
          <input
            className="input"
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            placeholder={user.name}
          />
        </div>
        <div>
          <label className="label" htmlFor="provider-logo">
            {t('profile.logo')}
          </label>
          <input
            id="provider-logo"
            className="input"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file && !validImage(file)) {
                setLogo(null);
                setError(t('image.invalid'));
                event.target.value = '';
              } else {
                setLogo(file ?? null);
                setError('');
              }
            }}
          />
          <p className="text-xs text-forest-500 mt-1">{t('image.logoHint')}</p>
          {logo && <p className="text-sm text-forest-600 mt-2">{logo.name}</p>}
        </div>
        <div>
          <label className="label">{t('prov.bio')}</label>
          <textarea
            className="input min-h-[90px] resize-y"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
          />
        </div>
        <div>
          <label className="label">{t('prov.categories')}</label>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => toggle(categories, setCategories, cat)}
                className={`badge px-3 py-1.5 transition-colors ${categories.includes(cat) ? 'bg-forest-600 text-white' : 'bg-forest-50 text-forest-600 border border-forest-100'}`}
              >
                <CategoryIcon category={cat} className="size-3" />
                {t(`cat.${cat}`)}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="label">{t('prov.coverage')}</label>
          <div className="flex flex-wrap gap-2">
            {CITIES.map((city) => (
              <button
                key={city}
                type="button"
                onClick={() => toggle(coverage, setCoverage, city)}
                className={`badge px-3 py-1.5 transition-colors ${coverage.includes(city) ? 'bg-forest-600 text-white' : 'bg-forest-50 text-forest-600 border border-forest-100'}`}
              >
                <MapPin size={10} />
                {t(`city.${city}`)}
              </button>
            ))}
          </div>
        </div>
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}
        <button onClick={handleSave} disabled={saving} className="btn-primary w-full">
          {saving ? t('common.loading') : t('common.save')}
        </button>
      </div>
    </Modal>
  );
}
