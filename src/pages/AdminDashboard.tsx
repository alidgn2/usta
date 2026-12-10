import { useEffect, useMemo, useState } from 'react';
import {
  Users, Wrench, Inbox, FilePlus2, MessageSquare,
  Check, X, AlertCircle, ArrowRight,
} from 'lucide-react';
import { useI18n } from '@/i18n/context';
import { useToasts } from '@/hooks/useToasts';
import {
  fetchAllUsers, fetchAllProviderProfiles, fetchAllRequests, fetchAllOffers,
  fetchAllPayments, fetchComplaints, updateProviderVerification, updateRequest,
  updateComplaintStatus, createRefund,
} from '@/data/api';
import type { User, ProviderProfile, ServiceRequest, Offer, PaymentRecord, Complaint } from '@/types';
import { AdminSidebar, type AdminTab } from '@/components/DashLayout';
import { Modal } from '@/components/Modal';
import { EmptyState } from '@/components/Feedback';
import { CategoryIcon } from '@/components/CategoryIcon';
import { RequestStatusBadge, OfferStatusBadge, VerificationBadge, Stars, DemoBadge } from '@/components/Badges';
import { Avatar } from '@/components/Avatar';
import { formatEur, formatDate, relativeTime } from '@/lib/format';
import { supabase } from '@/lib/supabase';

interface AdminData {
  users: User[];
  profiles: ProviderProfile[];
  requests: ServiceRequest[];
  offers: Offer[];
  payments: PaymentRecord[];
  complaints: Complaint[];
}

