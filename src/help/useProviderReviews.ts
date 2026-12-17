import { useCallback, useEffect, useRef, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { local } from './topics';

export const feedback = {
  title: local('Ocjene klijenata', 'Müşteri değerlendirmeleri', 'Customer reviews', 'Отзывы клиентов'),
  none: local('Još nema ocjena.', 'Henüz değerlendirme yok.', 'No reviews yet.', 'Пока нет отзывов.'),
  more: local('Prikaži još', 'Daha fazla göster', 'Show more', 'Показать ещё'),
  retry: local('Pokušaj ponovo', 'Tekrar dene', 'Try again', 'Повторить'),
  failed: local('Ocjene nijesu učitane.', 'Değerlendirmeler yüklenemedi.', 'Unable to load reviews.', 'Не удалось загрузить отзывы.'),
};

type Entry = { id: string; rating: number; comment: string; created_at: string };
type Snapshot = { owner: string; entries: Entry[]; count: number; rating: number };
export function useProviderReviews(client: SupabaseClient | null, owner?: string) {
  const [snapshot, set] = useState<Snapshot>();
  const [failed, fail] = useState(false);
  const [page, changePage] = useState(0);
  const [loading, wait] = useState(true);
  const seq = useRef(0);
  const refresh = useCallback(async () => {
    if (!client || !owner) return;
    const ticket = ++seq.current;
    try {
      const [reviews, profile] = await Promise.all([
        client.from('reviews').select('id,rating,comment,created_at', { count: 'exact' })
          .eq('provider_id', owner).eq('is_demo', false)
          .order('created_at', { ascending: false }).order('id', { ascending: false })
          .range(page * 5, page * 5 + 4),
        client.from('provider_profiles').select('rating').eq('user_id', owner).maybeSingle(),
      ]);
      if (reviews.error || profile.error || !reviews.data) throw Error();
      if (ticket !== seq.current) return;
      const entries: Entry[] = reviews.data;
      const count = reviews.count ?? entries.length;
      set({ owner, entries, count, rating: Number(profile.data?.rating ?? 0) });
      fail(false);
    } catch { if (ticket === seq.current) fail(true); }
    finally { if (ticket === seq.current) wait(false); }
  }, [client, owner, page]);
  useEffect(() => {
    const sequence = seq;
    wait(true);
    void refresh();
    return () => { sequence.current++; };
  }, [refresh]);
  const data = snapshot?.owner === owner ? snapshot : undefined;
  return { data, failed, loading, refresh, page, changePage };
}
