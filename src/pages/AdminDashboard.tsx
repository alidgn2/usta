import { useMemo, useState } from 'react';
import {
  Users, Wrench, Inbox, FilePlus2, MessageSquare, Wallet,
  TrendingUp, Check, X, AlertCircle, ArrowRight, MapPin, Star, ShieldCheck,
} from 'lucide-react';
import { useI18n } from '@/i18n/context';
import { useDataStore } from '@/data/dataStore';
import { useToasts } from '@/hooks/useToasts';
import type { User, ProviderProfile, ServiceRequest, Complaint } from '@/types';
import { AdminSidebar, type AdminTab } from '@/components/DashLayout';
import { Modal } from '@/components/Modal';
import { EmptyState } from '@/components/Feedback';
import { CategoryIcon } from '@/components/CategoryIcon';
import { RequestStatusBadge, OfferStatusBadge, VerificationBadge, Stars, DemoBadge } from '@/components/Badges';
import { Avatar } from '@/components/Avatar';
import { formatEur, formatDate, relativeTime } from '@/lib/format';

export function AdminDashboard() {
  const [tab, setTab] = useState<AdminTab>('overview');
  return (
    <AdminSidebar tab={tab} onTab={setTab}>
      {tab === 'overview' && <Overview onTab={setTab} />}
      {tab === 'customers' && <Customers />}
      {tab === 'providers' && <Providers />}
      {tab === 'requests' && <Requests />}
      {tab === 'offers' && <Offers />}
      {tab === 'complaints' && <Complaints />}
      {tab === 'revenue' && <Revenue />}
    </AdminSidebar>
  );
}

