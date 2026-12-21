import { BlockControl } from '@/components/BlockControl';
import { blockText, useBlocks } from '@/help/blocks';
import { Settings } from '@/components/Settings';
import { WorkStrip } from '@/components/Portfolio';
import { supabase } from '@/lib/supabase';
import { copyUI as d } from '@/help/design';
import { localDay } from '@/help/dates';
import { parseEuros } from '@/help/offerInput';
import { useWorkSamples } from '@/help/portfolio';
import { titles } from '@/help/topics';
import { useEffect, useMemo, useState } from 'react';
import {
  FilePlus2,
  Inbox,
  MessageSquare,
  ArrowRight,
  Check,
  X,
  MapPin,
  Calendar,
  Wallet,
  Eye,
  AlertCircle,
} from 'lucide-react';
import { useI18n } from '@/i18n/context';
import { useSession } from '@/session/context';
import { useToasts } from '@/hooks/useToasts';
import { useDashboardTab } from '@/hooks/useDashboardTab';
import { CATEGORIES, CITIES } from '@/constants';
import type { ServiceRequest, Offer } from '@/types';
import { CustomerSidebar, type CustomerTab } from '@/components/DashLayout';
import { Modal } from '@/components/Modal';
import { EmptyState } from '@/components/Feedback';
import { CategoryIcon } from '@/components/CategoryIcon';
import { RequestStatusBadge, OfferStatusBadge } from '@/components/Badges';
import { Avatar } from '@/components/Avatar';
import { formatEur, formatDate, relativeTime } from '@/lib/format';
import { Conversations } from '@/components/Conversations';
import { ReviewsPanel } from '@/components/ReviewsPanel';
import { RequestPhotos } from '@/components/RequestPhotos';
import { CustomerProfileEditor } from '@/components/CustomerProfileEditor';
import { uploadImage, removeImages, validImage } from '@/lib/images';
import {
  createRequest as createRequestApi,
  fetchMyRequests,
  fetchOffersForRequest,
  fetchOfferDisplay,
  respondToOffer,
  cancelRequest,
  updateRequest as updateRequestApi,
  type CreateRequestInput,
} from '@/data/api';
import { logoUrl } from '@/lib/images';

const CUSTOMER_TABS: readonly CustomerTab[] = [
  'overview',
  'create',
  'requests',
  'messages',
  'reviews',
  'profile',
];

export function CustomerDashboard({ navigate }: { navigate: (route: string) => void }) {
  const [tab, setTab] = useDashboardTab<CustomerTab>('customer', CUSTOMER_TABS, 'overview');
  const [chat, target] = useState<string>();
  useEffect(() => {
    if (tab !== 'messages') target(undefined);
  }, [tab]);
  return (
    <CustomerSidebar tab={tab} onTab={setTab}>
      {tab === 'overview' && <Overview onTab={setTab} />}
      {tab === 'create' && <CreateRequest onDone={() => setTab('requests')} />}
      {tab === 'requests' && (
        <MyRequests
          onChat={(id) => {
            target(id);
            setTab('messages');
          }}
        />
      )}
      {tab === 'messages' && <Conversations role="customer" initialOffer={chat} />}
      {tab === 'reviews' && <ReviewsPanel />}
      {tab === 'profile' && <Profile navigate={navigate} />}
    </CustomerSidebar>
  );
}

