import { Emergency } from './Emergency';
import { Operations } from '@/components/Operations';
import { TestCheckout } from '@/components/TestCheckout';
import { cases } from '@/help/cases';
import { ApproveErasure } from '@/components/ApproveErasure';
import { useEffect, useState, useRef } from 'react';
import { local } from '@/help/topics';
import { localReport, recordFailure } from '@/lib/diagnostics';
import {
  Users, Wrench, Inbox, FilePlus2, MessageSquare,
  Check, X, AlertCircle, ArrowRight, RefreshCw, Star,
} from 'lucide-react';
import { useI18n } from '@/i18n/context';
import { useToasts } from '@/hooks/useToasts';
import { useDashboardTab } from '@/hooks/useDashboardTab';
import {
  fetchAllUsers, fetchAllProviderProfiles, fetchAllRequests, fetchAllOffers, fetchErasureRequests,
  fetchComplaints, fetchAllReviews, fetchAdminMessageCount, updateProviderVerification, updateRequest,
  updateComplaintStatus,
} from '@/data/api';
import type { User, ProviderProfile, ServiceRequest, Offer, Review, Complaint } from '@/types';
import { AdminSidebar, type AdminTab } from '@/components/DashLayout';
import { Modal } from '@/components/Modal';
import { EmptyState } from '@/components/Feedback';
import { CategoryIcon } from '@/components/CategoryIcon';
import { RequestStatusBadge, OfferStatusBadge, VerificationBadge, Stars, DemoBadge } from '@/components/Badges';
import { Avatar } from '@/components/Avatar';
import { formatEur, formatDate, relativeTime } from '@/lib/format';
import { supabase } from '@/lib/supabase';
import { RequestPhotos } from '@/components/RequestPhotos';
import { PasswordEditor } from '@/components/PasswordEditor';

interface ErasureRequest {
  processing: boolean;
  user_id: string;
  requested_at: string;
  has_files: boolean;
  has_history: boolean;
}

interface AdminData {
  erasures: ErasureRequest[] | null;
  users: User[];
  profiles: ProviderProfile[];
  requests: ServiceRequest[];
  offers: Offer[];
  reviews: Review[];
  messageCount: number;
  complaints: Complaint[];
}