function Overview({ onTab }: { onTab: (t: AdminTab) => void }) {
  const { t } = useI18n();
  const store = useDataStore();
  const totalUsers = store.users.filter((u) => u.role !== 'admin').length;
  const totalProviders = store.profiles.length;
  const totalRequests = store.requests.length;
  const totalOffers = store.offers.length;
  const revenue = store.payments.reduce((s, p) => s + p.amount, 0);
  const pendingVer = store.profiles.filter((p) => p.verification === 'pending').length;
  const openComplaints = store.complaints.filter((c) => c.status === 'open').length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-forest-900">{t('dash.overview')}</h1>
        <p className="text-sm text-forest-500 mt-1">USTA.ME — {t('role.admin')}</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={<Users size={20} />} label={t('admin.totalUsers')} value={String(totalUsers)} />
        <StatCard icon={<Wrench size={20} />} label={t('admin.totalProviders')} value={String(totalProviders)} />
        <StatCard icon={<Inbox size={20} />} label={t('admin.totalRequests')} value={String(totalRequests)} />
        <StatCard icon={<FilePlus2 size={20} />} label={t('admin.totalOffers')} value={String(totalOffers)} />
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

      {/* Quick lists */}
      <div className="grid lg:grid-cols-2 gap-4">
        <div className="card p-5">
          <h2 className="font-semibold text-forest-900 mb-3">{t('dash.allRequests')}</h2>
          <div className="space-y-2">
            {store.requests.slice(0, 5).map((r) => (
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
              {store.complaints.filter((c) => c.status === 'open').slice(0, 5).map((c) => (
                <div key={c.id} className="flex items-center gap-3 text-sm">
                  <AlertCircle size={16} className="text-red-500 shrink-0" />
                  <span className="flex-1 min-w-0 truncate text-forest-800">{c.reason}</span>
                  <span className="text-xs text-forest-400">{relativeTime(c.createdAt)}</span>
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

function UsersTable({ role }: { role: 'customer' | 'provider' }) {
  const { t } = useI18n();
  const store = useDataStore();
  const users = store.users.filter((u) => u.role === role);

  return (
    <div>
      <h1 className="text-2xl font-bold text-forest-900 mb-6">{role === 'customer' ? t('dash.customers') : t('dash.providers')}</h1>
      <div className="card overflow-hidden">
        <div className="divide-y divide-forest-50">
          {users.map((u) => {
            const profile = store.profiles.find((p) => p.userId === u.id);
            return (
              <div key={u.id} className="flex items-center gap-4 p-4">
                <Avatar name={u.name} color={u.avatarColor} size={40} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-forest-900 truncate">{u.name}</p>
                    {u.isDemo && <DemoBadge />}
                  </div>
                  <p className="text-xs text-forest-500">{u.phone} · {t(`city.${u.city}`)}</p>
                  {profile && (
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs text-forest-600">{profile.businessName}</span>
                      <VerificationBadge status={profile.verification} />
                      <Stars rating={profile.rating} size={11} />
                    </div>
                  )}
                </div>
                <div className="text-right shrink-0 hidden sm:block">
                  <p className="text-xs text-forest-400">{relativeTime(u.createdAt)}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Customers() { return <UsersTable role="customer" />; }
function Providers() { return <UsersTable role="provider" />; }

function Requests() {
  const { t } = useI18n();
  const store = useDataStore();
  const { toast } = useToasts();
  const [detail, setDetail] = useState<ServiceRequest | null>(null);

  return (
    <div>
      <h1 className="text-2xl font-bold text-forest-900 mb-6">{t('dash.allRequests')}</h1>
      <div className="space-y-2">
        {store.requests.map((r) => {
          const customer = store.users.find((u) => u.id === r.customerId);
          const offerCount = store.offers.filter((o) => o.requestId === r.id).length;
          return (
            <button key={r.id} onClick={() => setDetail(r)} className="card p-4 flex items-center gap-4 w-full text-left hover:shadow-card-hover transition-shadow">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-forest-100 text-forest-700 shrink-0">
                <CategoryIcon category={r.category} className="size-5" />
              </span>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-forest-900 truncate">{r.title}</p>
                <p className="text-xs text-forest-500">{customer?.name} · {t(`city.${r.city}`)} · {offerCount} {t('req.offersCount')}</p>
              </div>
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
              <div><p className="text-xs text-forest-400">{t('req.preferredDate')}</p><p className="font-medium">{formatDate(detail.preferredDate)}</p></div>
              {detail.budget && <div><p className="text-xs text-forest-400">{t('req.budget')}</p><p className="font-medium">{formatEur(detail.budget)}</p></div>}
            </div>
            <div className="flex gap-2">
              {detail.status === 'open' && (
                <button onClick={() => { store.updateRequest(detail.id, { status: 'cancelled' }); toast(t('common.confirm'), 'success'); setDetail(null); }} className="btn-secondary text-sm">
                  {t('common.cancel')}
                </button>
              )}
              {detail.status === 'in_progress' && (
                <button onClick={() => { store.updateRequest(detail.id, { status: 'completed' }); toast(t('req.completed'), 'success'); setDetail(null); }} className="btn-primary text-sm">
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

function Offers() {
  const { t } = useI18n();
  const store = useDataStore();
  return (
    <div>
      <h1 className="text-2xl font-bold text-forest-900 mb-6">{t('dash.allOffers')}</h1>
      <div className="card overflow-hidden">
        <div className="divide-y divide-forest-50">
          {store.offers.map((o) => {
            const req = store.requests.find((r) => r.id === o.requestId);
            const provider = store.users.find((u) => u.id === o.providerId);
            const profile = store.profiles.find((p) => p.userId === o.providerId);
            return (
              <div key={o.id} className="flex items-center gap-4 p-4">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-forest-900 truncate">{req?.title ?? '—'}</p>
                  <p className="text-xs text-forest-500">{profile?.businessName ?? provider?.name} · {relativeTime(o.createdAt)}</p>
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

function Complaints() {
  const { t } = useI18n();
  const store = useDataStore();
  const { toast } = useToasts();
  const [detail, setDetail] = useState<Complaint | null>(null);

  const open = store.complaints.filter((c) => c.status === 'open');
  const closed = store.complaints.filter((c) => c.status !== 'open');

  return (
    <div>
      <h1 className="text-2xl font-bold text-forest-900 mb-6">{t('dash.complaints')}</h1>
      {store.complaints.length === 0 ? (
        <EmptyState icon={<MessageSquare size={40} />} title={t('admin.noComplaints')} />
      ) : (
        <div className="space-y-4">
          {open.length > 0 && (
            <div>
              <h2 className="font-semibold text-forest-800 mb-2">{t('admin.openComplaints')}</h2>
              <div className="space-y-2">
                {open.map((c) => {
                  const against = store.users.find((u) => u.id === c.againstUserId);
                  const filedBy = store.users.find((u) => u.id === c.filedBy);
                  return (
                    <button key={c.id} onClick={() => setDetail(c)} className="card p-4 flex items-center gap-4 w-full text-left hover:shadow-card-hover transition-shadow">
                      <AlertCircle size={20} className="text-red-500 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-forest-900 truncate">{c.reason}</p>
                        <p className="text-xs text-forest-500">{filedBy?.name} → {against?.name} · {relativeTime(c.createdAt)}</p>
                      </div>
                      <DemoBadge />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          {closed.length > 0 && (
            <div>
              <h2 className="font-semibold text-forest-800 mb-2">—</h2>
              <div className="space-y-2 opacity-60">
                {closed.map((c) => (
                  <div key={c.id} className="card p-4 flex items-center gap-4">
                    <Check size={20} className="text-forest-500" />
                    <p className="text-sm text-forest-700 truncate flex-1">{c.reason}</p>
                    <span className="badge bg-forest-100 text-forest-600">{c.status}</span>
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
              <div><p className="text-xs text-forest-400">Podnosilac</p><p className="font-medium">{store.users.find((u) => u.id === detail.filedBy)?.name}</p></div>
              <div><p className="text-xs text-forest-400">Protiv</p><p className="font-medium">{store.users.find((u) => u.id === detail.againstUserId)?.name}</p></div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => { store.updateComplaint(detail.id, { status: 'resolved' }); toast(t('admin.resolve'), 'success'); setDetail(null); }} className="btn-primary text-sm">
                <Check size={14} /> {t('admin.resolve')}
              </button>
              <button onClick={() => { store.updateComplaint(detail.id, { status: 'dismissed' }); toast(t('admin.dismiss'), 'info'); setDetail(null); }} className="btn-secondary text-sm">
                <X size={14} /> {t('admin.dismiss')}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

function Revenue() {
  const { t } = useI18n();
  const store = useDataStore();
  const total = store.payments.reduce((s, p) => s + p.amount, 0);
  const byProvider = useMemo(() => {
    const map = new Map<string, number>();
    store.payments.forEach((p) => map.set(p.providerId, (map.get(p.providerId) ?? 0) + p.amount));
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [store.payments]);

  return (
    <div>
      <h1 className="text-2xl font-bold text-forest-900 mb-6">{t('dash.revenue')}</h1>
      <div className="card p-6 mb-4 bg-gradient-to-br from-forest-700 to-forest-900 text-white">
        <p className="text-sm text-forest-100">{t('admin.totalRevenue')}</p>
        <p className="font-display text-4xl font-bold mt-1">{formatEur(total)}</p>
        <p className="text-xs text-forest-200 mt-2 flex items-center gap-1"><AlertCircle size={12} />{t('footer.demoNote')}</p>
      </div>
      <div className="card overflow-hidden">
        <p className="p-4 text-sm font-semibold text-forest-800 border-b border-forest-50">{t('dash.providers')}</p>
        <div className="divide-y divide-forest-50">
          {byProvider.map(([pid, amount]) => {
            const provider = store.users.find((u) => u.id === pid);
            const profile = store.profiles.find((p) => p.userId === pid);
            return (
              <div key={pid} className="flex items-center gap-3 p-4">
                <Avatar name={provider?.name ?? '?'} color={provider?.avatarColor ?? '#888'} size={36} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-forest-900 truncate">{profile?.businessName ?? provider?.name}</p>
                  <p className="text-xs text-forest-500">{store.offers.filter((o) => o.providerId === pid).length} {t('dash.sentOffers').toLowerCase()}</p>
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
