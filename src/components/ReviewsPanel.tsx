import { useCallback, useEffect, useState } from 'react';
import { useI18n } from '@/i18n/context';
import { useSession } from '@/session/context';
import { createReview, fetchMyRequests, fetchOffersForRequest, fetchReviewsForCustomer } from '@/data/api';
import type { Offer, Review, ServiceRequest } from '@/types';
import { Stars } from '@/components/Badges';

export function ReviewsPanel() {
  const { t } = useI18n();
  const { user } = useSession();
  const userId = user?.id;
  const [items, setItems] = useState<{ request: ServiceRequest; offer: Offer }[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const refresh = useCallback(async () => {
    if (!userId) return;
    try {
      const [requests, existing] = await Promise.all([fetchMyRequests(userId, true), fetchReviewsForCustomer(userId, true)]);
      const completed = requests.filter((request) => request.status === 'completed');
      const offers = await Promise.all(completed.map((request) => fetchOffersForRequest(request.id, true)));
      setItems(completed.flatMap((request, index) => {
        const offer = offers[index].find((item) => item.status === 'accepted');
        return offer ? [{ request, offer }] : [];
      }));
      setReviews(existing);
      setError('');
    } catch { setError(t('review.loadError')); }
    finally { setLoading(false); }
  }, [t, userId]);

  useEffect(() => { void refresh(); }, [refresh]);

  const submit = async (requestId: string, providerId: string) => {
    if (!userId || saving) return;
    setSaving(true);
    try {
      await createReview(requestId, providerId, userId, rating, comment.trim());
      setSelected(null);
      setComment('');
      setRating(5);
      await refresh();
    } catch { setError(t('review.saveError')); }
    finally { setSaving(false); }
  };

  return <div className="space-y-4">
    <h1 className="text-2xl font-bold text-forest-900">{t('dash.reviews')}</h1>
    {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    {loading ? <p>{t('common.loading')}</p> : items.length === 0 ? <p className="text-forest-500">{t('req.completed')}</p> : items.map(({ request, offer }) => {
      const review = reviews.find((item) => item.requestId === request.id);
      return <div key={request.id} className="card p-4 space-y-3">
        <p className="font-medium">{request.title}</p>
        {review ? <><Stars rating={review.rating} /><p>{review.comment}</p></> : selected === request.id ? <>
          <label className="label" htmlFor={`rating-${request.id}`}>{t('review.rating')}</label>
          <select id={`rating-${request.id}`} className="input" value={rating} onChange={(event) => setRating(Number(event.target.value))}>{[1, 2, 3, 4, 5].map((value) => <option key={value} value={value}>{value}</option>)}</select>
          <label className="label" htmlFor={`comment-${request.id}`}>{t('review.comment')}</label>
          <textarea id={`comment-${request.id}`} className="input" maxLength={2000} value={comment} onChange={(event) => setComment(event.target.value)} />
          <div className="flex gap-2"><button className="btn-primary" disabled={saving} onClick={() => void submit(request.id, offer.providerId)}>{t('review.submit')}</button><button className="btn-secondary" onClick={() => setSelected(null)}>{t('common.cancel')}</button></div>
        </> : <button className="btn-primary" onClick={() => setSelected(request.id)}>{t('review.submit')}</button>}
      </div>;
    })}
  </div>;
}
