import { Star, CheckCircle2, Clock, XCircle, XOctagon } from 'lucide-react';
import type { ProviderVerification, RequestStatus, OfferStatus } from '@/types';
import { useI18n } from '@/i18n/context';

export function Stars({ rating, size = 14 }: { rating: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          size={size}
          className={n <= Math.round(rating) ? 'fill-sand-400 text-sand-400' : 'text-forest-200'}
        />
      ))}
      <span className="ml-1 text-xs font-medium text-forest-600">{rating.toFixed(1)}</span>
    </span>
  );
}

export function VerificationBadge({ status }: { status: ProviderVerification }) {
  const { t } = useI18n();
  const map = {
    verified: { icon: CheckCircle2, cls: 'bg-forest-100 text-forest-700', label: t('prov.verified') },
    pending: { icon: Clock, cls: 'bg-sand-100 text-sand-700', label: t('prov.pending') },
    unverified: { icon: XCircle, cls: 'bg-forest-50 text-forest-400', label: t('prov.unverified') },
    rejected: { icon: XOctagon, cls: 'bg-red-100 text-red-700', label: t('prov.rejected') },
  };
  const { icon: Icon, cls, label } = map[status];
  return (
    <span className={`badge ${cls}`}>
      <Icon size={12} />
      {label}
    </span>
  );
}

export function RequestStatusBadge({ status }: { status: RequestStatus }) {
  const { t } = useI18n();
  const map = {
    open: 'bg-forest-100 text-forest-700',
    in_progress: 'bg-sand-100 text-sand-700',
    completed: 'bg-forest-600 text-white',
    cancelled: 'bg-forest-100 text-forest-400',
  };
  return <span className={`badge ${map[status]}`}>{t(`req.${status}`)}</span>;
}

export function OfferStatusBadge({ status }: { status: OfferStatus }) {
  const { t } = useI18n();
  const map: Record<OfferStatus, string> = {
    pending: 'bg-sand-100 text-sand-700',
    accepted: 'bg-forest-100 text-forest-700',
    declined: 'bg-forest-50 text-forest-400',
    expired: 'bg-forest-50 text-forest-400',
  };
  return <span className={`badge ${map[status]}`}>{t(`offer.${status}`)}</span>;
}

export function DemoBadge() {
  const { t } = useI18n();
  return <span className="badge bg-sand-100 text-sand-700 font-bold">{t('common.demo')}</span>;
}