function useAdminData() {
  const [data, setData] = useState<AdminData>({
    users: [], profiles: [], requests: [], offers: [], reviews: [], messageCount: 0, complaints: [], erasures: null,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const [updated, setUpdated] = useState<Date>();
  const generation = useRef(0);
  const reload = async () => {
    const run = ++generation.current;
    setRefreshing(true);
    try {
      const [users, profiles, requests, offers, reviews, messageCount, complaints, erasureQuery] = await Promise.all([
        fetchAllUsers(), fetchAllProviderProfiles(), fetchAllRequests(),
        fetchAllOffers(), fetchAllReviews(), fetchAdminMessageCount(), fetchComplaints(),
        fetchErasureRequests().catch(() => { recordFailure('adminRead'); return null; }),
      ]);
      if (run !== generation.current) return;
      const active = new Set(users.filter(u => u.role !== 'admin').map(u => u.id));
      setData({ users, profiles: profiles.filter(p => active.has(p.userId)), requests, offers, reviews, messageCount, complaints, erasures: erasureQuery });
      setUpdated(new Date());
      setError(null);
    } catch {
      if (run === generation.current) {
        recordFailure('adminRead');
        setError('loadError');
      }
    } finally {
      if (run === generation.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  };

  useEffect(() => { reload(); }, []);

  return { ...data, loading, error, refreshing, reload, updated };
}

const ADMIN_TABS: readonly AdminTab[] = ['overview', 'customers', 'providers', 'requests', 'offers', 'reviews', 'complaints', 'emergency', 'revenue', 'profile'];

export function AdminDashboard() {
  const { t, lang } = useI18n();
  const [tab, setTab] = useDashboardTab<AdminTab>('admin', ADMIN_TABS, 'overview');
  const admin = useAdminData();

  if (admin.loading) {
    return (
      <AdminSidebar tab={tab} onTab={setTab}>
        <div className="py-24 text-center text-forest-500">{t('common.loading')}</div>
      </AdminSidebar>
    );
  }

  if (admin.error) {
    return (
      <AdminSidebar tab={tab} onTab={setTab}>
        <EmptyState icon={<AlertCircle size={40} />} title={t('common.loadError')} action={
          <button onClick={() => { setLoadingAgain(admin); }} className="btn-primary">{t('common.retry')}</button>
        } />
      </AdminSidebar>
    );
  }

  return (
    <AdminSidebar tab={tab} onTab={setTab}>
      <div className="flex items-center flex-wrap justify-between gap-2 mb-4">
        <span role="status" className="text-xs text-forest-600">
          {local('Ažurirano', 'Son güncelleme', 'Updated', 'Обновлено')[lang]} {admin.updated?.toLocaleTimeString(lang === 'cnr' ? 'sr-Latn-ME' : lang)}
        </span>
        <button onClick={() => void admin.reload()} disabled={admin.refreshing} className="btn-secondary text-sm px-3 py-2">
          <RefreshCw size={16} className={admin.refreshing ? 'motion-safe:animate-spin' : ''} />
          {admin.refreshing ? t('common.loading') : t('admin.refresh')}
        </button>
      </div>
      {tab === 'overview' && <Overview admin={admin} onTab={setTab} />}
      {tab === 'customers' && <UsersTable key="customers" admin={admin} role="customer" />}
      {tab === 'providers' && <UsersTable key="providers" admin={admin} role="provider" />}
      {tab === 'requests' && <Requests admin={admin} />}
      {tab === 'offers' && <Offers admin={admin} />}
      {tab === 'reviews' && <Reviews admin={admin} />}
      {tab === 'complaints' && <Complaints admin={admin} />}
      {tab === 'emergency' && <Emergency manage updated={admin.updated} />}
      {tab === 'revenue' && <Revenue />}
      {tab === 'profile' && <div className="max-w-lg"><h1 className="text-2xl font-bold text-forest-900 mb-6">{t('dash.profile')}</h1><div className="card p-6"><PasswordEditor /></div></div>}
    </AdminSidebar>
  );
}

function setLoadingAgain(admin: { reload: () => Promise<void> }) {
  admin.reload();
}

type AdminDataArg = ReturnType<typeof useAdminData>;

function ErasureQueue({ admin }: { admin: AdminDataArg }) {
  const { lang, t } = useI18n();
  const [title, history, files, note] = {
    tr: ['Hesap silme talepleri', 'İşlem geçmişi', 'Dosyalar', 'İnceleme bekliyor. Hesaplar hâlâ aktif.'],
    cnr: ['Zahtjevi za brisanje naloga', 'Aktivnosti', 'Datoteke', 'Čeka se pregled. Nalozi su i dalje aktivni.'],
    en: ['Account deletion requests', 'Activity', 'Files', 'Awaiting review. Accounts remain active.'],
    ru: ['Запросы на удаление аккаунта', 'История', 'Файлы', 'Ожидают проверки. Аккаунты остаются активными.'],
  }[lang];
  if (admin.erasures?.length === 0) return null;
  return (
    <section className="card p-5">
      <h2 className="font-semibold text-forest-900">{title} ({admin.erasures?.length ?? '…'})</h2>
      <p className="mt-1 text-sm text-forest-600">{admin.erasures ? note : t('common.loadError')}</p>
      {admin.erasures?.map(request => {
        const user = admin.users.find(u => u.id === request.user_id);
        return (
          <div key={request.user_id} className="mt-3 border-t border-forest-100 pt-3 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong className="break-all">{user?.name || request.user_id}</strong>
              <span>{formatDate(request.requested_at, lang)}</span>
            </div>
            <div className="break-all text-forest-600">{user?.email || request.user_id}</div>
            <span>{[request.has_history && history, request.has_files && files].filter(Boolean).join(' · ')}</span>
            <ApproveErasure key={request.requested_at} request={request} identity={user?.email || request.user_id} reload={admin.reload} />
          </div>
        );
      })}
    </section>
  );
}

function Overview({ admin, onTab }: { admin: AdminDataArg; onTab: (t: AdminTab) => void }) {
  const { t, lang } = useI18n();
  const totalUsers = admin.users.filter((u) => u.role !== 'admin').length;
  const pendingVer = admin.profiles.filter((p) => p.verification === 'pending').length;
  const openComplaints = admin.complaints.filter((c) => c.status === 'open').length;
  const report = localReport();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-forest-900">{t('dash.overview')}</h1>
        <p className="text-sm text-forest-500 mt-1">PRISKOČI — {t('role.admin')}</p>
      </div>

      <Operations updated={admin.updated} />
      <ErasureQueue admin={admin} />
      {report && Object.values(report.counts).some(Boolean) && (
        <details className="card p-4 text-sm text-forest-700">
          <summary className="cursor-pointer font-semibold">
            {local('Greške u ovom pregledaču danas', 'Bugün bu tarayıcıdaki hatalar', 'Errors in this browser today', 'Ошибки в этом браузере за сегодня')[lang]} (UTC)
          </summary>
          <div className="mt-3 flex flex-wrap gap-4">
            <span>{local('Prikaz', 'Ekran', 'Display', 'Экран')[lang]} · {report.counts.render + report.counts.startup}</span>
            <span>{local('Aplikacija', 'Uygulama', 'App', 'Приложение')[lang]} · {report.counts.runtime + report.counts.promise}</span>
            <span>{t('role.admin')} · {report.counts.adminRead + report.counts.adminWrite}</span>
          </div>
        </details>
      )}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={<Users size={20} />} label={t('admin.totalUsers')} value={String(totalUsers)} />
        <StatCard icon={<Wrench size={20} />} label={t('admin.totalProviders')} value={String(admin.profiles.length)} />
        <StatCard icon={<Inbox size={20} />} label={t('admin.totalRequests')} value={String(admin.requests.length)} />
        <StatCard icon={<FilePlus2 size={20} />} label={t('admin.totalOffers')} value={String(admin.offers.length)} />
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="card p-5"><p className="text-sm text-forest-500">{t('admin.messageCount')}</p><p className="font-display text-3xl font-bold text-forest-900 mt-1">{admin.messageCount}</p><p className="text-xs text-forest-500 mt-2">{t('admin.messagePrivate')}</p></div>
        <div className="card p-5">
          <p className="text-sm text-forest-500">{t('admin.pendingVerifications')}</p>
          <p className="font-display text-3xl font-bold text-sand-700 mt-1">{pendingVer}</p>
          <button onClick={() => onTab('providers')} className="btn-secondary text-sm mt-3 px-3 py-1.5">
            {t('common.viewAll')} <ArrowRight size={14} />
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="card p-5">
          <h2 className="font-semibold text-forest-900 mb-3">{t('dash.allRequests')}</h2>
          <div className="space-y-2">
            {admin.requests.slice(0, 5).map((r) => (
              <div key={r.id} className="flex items-center gap-3 text-sm">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-forest-100 text-forest-700 shrink-0">
                  <CategoryIcon category={r.category} className="size-4" />
                </span>
                <span className="flex-1 min-w-0 truncate text-forest-800">{r.title}</span>
                <RequestStatusBadge status={r.status} />
              </div>
            ))}
          </div>
        </div>
        <div className="card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="font-semibold text-forest-900">{t('admin.openComplaints')} ({openComplaints})</h2>
            <button className="btn-ghost text-sm" onClick={() => onTab('complaints')}>{t('common.viewAll')} <ArrowRight size={15} /></button>
          </div>
          {openComplaints === 0 ? (
            <p className="text-sm text-forest-400 py-4 text-center">{t('admin.noComplaints')}</p>
          ) : (
            <div className="space-y-2">
              {admin.complaints.filter((c) => c.status === 'open').slice(0, 5).map((c) => (
                <div key={c.id} className="flex items-center gap-3 text-sm">
                  <AlertCircle size={16} className="text-red-500 shrink-0" />
                  <span className="flex-1 min-w-0 truncate text-forest-800">{c.reason}</span>
                  <span className="text-xs text-forest-400">{relativeTime(c.createdAt, lang)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="card min-w-0 p-4 sm:p-5">
      <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-forest-100 text-forest-700">{icon}</span>
      <p className="mt-3 font-display text-2xl font-bold text-forest-900">{value}</p>
      <p className="text-xs text-forest-500 mt-0.5">{label}</p>
    </div>
  );
}

function UsersTable({ admin, role }: { admin: AdminDataArg; role: 'customer' | 'provider' }) {
  const { t, lang } = useI18n();
  const { toast } = useToasts();
  const [query, setQuery] = useState('');
  const [saving, setSaving] = useState(false);
  const profiles = new Map(admin.profiles.map(p => [p.userId, p]));
  const customers = new Set(admin.requests.map(r => r.customerId));
  const users = admin.users.filter(u => u.role !== 'admin' && (role === 'customer'
    ? u.role === 'customer' || customers.has(u.id)
    : u.role === 'provider' || profiles.has(u.id)) &&
    [u.name, u.email, u.phone, u.city, profiles.get(u.id)?.businessName]
      .some(value => value?.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())));

  const handleVerification = async (profile: ProviderProfile, verification: 'verified' | 'rejected') => {
    if (saving || !window.confirm(t('admin.confirmStatus'))) return;
    setSaving(true);
    try {
      await updateProviderVerification(profile.id, verification);
      toast(verification === 'verified' ? t('admin.verify') : t('admin.reject'), 'success');
    } catch { recordFailure('adminWrite'); toast(t('common.actionError'), 'error'); }
    finally { await admin.reload(); setSaving(false); }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-forest-900 mb-6">{role === 'customer' ? t('dash.customers') : t('dash.providers')}</h1>
      <input className="input mb-4" aria-label={t('common.search')} placeholder={t('common.search')} value={query} onChange={(e) => setQuery(e.target.value)} />
      {!users.length && <p role="status" className="text-forest-600 text-center py-8">
        {local('Nema rezultata', 'Sonuç bulunamadı', 'No results', 'Нет результатов')[lang]}
      </p>}
      <div className="card overflow-hidden">
        <div className="divide-y divide-forest-50">
          {users.map((u) => {
            const profile = profiles.get(u.id);
            return (
              <div key={u.id} className="flex flex-wrap items-center gap-3 sm:gap-4 p-4">
                <Avatar name={u.name} color={u.avatarColor} size={40} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-forest-900 truncate">{u.name}</p>
                    {u.isDemo && <DemoBadge />}
                  </div>
                  <p className="text-xs text-forest-500">{[u.email, u.phone, t(`city.${u.city}`)].filter(Boolean).join(' · ')}</p>
                  {profile && (
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      <span className="text-xs text-forest-600">{profile.businessName}</span>
                      <VerificationBadge status={profile.verification} />
                      {profile.rating > 0 && <Stars rating={profile.rating} size={11} />}
                    </div>
                  )}
                </div>
                {role === 'provider' && profile?.verification === 'pending' && (
                  <fieldset disabled={saving || admin.refreshing} className="flex gap-2 w-full xl:w-auto min-w-0 flex-wrap">
                    <VerificationDocument providerId={profile.userId} />
                    <button onClick={() => handleVerification(profile, 'verified')} className="btn-primary text-sm px-3 py-1.5">
                      <Check size={14} /> {t('admin.verify')}
                    </button>
                    <button onClick={() => handleVerification(profile, 'rejected')} className="btn-secondary text-sm px-3 py-1.5">
                      <X size={14} /> {t('admin.reject')}
                    </button>
                  </fieldset>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function VerificationDocument({ providerId }: { providerId: string }) {
  const { t } = useI18n();
  const [url, setUrl] = useState('');
  useEffect(() => {
    if (!url) return;
    const timer = window.setTimeout(() => setUrl(''), 270_000);
    return () => window.clearTimeout(timer);
  }, [url]);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const load = async () => {
    setBusy(true); setError(false);
    try {
      const { data, error: readError } = await supabase.from('provider_verification_documents').select('object_path').eq('provider_id', providerId).order('created_at', { ascending: false }).limit(1).maybeSingle();
      if (readError || !data) throw readError ?? new Error('Document not found');
      const { data: signed, error: signError } = await supabase.storage.from('verification-documents').createSignedUrl(data.object_path, 300);
      if (signError || !signed) throw signError;
      setUrl(signed.signedUrl);
    } catch { recordFailure('adminRead'); setError(true); }
    finally { setBusy(false); }
  };
  return <span className="flex items-center gap-2">{url ? <a href={url} target="_blank" rel="noreferrer" className="btn-secondary text-sm px-3 py-1.5">{t('verification.openDocument')}</a> : <button onClick={() => void load()} disabled={busy} className="btn-secondary text-sm px-3 py-1.5">{busy ? t('common.loading') : t('verification.reviewDocument')}</button>}{error && <span role="alert" className="text-xs text-red-600">{t('verification.loadError')}</span>}</span>;
}

function Requests({ admin }: { admin: AdminDataArg }) {
  const { t, lang } = useI18n();
  const { toast } = useToasts();
  const [detail, setDetail] = useState<ServiceRequest | null>(null);
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState('');

  const handleStatus = async (r: ServiceRequest, status: ServiceRequest['status']) => {
    if (saving || !window.confirm(t('admin.confirmStatus'))) return;
    setSaving(true);
    try { await updateRequest(r.id, { status }, r.status); toast(t('common.confirm'), 'success'); }
    catch { recordFailure('adminWrite'); toast(t('common.actionError'), 'error'); }
    finally { setDetail(null); await admin.reload(); setSaving(false); }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-forest-900 mb-6">{t('dash.allRequests')}</h1>
      <input className="input mb-4" aria-label={t('common.search')} placeholder={t('common.search')} value={query} onChange={(e) => setQuery(e.target.value)} />
      <div className="space-y-2">
        {admin.requests.filter((r) => [r.title, r.city, r.category, admin.users.find((u) => u.id === r.customerId)?.name].some((value) => value?.toLocaleLowerCase().includes(query.toLocaleLowerCase()))).map((r) => {
          const customer = admin.users.find((u) => u.id === r.customerId);
          const offerCount = admin.offers.filter((o) => o.requestId === r.id).length;
          return (
            <button key={r.id} onClick={() => setDetail(r)} className="card p-4 flex items-center gap-4 w-full text-left hover:shadow-card-hover transition-shadow">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-forest-100 text-forest-700 shrink-0">
                <CategoryIcon category={r.category} className="size-5" />
              </span>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-forest-900 truncate">{r.title}</p>
                <p className="text-xs text-forest-500">{customer?.name} · {t(`city.${r.city}`)} · {offerCount} {t('req.offersCount')}</p>
              </div>
              {r.isDemo && <DemoBadge />}
              <RequestStatusBadge status={r.status} />
            </button>
          );
        })}
      </div>
      {detail && (
        <Modal open onClose={() => { if (!saving) setDetail(null); }} title={detail.title} size="lg">
          <div className="space-y-4">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="badge bg-forest-100 text-forest-700">{t(`cat.${detail.category}`)}</span>
              <RequestStatusBadge status={detail.status} />
              {detail.isDemo && <DemoBadge />}
            </div>
            <p className="text-sm text-forest-700">{detail.description}</p>
            <RequestPhotos paths={detail.photoUrls} />
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><p className="text-xs text-forest-400">{t('auth.city')}</p><p className="font-medium">{t(`city.${detail.city}`)}</p></div>
              <div><p className="text-xs text-forest-400">{t('req.preferredDate')}</p><p className="font-medium">{formatDate(detail.preferredDate, lang)}</p></div>
              {detail.budget != null && <div><p className="text-xs text-forest-600">{t('req.budget')}</p><p className="font-medium">{formatEur(detail.budget)}</p></div>}
            </div>
            <div className="flex gap-2">
              {detail.status === 'open' && (
                <button disabled={saving} onClick={() => handleStatus(detail, 'cancelled')} className="btn-secondary text-sm">{t('common.cancel')}</button>
              )}
              {detail.status === 'in_progress' && (
                <button disabled={saving} onClick={() => handleStatus(detail, 'completed')} className="btn-primary text-sm">
                  <Check size={14} /> {t('req.completed')}
                </button>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

function Offers({ admin }: { admin: AdminDataArg }) {
  const { t, lang } = useI18n();
  const [query, setQuery] = useState('');
  return (
    <div>
      <h1 className="text-2xl font-bold text-forest-900 mb-6">{t('dash.allOffers')}</h1>
      <input className="input mb-4" aria-label={t('common.search')} placeholder={t('common.search')} value={query} onChange={(e) => setQuery(e.target.value)} />
      <div className="card overflow-hidden">
        <div className="divide-y divide-forest-50">
          {admin.offers.filter((o) => [admin.requests.find((r) => r.id === o.requestId)?.title, admin.users.find((u) => u.id === o.providerId)?.name, admin.profiles.find((p) => p.userId === o.providerId)?.businessName].some((value) => value?.toLocaleLowerCase().includes(query.toLocaleLowerCase()))).map((o) => {
            const req = admin.requests.find((r) => r.id === o.requestId);
            const provider = admin.users.find((u) => u.id === o.providerId);
            const profile = admin.profiles.find((p) => p.userId === o.providerId);
            return (
              <div key={o.id} className="flex flex-wrap items-center gap-3 p-4">
                <div className="basis-full lg:basis-40 grow min-w-0">
                  <p className="font-medium text-forest-900 truncate">{req?.title ?? '—'}</p>
                  <p className="text-xs text-forest-500">{profile?.businessName ?? provider?.name} · {relativeTime(o.createdAt, lang)}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-semibold text-forest-900">{formatEur(o.price)}</p>
                </div>
                <OfferStatusBadge status={o.status} />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Complaints({ admin }: { admin: AdminDataArg }) {
  const { t, lang } = useI18n();
  const { toast } = useToasts();
  const [detail, setDetail] = useState<Complaint | null>(null);
  const [decision, decide] = useState<'resolved' | 'dismissed' | null>(null);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const open = admin.complaints.filter((c) => c.status === 'open');
  const closed = admin.complaints.filter((c) => c.status !== 'open');

  const handleStatus = async (c: Complaint, status: 'resolved' | 'dismissed') => {
    if (saving || note.trim().length < 3 || status !== decision) return;
    setSaving(true);
    try { await updateComplaintStatus(c.id, status, note); setNote(''); toast(t('common.confirm'), 'success'); setDetail(null); void admin.reload(); }
    catch { recordFailure('adminWrite'); toast(t('common.actionError'), 'error'); }
    finally { setSaving(false); }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-forest-900 mb-6">{t('dash.complaints')}</h1>
      {admin.complaints.length === 0 ? (
        <EmptyState icon={<MessageSquare size={40} />} title={t('admin.noComplaints')} />
      ) : (
        <div className="space-y-4">
          {open.length > 0 && (
            <div>
              <h2 className="font-semibold text-forest-800 mb-2">{t('admin.openComplaints')}</h2>
              <div className="space-y-2">
                {open.map((c) => {
                  const against = admin.users.find((u) => u.id === c.againstUserId);
                  const filedBy = admin.users.find((u) => u.id === c.filedBy);
                  return (
                    <button key={c.id} onClick={() => { decide(null); setNote(''); setDetail(c); }} className="card p-4 flex items-center gap-4 w-full text-left hover:shadow-card-hover transition-shadow">
                      <AlertCircle size={20} className="text-red-500 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-forest-900 truncate">{c.reason}</p>
                        <p className="text-xs text-forest-500">{filedBy?.name} → {against?.name} · {relativeTime(c.createdAt, lang)}</p>
                      </div>
                      {c.isDemo && <DemoBadge />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          {closed.length > 0 && (
            <div>
              <h2 className="font-semibold text-forest-800 mb-2">{cases.closed[lang]}</h2>
              <div className="space-y-2">
                {closed.map((c) => (
                  <div key={c.id} className="card p-4 flex items-center gap-4">
                    <Check size={20} className="text-forest-500" />
                    <div className="flex-1 min-w-0 break-words"><p>{c.reason}</p><p className="text-sm text-forest-600">{c.resolution}</p></div>
                    <span className="badge bg-forest-100 text-forest-600">{t(`complaint.${c.status}`)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
      {detail && (
        <Modal open onClose={() => { if (!saving) setDetail(null); }} title={t('dash.complaints')}>
          <div className="space-y-4">
            <strong className="break-words">{admin.requests.find(r => r.id === detail.requestId)?.title}</strong>
            <p className="text-sm text-forest-700 break-words">{detail.reason}</p>
            <label className="block text-sm">{cases.note[lang]}<textarea value={note} rows={3} minLength={3} maxLength={1000} disabled={saving || !!decision} className="input mt-2" onChange={e => setNote(e.target.value)} /></label>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><p className="text-xs text-forest-400">{t('admin.complainant')}</p><p className="font-medium">{admin.users.find((u) => u.id === detail.filedBy)?.name}</p></div>
              <div><p className="text-xs text-forest-400">{t('admin.against')}</p><p className="font-medium">{admin.users.find((u) => u.id === detail.againstUserId)?.name}</p></div>
            </div>
            {decision ? <div className="space-y-3">
              <p className="font-semibold">{cases[decision][lang]} · {t('admin.confirmStatus')}</p>
              <div className="flex flex-wrap gap-2">
                <button className="btn-secondary" disabled={saving} onClick={() => decide(null)}>{t('common.cancel')}</button>
                <button className="btn-primary" disabled={saving} onClick={() => void handleStatus(detail, decision)}>{saving ? '…' : t('common.confirm')}</button>
              </div>
            </div> : <div className="flex flex-wrap gap-2">
              <button disabled={note.trim().length < 3} onClick={() => decide('resolved')} className="btn-primary text-sm">
                <Check size={14} /> {cases.resolve[lang]}
              </button>
              <button disabled={note.trim().length < 3} onClick={() => decide('dismissed')} className="btn-secondary text-sm">
                <X size={14} /> {cases.dismiss[lang]}
              </button>
            </div>}
          </div>
        </Modal>
      )}
    </div>
  );
}

function Reviews({ admin }: { admin: AdminDataArg }) {
  const { t, lang } = useI18n();
  return <div><h1 className="text-2xl font-bold text-forest-900 mb-6">{t('dash.reviews')}</h1>
    {admin.reviews.length === 0 ? <EmptyState icon={<Star size={40} />} title={t('admin.reviewsEmpty')} /> :
      <div className="space-y-3">{admin.reviews.map((review) => <div key={review.id} className="card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><p className="font-medium text-forest-900">{admin.users.find((u) => u.id === review.customerId)?.name ?? '—'} → {admin.profiles.find((p) => p.userId === review.providerId)?.businessName || admin.users.find((u) => u.id === review.providerId)?.name || '—'}</p><Stars rating={review.rating} size={14} /></div>
        <p className="text-xs text-forest-500 mt-1">{admin.requests.find((r) => r.id === review.requestId)?.title ?? '—'} · {relativeTime(review.createdAt, lang)}</p><p className="text-sm text-forest-700 mt-2">{review.comment}</p>
      </div>)}</div>}
  </div>;
}

function Revenue() {
  const { t } = useI18n();
  return <div><h1 className="text-2xl font-bold text-forest-900 mb-6">{t('dash.revenue')}</h1><TestCheckout /></div>;
}