function Overview({ onTab }: { onTab: (t: CustomerTab) => void }) {
  const { t, lang } = useI18n();
  const { user } = useSession();
  const [myRequests, setMyRequests] = useState<ServiceRequest[]>([]);
  const [pending, setPending] = useState(0);

  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    let active = true;
    fetchMyRequests(userId).then(async (rows) => {
      const counts = await Promise.all(
        rows
          .filter((r) => r.status === 'open')
          .map((r) =>
            fetchOffersForRequest(r.id).then((offers) => offers.filter((o) => o.status === 'pending').length),
          ),
      );
      if (active) {
        setMyRequests(rows);
        setPending(counts.reduce((sum, count) => sum + count, 0));
      }
    });
    return () => {
      active = false;
    };
  }, [userId]);

  const openCount = myRequests.filter((r) => r.status === 'open').length;
  const completed = myRequests.filter((r) => r.status === 'completed').length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className="text-2xl font-bold break-words">
          {t('auth.welcome')}, {user?.name}
        </h1>
        <button className="btn-primary" onClick={() => onTab('create')}>
          <FilePlus2 size={18} />
          {t('dash.createRequest')}
        </button>
      </div>
      <div className="grid sm:grid-cols-3 gap-4">
        <StatCard
          icon={<Inbox size={20} />}
          label={t('dash.myRequests')}
          value={String(myRequests.length)}
          sub={`${openCount} ${t('req.open').toLowerCase()}`}
        />
        <button
          onClick={() => onTab('requests')}
          className="text-left bg-[#1e493a] p-5 rounded-[18px] text-white"
        >
          <MessageSquare size={20} />
          <span className="block font-display text-3xl font-bold mt-3">{pending}</span>
          <span className="flex items-center justify-between gap-2 mt-1 text-sm">
            {d.pending[lang]}
            <ArrowRight size={16} />
          </span>
        </button>
        <StatCard icon={<Check size={20} />} label={t('req.completed')} value={String(completed)} />
      </div>
      <div className="card p-5">
        <h2 className="text-lg font-bold mb-4">{d.recent[lang]}</h2>
        {myRequests.length === 0 ? (
          <EmptyState
            icon={<Inbox size={32} />}
            title={t('req.empty')}
            description={t('landing.how.step1.desc')}
            action={
              <button onClick={() => onTab('create')} className="btn-primary">
                {t('req.emptyCta')}
              </button>
            }
          />
        ) : (
          <div className="space-y-2">
            {myRequests.slice(0, 3).map((r) => (
              <button
                key={r.id}
                onClick={() => onTab('requests')}
                className="flex items-center gap-3 w-full p-3 rounded-lg hover:bg-forest-50 transition-colors text-left"
              >
                <RequestPhotos paths={r.photoUrls} cover={r.category} />
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-medium text-forest-900 truncate">{r.title}</span>
                  <span className="block text-xs text-forest-500">
                    {t(`city.${r.city}`)} • {relativeTime(r.createdAt, lang)}
                  </span>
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
function StatCard({
  icon,
  label,
  value,
  sub,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-forest-100 text-forest-700">
          {icon}
        </span>
      </div>
      <p className="mt-3 font-display text-2xl font-bold text-forest-900">{value}</p>
      <p className="text-xs text-forest-500 mt-0.5">
        {label}
        {sub && ` · ${sub}`}
      </p>
    </div>
  );
}

function CreateRequest({ onDone }: { onDone: () => void }) {
  const { t, lang } = useI18n();
  const { user } = useSession();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const { toast } = useToasts();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>('plumbing');
  const [city, setCity] = useState<string>(user?.city ?? 'podgorica');
  const [description, setDescription] = useState('');
  const [preferredDate, setPreferredDate] = useState('');
  const [budget, setBudget] = useState('');
  const [photos, setPhotos] = useState<File[]>([]);
  const [photoError, setPhotoError] = useState('');
  const [sharePhone, setSharePhone] = useState(false);
  const [contactPhone, setContactPhone] = useState(user?.phone ?? '');
  const invalidBudget = !!budget.trim() && parseEuros(budget) === null;

  const handleSubmit = async () => {
    const today = localDay();
    if (preferredDate && preferredDate < today) {
      toast(d.invalidDate[lang], 'error');
      return;
    }
    if (
      invalidBudget ||
      !title.trim() ||
      !description.trim() ||
      !user ||
      saving ||
      (sharePhone && contactPhone.trim().length < 5)
    )
      return;
    setSaving(true);
    const input: CreateRequestInput = {
      title: title.trim(),
      category,
      city,
      description: description.trim(),
      preferredDate: preferredDate || today,
      budget: parseEuros(budget) ?? undefined,
      photoUrls: [],
      contactPhone: sharePhone ? contactPhone.trim() : undefined,
    };
    const uploaded: string[] = [];
    let createdSuccessfully = false;
    try {
      for (const photo of photos) uploaded.push(await uploadImage('request-photos', user.id, photo));
      input.photoUrls = uploaded;
      const created = await createRequestApi(user.id, input);
      if (!created) throw new Error(t('req.saveError'));
      createdSuccessfully = true;
      toast(t('req.created'), 'success');
      onDone();
    } catch (error) {
      if (!createdSuccessfully) await removeImages('request-photos', uploaded);
      console.error(error);
      toast(t('req.saveError'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-forest-900 mb-6">{t('dash.createRequest')}</h1>
      <div className="card p-5 sm:p-8 space-y-6">
        <div className="flex gap-2" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className={'flex-1 h-1.5 rounded-full ' + (step >= i ? 'bg-forest-600' : 'bg-forest-100')}
            />
          ))}
        </div>
        <h2 className="font-bold text-xl" aria-live="polite">
          <span className="text-sm mr-3 text-forest-500">{step + 1}/3</span>
          {[t('req.category'), d.details[lang], d.location[lang]][step]}
        </h2>
        {step === 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                aria-pressed={category === c}
                className={
                  'overflow-hidden rounded-xl border text-sm font-medium ' +
                  (category === c
                    ? 'bg-forest-50 border-forest-600 ring-1 ring-forest-600'
                    : 'border-forest-100')
                }
                onClick={() => setCategory(c)}
              >
                <img className="w-full object-cover h-20" alt="" src={'/services/' + c + '.webp'} />
                <span className="flex p-2.5 gap-1 justify-center items-center">
                  {category === c && <Check size={16} />}
                  {t('cat.' + c)}
                </span>
              </button>
            ))}
          </div>
        )}
        <div className={step === 1 ? 'space-y-4' : 'hidden'}>
          {' '}
          <div>
            <label className="label" htmlFor="job-title">
              {t('req.title')}
            </label>
            <input
              id="job-title"
              className="input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('req.titlePlaceholder')}
            />
          </div>
          <div>
            <label className="label" htmlFor="job-description">
              {t('req.description')}
            </label>
            <textarea
              id="job-description"
              className="input min-h-[120px] resize-y"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t('req.descriptionPlaceholder')}
            />
          </div>
          <div>
            <label className="label" htmlFor="request-photos">
              {t('req.photos')}
            </label>
            <input
              id="request-photos"
              className="input"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={(event) => {
                const files = Array.from(event.target.files ?? []);
                if (files.length > 3 || files.some((file) => !validImage(file))) {
                  setPhotos([]);
                  setPhotoError(t('image.invalid'));
                  event.target.value = '';
                } else {
                  setPhotos(files);
                  setPhotoError('');
                }
              }}
            />
            <p className="text-xs text-forest-500 mt-1">{t('image.requestHint')}</p>
            {photos.length > 0 && (
              <p className="text-sm text-forest-600 mt-2">{photos.map((file) => file.name).join(', ')}</p>
            )}
            {photoError && (
              <p role="alert" className="text-sm text-red-600 mt-2">
                {photoError}
              </p>
            )}
          </div>
          <div>
            <label className="label" htmlFor="job-budget">
              {t('req.budget')}
            </label>
            <input
              id="job-budget"
              type="text"
              inputMode="decimal"
              aria-invalid={invalidBudget}
              className="input"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              placeholder="€"
            />
            {invalidBudget && <p role="alert" className="mt-2 text-sm text-red-700">{d.invalidBudget[lang]}</p>}
          </div>
        </div>
        {step === 2 && (
          <div className="space-y-4">
            <div className="bg-forest-50 p-3 rounded-lg break-words">
              {t('cat.' + category)} · {title}
            </div>{' '}
            <div>
              <label className="label" htmlFor="job-city">
                {t('req.city')}
              </label>
              <select id="job-city" className="input" value={city} onChange={(e) => setCity(e.target.value)}>
                {CITIES.map((c) => (
                  <option key={c} value={c}>
                    {t(`city.${c}`)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="job-preferredDate">
                {t('req.preferredDate')}
              </label>
              <input
                id="job-preferredDate"
                type="date"
                min={localDay()}
                className="input"
                value={preferredDate}
                onChange={(e) => setPreferredDate(e.target.value)}
              />
            </div>
            <div className="rounded-xl border border-forest-100 bg-forest-50/50 p-4">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  className="mt-1 h-4 w-4 accent-forest-700"
                  checked={sharePhone}
                  onChange={(event) => setSharePhone(event.target.checked)}
                />
                <span>
                  <span className="block text-sm font-semibold text-forest-900">{t('req.sharePhone')}</span>
                  <span className="block text-xs text-forest-600 mt-1">{t('req.sharePhoneHint')}</span>
                </span>
              </label>
              <a
                href="#communication"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block mt-2 text-sm underline text-forest-700"
              >
                {titles.communication[lang]} ↗
              </a>
              {sharePhone && (
                <div className="mt-3">
                  <label htmlFor="request-phone" className="label">
                    {t('auth.phone')}
                  </label>
                  <input
                    id="request-phone"
                    className="input"
                    type="tel"
                    value={contactPhone}
                    onChange={(event) => setContactPhone(event.target.value)}
                    autoComplete="tel"
                    maxLength={30}
                    placeholder="+382 6X XXX XXX"
                  />
                  <p className="mt-1 text-xs text-forest-500">{t('req.sharePhoneRequired')}</p>
                </div>
              )}
            </div>
          </div>
        )}
        <div className="flex gap-2 flex-wrap justify-end">
          {step > 0 && (
            <button disabled={saving} className="btn-secondary" onClick={() => setStep(step - 1)}>
              {t('common.back')}
            </button>
          )}
          {step < 2 ? (
            <button
              className="btn-primary"
              disabled={step === 1 && (!title.trim() || !description.trim() || invalidBudget)}
              onClick={() => setStep(step + 1)}
            >
              {d.next[lang]}
              <ArrowRight size={18} />
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={
                !title.trim() ||
                !description.trim() ||
                (sharePhone && contactPhone.trim().length < 5) ||
                saving
              }
              className="btn-primary"
            >
              {saving ? t('common.loading') : t('req.submit')}
              <ArrowRight size={18} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function MyRequests({ onChat }: { onChat: (id: string) => void }) {
  const { t, lang } = useI18n();
  const { user } = useSession();
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [offerCounts, setOfferCounts] = useState<Record<string, number>>({});
  const [selected, setSelected] = useState<ServiceRequest | null>(null);

  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    let active = true;
    fetchMyRequests(userId).then(async (rows) => {
      if (!active) return;
      setRequests(rows);
      const pairs = await Promise.all(
        rows.map(async (r) => [r.id, (await fetchOffersForRequest(r.id)).length] as const),
      );
      if (active) setOfferCounts(Object.fromEntries(pairs));
    });
    return () => {
      active = false;
    };
  }, [userId]);

  const myRequests = useMemo(
    () => [...requests].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [requests],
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
        {myRequests.map((r) => (
          <div key={r.id} className="card p-5 hover:shadow-card-hover transition-shadow">
            <div className="flex items-start gap-4">
              <RequestPhotos paths={r.photoUrls} cover={r.category} />
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-semibold text-forest-900 truncate">{r.title}</h3>
                    <div className="flex items-center gap-2 mt-1 text-xs text-forest-500 flex-wrap flex-wrap">
                      <span className="flex items-center gap-1">
                        <MapPin size={12} />
                        {t(`city.${r.city}`)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar size={12} />
                        {formatDate(r.preferredDate, lang)}
                      </span>
                      {r.budget && (
                        <span className="flex items-center gap-1">
                          <Wallet size={12} />
                          {formatEur(r.budget)}
                        </span>
                      )}
                      <span>· {relativeTime(r.createdAt, lang)}</span>
                    </div>
                  </div>
                  <RequestStatusBadge status={r.status} />
                </div>
                <p className="text-sm text-forest-600 mt-2 line-clamp-2">{r.description}</p>
                <div className="flex items-center flex-wrap gap-2 justify-between mt-3 pt-3 border-t border-forest-50">
                  <span className="text-sm text-forest-600">
                    <span className="font-semibold text-forest-800">{offerCounts[r.id] ?? 0}</span>{' '}
                    {t('req.offersCount')}
                  </span>
                  <button onClick={() => setSelected(r)} className="btn-secondary text-sm px-3 py-1.5">
                    <Eye size={14} /> {t('common.viewDetails')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
      {selected && (
        <RequestDetailModal
          onChat={onChat}
          request={selected}
          onClose={() => setSelected(null)}
          onAction={() => {
            fetchMyRequests(user!.id).then((rows) => {
              setRequests(rows);
              setSelected((current) =>
                current ? (rows.find((item) => item.id === current.id) ?? current) : null,
              );
            });
            fetchOffersForRequest(selected.id).then((rows) =>
              setOfferCounts((old) => ({ ...old, [selected.id]: rows.length })),
            );
          }}
        />
      )}
    </div>
  );
}
function RequestDetailModal({
  onChat,
  request,
  onClose,
  onAction,
}: {
  onChat: (id: string) => void;
  request: ServiceRequest;
  onClose: () => void;
  onAction: (msg: string) => void;
}) {
  const blocks = useBlocks(supabase);
  const samples = useWorkSamples(supabase, request.id);
  const { t, lang } = useI18n();
  const { user } = useSession();
  const [offers, setOffers] = useState<Offer[]>([]);
  const [offerDisplay, setOfferDisplay] = useState<Record<string, { name: string; logoPath?: string }>>({});
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    let active = true;
    fetchOffersForRequest(request.id).then((rows) => {
      if (active) setOffers(rows);
    });
    const refreshDisplay = () => {
      fetchOfferDisplay(request.id)
        .then((rows) => {
          if (active) setOfferDisplay(rows);
        })
        .catch(() => {});
    };
    refreshDisplay();
    const timer = window.setInterval(refreshDisplay, 5000);
    window.addEventListener('focus', refreshDisplay);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener('focus', refreshDisplay);
    };
  }, [request.id]);

  const handleStatus = async (offer: Offer, status: 'accepted' | 'declined') => {
    if (!user || busy) return;
    setBusy(true);
    setActionError('');
    try {
      await respondToOffer(offer.id, status);
      const rows = await fetchOffersForRequest(request.id);
      setOffers(rows);
      onAction(status === 'accepted' ? t('offer.accepted') : t('offer.declined'));
    } catch {
      setActionError(t('common.actionError'));
    } finally {
      setBusy(false);
    }
  };

  const completeRequest = async () => {
    if (busy) return;
    setBusy(true);
    setActionError('');
    try {
      await updateRequestApi(request.id, { status: 'completed' });
      onAction(t('req.completed'));
      onClose();
    } catch {
      setActionError(t('review.saveError'));
    } finally {
      setBusy(false);
    }
  };

  const removeRequest = async () => {
    if (busy || !window.confirm(t('req.removeConfirm'))) return;
    setBusy(true);
    setActionError('');
    try {
      await cancelRequest(request.id);
      onAction(t('req.cancelled'));
      onClose();
    } catch {
      setActionError(t('req.removeError'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open onClose={onClose} title={request.title} size="lg">
      <div className="space-y-5">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="badge bg-forest-100 text-forest-700">
            <CategoryIcon category={request.category} className="size-3" /> {t(`cat.${request.category}`)}
          </span>
          <span className="flex items-center gap-1 text-sm text-forest-500">
            <MapPin size={14} />
            {t(`city.${request.city}`)}
          </span>
          <RequestStatusBadge status={request.status} />
        </div>
        <p className="text-sm text-forest-700 leading-relaxed">{request.description}</p>
        <RequestPhotos paths={request.photoUrls} />
        {request.status === 'open' && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void removeRequest()}
            className="btn-secondary text-sm text-red-700 border-red-200 hover:bg-red-50"
          >
            {t('req.remove')}
          </button>
        )}
        {request.status === 'in_progress' && offers.some((offer) => offer.status === 'accepted') && (
          <button disabled={busy} onClick={() => void completeRequest()} className="btn-secondary">
            {t('req.markCompleted')}
          </button>
        )}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
          <div>
            <p className="text-xs text-forest-400">{t('req.preferredDate')}</p>
            <p className="font-medium text-forest-800">{formatDate(request.preferredDate, lang)}</p>
          </div>
          {request.budget && (
            <div>
              <p className="text-xs text-forest-400">{t('req.budget')}</p>
              <p className="font-medium text-forest-800">{formatEur(request.budget)}</p>
            </div>
          )}
          {request.contactPhone && (
            <div>
              <p className="text-xs text-forest-400">{t('req.sharePhone')}</p>
              <p className="font-medium text-forest-800">{request.contactPhone}</p>
            </div>
          )}
          <div>
            <p className="text-xs text-forest-400">{t('req.offersCount')}</p>
            <p className="font-medium text-forest-800">{offers.length}</p>
          </div>
        </div>
        <div>
          {actionError && (
            <p role="alert" className="text-sm text-red-600 mb-3">
              {actionError}
            </p>
          )}
          <h4 className="font-semibold text-forest-900 mb-3">
            {t('dash.offers')} ({offers.length})
          </h4>
          {offers.length === 0 ? (
            <EmptyState icon={<MessageSquare size={32} />} title={t('offer.empty')} />
          ) : (
            <div className="space-y-3">
              {offers.map((o) => {
                const limit = blocks.forOffer(o.id);
                const work = !limit && samples(o.id);
                return (
                  <div key={o.id} className="card p-4 space-y-3 break-words">
                    <div className="flex items-start justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <Avatar
                          name={offerDisplay[o.id]?.name ?? t('role.provider')}
                          color="#306552"
                          imageUrl={logoUrl(offerDisplay[o.id]?.logoPath)}
                          size={48}
                        />
                        <p className="font-semibold text-forest-900">
                          {offerDisplay[o.id]?.name ?? t('role.provider')}
                        </p>
                      </div>
                      <OfferStatusBadge status={o.status} />
                    </div>
                    {work && (
                      <div className="flex items-center flex-wrap gap-2 text-sm">
                        {work.verified && (
                          <span className="badge bg-forest-50 text-forest-700">
                            <Check size={14} />
                            {d.badge[lang]}
                          </span>
                        )}
                        {work.review_count > 0 && (
                          <strong>
                            ★ {Number(work.rating).toFixed(1)} · {work.review_count} {d.reviews[lang]}
                          </strong>
                        )}
                      </div>
                    )}
                    <p className="text-sm text-forest-600 mt-2">{o.message}</p>
                    {work && work.photos.length > 0 && (
                      <div>
                        <p className="label">{d.samples[lang]}</p>
                        <WorkStrip paths={work.photos} />
                      </div>
                    )}
                    <div className="flex items-center gap-4 mt-3 text-sm">
                      <span className="font-display text-lg font-bold text-forest-900">
                        {formatEur(o.price)}
                      </span>
                      <span className="text-forest-500">
                        {o.estimatedDays} {t('offer.estimatedDays').toLowerCase()}
                      </span>
                    </div>
                    {limit && (
                      <p className="text-sm text-forest-600">
                        {limit.block_id ? blockText.blocked[lang] : blockText.unavailable[lang]}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-2 mt-3">
                      <button className="btn-secondary text-sm px-4 py-2" onClick={() => onChat(o.id)}>
                        <MessageSquare size={16} />
                        {d.message[lang]}
                      </button>
                      <BlockControl
                        blocks={blocks}
                        name={offerDisplay[o.id]?.name ?? t('role.provider')}
                        offer={o.id}
                      />
                      {request.status === 'open' && o.status === 'pending' && (
                        <>
                          {!limit && blocks.ready && (
                            <button
                              disabled={busy || blocks.busy}
                              onClick={() => handleStatus(o, 'accepted')}
                              className="btn-primary text-sm px-4 py-2"
                            >
                              <Check size={16} /> {t('offer.accept')}
                            </button>
                          )}
                          <button
                            disabled={busy}
                            onClick={() => handleStatus(o, 'declined')}
                            className="btn-secondary text-sm px-4 py-2"
                          >
                            <X size={16} /> {t('offer.decline')}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
function Profile({ navigate }: { navigate: (route: string) => void }) {
  const { t } = useI18n();
  const { user } = useSession();
  if (!user) return null;
  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold text-forest-900 mb-6">{t('dash.profile')}</h1>
      <div className="card p-6">
        <div className="flex items-center gap-4 p-5 rounded-2xl bg-forest-50">
          <Avatar name={user.name} color={user.avatarColor} size={64} />
          <div>
            <p className="font-semibold text-lg text-forest-900">{user.name}</p>
            <p className="text-sm text-forest-500">{t('role.customer')}</p>
          </div>
        </div>
        <div className="mt-6 space-y-3 text-sm">
          <Row label={t('auth.phone')} value={user.phone} />
          <Row label={t('auth.city')} value={t(`city.${user.city}`)} />
          {user.email && <Row label={t('auth.email')} value={user.email} />}
        </div>
      </div>
      <Settings account={<CustomerProfileEditor />}>
        {' '}
        <button className="btn-secondary w-full mt-6" onClick={() => navigate('provider')}>
          {t('profile.switchProvider')}
        </button>
        {user.isDemo && (
          <p className="mt-4 text-xs text-sand-600 flex items-center gap-1.5">
            <AlertCircle size={14} />
            {t('footer.demoNote')}
          </p>
        )}
      </Settings>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between border-b border-forest-50 pb-2">
      <span className="text-forest-500">{label}</span>
      <span className="font-medium text-right ml-2 break-all text-forest-800">{value}</span>
    </div>
  );
}