function useAdminData() {
  const [data, setData] = useState<AdminData>({
    users: [], profiles: [], requests: [], offers: [], payments: [], complaints: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = async () => {
    try {
      const [users, profiles, requests, offers, payments, complaints] = await Promise.all([
        fetchAllUsers(), fetchAllProviderProfiles(), fetchAllRequests(),
        fetchAllOffers(), fetchAllPayments(), fetchComplaints(),
      ]);
      setData({ users, profiles, requests, offers, payments, complaints });
      setError(null);
    } catch {
      setError('loadError');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { reload(); }, []);

  return { ...data, loading, error, reload };
}

export function AdminDashboard() {
  const { t } = useI18n();
  const [tab, setTab] = useState<AdminTab>('overview');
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
      {tab === 'overview' && <Overview admin={admin} onTab={setTab} />}
      {tab === 'customers' && <UsersTable admin={admin} role="customer" />}
      {tab === 'providers' && <UsersTable admin={admin} role="provider" />}
      {tab === 'requests' && <Requests admin={admin} />}
      {tab === 'offers' && <Offers admin={admin} />}
      {tab === 'complaints' && <Complaints admin={admin} />}
      {tab === 'revenue' && <Revenue admin={admin} />}
    </AdminSidebar>
  );
}

function setLoadingAgain(admin: { reload: () => Promise<void> }) {
  admin.reload();
}

type AdminDataArg = ReturnType<typeof useAdminData>;

function Overview({ admin, onTab }: { admin: AdminDataArg; onTab: (t: AdminTab) => void }) {
  const { t, lang } = useI18n();
  const totalUsers = admin.users.filter((u) => u.role !== 'admin').length;
  const revenue = admin.payments.reduce((s, p) => s + p.amount, 0);
  const pendingVer = admin.profiles.filter((p) => p.verification === 'pending').length;
  const openComplaints = admin.complaints.filter((c) => c.status === 'open').length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-forest-900">{t('dash.overview')}</h1>
        <p className="text-sm text-forest-500 mt-1">USTA.ME — {t('role.admin')}</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={<Users size={20} />} label={t('admin.totalUsers')} value={String(totalUsers)} />
        <StatCard icon={<Wrench size={20} />} label={t('admin.totalProviders')} value={String(admin.profiles.length)} />
        <StatCard icon={<Inbox size={20} />} label={t('admin.totalRequests')} value={String(admin.requests.length)} />
        <StatCard icon={<FilePlus2 size={20} />} label={t('admin.totalOffers')} value={String(admin.offers.length)} />
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="card p-5 bg-gradient-to-br from-forest-700 to-forest-900 text-white">
          <p className="text-sm text-forest-100">{t('admin.totalRevenue')}</p>
          <p className="font-display text-3xl font-bold mt-1">{formatEur(revenue)}</p>
          <p className="text-xs text-forest-200 mt-2 flex items-center gap-1"><AlertCircle size={12} />{t('footer.demoNote')}</p>
        </div>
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
          <h2 className="font-semibold text-forest-900 mb-3">{t('admin.openComplaints')}</h2>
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
    <div className="card p-5">
      <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-forest-100 text-forest-700">{icon}</span>
      <p className="mt-3 font-display text-2xl font-bold text-forest-900">{value}</p>
      <p className="text-xs text-forest-500 mt-0.5">{label}</p>
    </div>
  );
}

function UsersTable({ admin, role }: { admin: AdminDataArg; role: 'customer' | 'provider' }) {
  const { t } = useI18n();
  const { toast } = useToasts();
  const users = admin.users.filter((u) => u.role === role);

  const handleVerification = async (profile: ProviderProfile, verification: 'verified' | 'rejected') => {
    try {
      await updateProviderVerification(profile.id, verification);
      toast(verification === 'verified' ? t('admin.verify') : t('admin.reject'), 'success');
      admin.reload();
    } catch { toast(t('common.actionError'), 'error'); }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-forest-900 mb-6">{role === 'customer' ? t('dash.customers') : t('dash.providers')}</h1>
      <div className="card overflow-hidden">
        <div className="divide-y divide-forest-50">
          {users.map((u) => {
            const profile = admin.profiles.find((p) => p.userId === u.id);
            return (
              <div key={u.id} className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 p-4">
                <Avatar name={u.name} color={u.avatarColor} size={40} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-forest-900 truncate">{u.name}</p>
                    {u.isDemo && <DemoBadge />}
                  </div>
                  <p className="text-xs text-forest-500">{u.phone} · {t(`city.${u.city}`)}</p>
                  {profile && (
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      <span className="text-xs text-forest-600">{profile.businessName}</span>
                      <VerificationBadge status={profile.verification} />
                      {profile.rating > 0 && <Stars rating={profile.rating} size={11} />}
                    </div>
                  )}
                </div>
                {profile && profile.verification === 'pending' && (
                  <div className="flex gap-2 shrink-0 flex-wrap">
                    <VerificationDocument providerId={profile.userId} />
                    <button onClick={() => handleVerification(profile, 'verified')} className="btn-primary text-sm px-3 py-1.5">
                      <Check size={14} /> {t('admin.verify')}
                    </button>
                    <button onClick={() => handleVerification(profile, 'rejected')} className="btn-secondary text-sm px-3 py-1.5">
                      <X size={14} /> {t('admin.reject')}
                    </button>
                  </div>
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
    } catch { setError(true); }
    finally { setBusy(false); }
  };
  return <span className="flex items-center gap-2">{url ? <a href={url} target="_blank" rel="noreferrer" className="btn-secondary text-sm px-3 py-1.5">{t('verification.openDocument')}</a> : <button onClick={() => void load()} disabled={busy} className="btn-secondary text-sm px-3 py-1.5">{busy ? t('common.loading') : t('verification.reviewDocument')}</button>}{error && <span role="alert" className="text-xs text-red-600">{t('verification.loadError')}</span>}</span>;
}

function Requests({ admin }: { admin: AdminDataArg }) {
  const { t, lang } = useI18n();
  const { toast } = useToasts();
  const [detail, setDetail] = useState<ServiceRequest | null>(null);

  const handleStatus = async (r: ServiceRequest, status: ServiceRequest['status']) => {
    await updateRequest(r.id, { status });
    toast(t('common.confirm'), 'success');
    setDetail(null);
    admin.reload();
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-forest-900 mb-6">{t('dash.allRequests')}</h1>
      <div className="space-y-2">
        {admin.requests.map((r) => {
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
        <Modal open onClose={() => setDetail(null)} title={detail.title} size="lg">
          <div className="space-y-4">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="badge bg-forest-100 text-forest-700">{t(`cat.${detail.category}`)}</span>
              <RequestStatusBadge status={detail.status} />
              {detail.isDemo && <DemoBadge />}
            </div>
            <p className="text-sm text-forest-700">{detail.description}</p>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><p className="text-xs text-forest-400">{t('auth.city')}</p><p className="font-medium">{t(`city.${detail.city}`)}</p></div>
              <div><p className="text-xs text-forest-400">{t('req.preferredDate')}</p><p className="font-medium">{formatDate(detail.preferredDate, lang)}</p></div>
              {detail.budget && <div><p className="text-xs text-forest-400">{t('req.budget')}</p><p className="font-medium">{formatEur(detail.budget)}</p></div>}
            </div>
            <div className="flex gap-2">
              {detail.status === 'open' && (
                <button onClick={() => handleStatus(detail, 'cancelled')} className="btn-secondary text-sm">{t('common.cancel')}</button>
              )}
              {detail.status === 'in_progress' && (
                <button onClick={() => handleStatus(detail, 'completed')} className="btn-primary text-sm">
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
  return (
    <div>
      <h1 className="text-2xl font-bold text-forest-900 mb-6">{t('dash.allOffers')}</h1>
      <div className="card overflow-hidden">
        <div className="divide-y divide-forest-50">
          {admin.offers.map((o) => {
            const req = admin.requests.find((r) => r.id === o.requestId);
            const provider = admin.users.find((u) => u.id === o.providerId);
            const profile = admin.profiles.find((p) => p.userId === o.providerId);
            return (
              <div key={o.id} className="flex items-center gap-4 p-4">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-forest-900 truncate">{req?.title ?? '—'}</p>
                  <p className="text-xs text-forest-500">{profile?.businessName ?? provider?.name} · {relativeTime(o.createdAt, lang)}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-semibold text-forest-900">{formatEur(o.price)}</p>
                  <p className="text-xs text-forest-400">{formatEur(o.feeAmount)} {t('offer.fee').toLowerCase()}</p>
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

  const open = admin.complaints.filter((c) => c.status === 'open');
  const closed = admin.complaints.filter((c) => c.status !== 'open');

  const handleStatus = async (c: Complaint, status: Complaint['status']) => {
    await updateComplaintStatus(c.id, status);
    toast(t('common.confirm'), 'success');
    setDetail(null);
    admin.reload();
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
                    <button key={c.id} onClick={() => setDetail(c)} className="card p-4 flex items-center gap-4 w-full text-left hover:shadow-card-hover transition-shadow">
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
              <h2 className="font-semibold text-forest-800 mb-2">{t('common.close')}</h2>
              <div className="space-y-2 opacity-60">
                {closed.map((c) => (
                  <div key={c.id} className="card p-4 flex items-center gap-4">
                    <Check size={20} className="text-forest-500" />
                    <p className="text-sm text-forest-700 truncate flex-1">{c.reason}</p>
                    <span className="badge bg-forest-100 text-forest-600">{t(`complaint.${c.status}`)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
      {detail && (
        <Modal open onClose={() => setDetail(null)} title={t('dash.complaints')}>
          <div className="space-y-4">
            <p className="text-sm text-forest-700">{detail.reason}</p>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><p className="text-xs text-forest-400">{t('admin.complainant')}</p><p className="font-medium">{admin.users.find((u) => u.id === detail.filedBy)?.name}</p></div>
              <div><p className="text-xs text-forest-400">{t('admin.against')}</p><p className="font-medium">{admin.users.find((u) => u.id === detail.againstUserId)?.name}</p></div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => handleStatus(detail, 'resolved')} className="btn-primary text-sm">
                <Check size={14} /> {t('admin.resolve')}
              </button>
              <button onClick={() => handleStatus(detail, 'dismissed')} className="btn-secondary text-sm">
                <X size={14} /> {t('admin.dismiss')}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

function Revenue({ admin }: { admin: AdminDataArg }) {
  const { t, lang } = useI18n();
  const { toast } = useToasts();
  const total = admin.payments.reduce((s, p) => s + p.amount, 0);

  const byProvider = useMemo(() => {
    const map = new Map<string, number>();
    admin.payments.forEach((p) => map.set(p.providerId, (map.get(p.providerId) ?? 0) + p.amount));
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [admin.payments]);

  const handleRefund = async (p: PaymentRecord) => {
    const { error } = await createRefund(p.id);
    if (error) { toast(error, 'error'); return; }
    toast(t('admin.refund'), 'success');
    admin.reload();
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-forest-900 mb-6">{t('dash.revenue')}</h1>
      <div className="card p-6 mb-4 bg-gradient-to-br from-forest-700 to-forest-900 text-white">
        <p className="text-sm text-forest-100">{t('admin.totalRevenue')}</p>
        <p className="font-display text-4xl font-bold mt-1">{formatEur(total)}</p>
        <p className="text-xs text-forest-200 mt-2 flex items-center gap-1"><AlertCircle size={12} />{t('footer.demoNote')}</p>
      </div>

      <div className="card overflow-hidden mb-4">
        <p className="p-4 text-sm font-semibold text-forest-800 border-b border-forest-50">{t('dash.payments')}</p>
        <div className="divide-y divide-forest-50">
          {admin.payments.length === 0 ? (
            <p className="p-6 text-sm text-forest-400 text-center">—</p>
          ) : (
            admin.payments.map((p) => {
              const provider = admin.users.find((u) => u.id === p.providerId);
              return (
                <div key={p.id} className="flex items-center gap-3 p-4">
                  <Avatar name={provider?.name ?? '?'} color={provider?.avatarColor ?? '#888'} size={36} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-forest-900 truncate">{provider?.name}</p>
                    <p className="text-xs text-forest-500">
                      {p.type === 'refund' ? t('admin.refund') : t('offer.fee')} · {relativeTime(p.createdAt, lang)} · {t(`payment.${p.status}`)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <p className="font-semibold text-forest-900">{p.type === 'refund' ? '-' : ''}{formatEur(p.amount)}</p>
                    {p.type === 'offer_fee' && (
                      <button onClick={() => handleRefund(p)} className="btn-secondary text-xs px-2.5 py-1.5">{t('admin.refund')}</button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      <div className="card overflow-hidden">
        <p className="p-4 text-sm font-semibold text-forest-800 border-b border-forest-50">{t('dash.providers')}</p>
        <div className="divide-y divide-forest-50">
          {byProvider.map(([pid, amount]) => {
            const provider = admin.users.find((u) => u.id === pid);
            const profile = admin.profiles.find((p) => p.userId === pid);
            return (
              <div key={pid} className="flex items-center gap-3 p-4">
                <Avatar name={provider?.name ?? '?'} color={provider?.avatarColor ?? '#888'} size={36} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-forest-900 truncate">{profile?.businessName ?? provider?.name}</p>
                  <p className="text-xs text-forest-500">{admin.offers.filter((o) => o.providerId === pid).length} {t('dash.sentOffers').toLowerCase()}</p>
                </div>
                <p className="font-semibold text-forest-900">{formatEur(amount)}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
