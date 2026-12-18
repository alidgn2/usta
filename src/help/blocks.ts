import { useState, useRef, useEffect, useCallback } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { local } from './topics';

export const blockText = {
  block: local('Blokiraj', 'Engelle', 'Block', 'Заблокировать'),
  unblock: local('Odblokiraj', 'Engeli kaldır', 'Unblock', 'Разблокировать'),
  list: local(
    'Blokirani korisnici',
    'Engellenen kullanıcılar',
    'Blocked users',
    'Заблокированные пользователи',
  ),
  empty: local(
    'Niko nije blokiran.',
    'Engellediğin kimse yok.',
    'You haven’t blocked anyone.',
    'Вы никого не заблокировали.',
  ),
  blocked: local(
    'Blokirali ste ovog korisnika.',
    'Bu kullanıcıyı engelledin.',
    'You blocked this person.',
    'Вы заблокировали пользователя.',
  ),
  unavailable: local(
    'Kontakt nije dostupan.',
    'İletişim kapalı.',
    'Contact unavailable.',
    'Общение недоступно.',
  ),
  detail: local(
    'U oba profila prestaju poruke i nove ponude u oba smjera. Istorija ostaje, a ugovoreni poslovi se ne otkazuju.',
    'Her iki panelde de karşılıklı mesajlaşma ve yeni teklifler durur. Geçmiş korunur, kabul edilen işler iptal olmaz.',
    'Neither of you can send messages or new offers in either role. History stays available and agreed jobs continue.',
    'Сообщения и новые предложения будут недоступны обеим сторонам в обеих ролях. История сохранится, принятые заказы не отменятся.',
  ),
  undo: local(
    'Kontakt je ponovo moguć ako nema druge blokade.',
    'Başka bir engel yoksa tekrar iletişim kurabilirsiniz.',
    'Contact can resume if neither person has a block in place.',
    'Общение возобновится, если нет других блокировок.',
  ),
  retry: local('Pokušaj ponovo', 'Tekrar dene', 'Retry', 'Повторить'),
  error: local(
    'Provjera blokade nije uspjela.',
    'Engel durumu doğrulanamadı.',
    'Could not confirm block status.',
    'Не удалось проверить блокировку.',
  ),
};
export type Limit = { offer_id: string; block_id: string | null; label: string | null };
export async function fetchLimits(client: SupabaseClient) {
  const { data, error } = await client.rpc('priskoci_contact_limits');
  if (error || !Array.isArray(data)) throw Error('contact limits');
  return data as Limit[];
}
export function useBlocks(client: SupabaseClient | null) {
  const [rows, setRows] = useState<Limit[]>();
  const [busy, wait] = useState(false);
  const [error, fail] = useState(false);
  const seq = useRef(0);
  const lock = useRef(false);
  const refresh = useCallback(async () => {
    if (!client || lock.current) return;
    const ticket = ++seq.current;
    try {
      const next = await fetchLimits(client);
      if (ticket === seq.current) {
        setRows(next);
        fail(false);
      }
    } catch {
      if (ticket === seq.current) fail(true);
    }
  }, [client]);
  useEffect(() => {
    const current = seq;
    void refresh();
    const timer = setInterval(refresh, 10000);
    return () => {
      current.current++;
      clearInterval(timer);
    };
  }, [refresh]);
  async function change(offer: string, block: string | null | undefined) {
    if (!client || lock.current) return false;
    lock.current = true;
    wait(true);
    fail(false);
    seq.current++;
    try {
      const { error } = block
        ? await client.rpc('priskoci_unblock', { p_block: block })
        : await client.rpc('priskoci_block', { p_offer: offer });
      if (error) throw error;
      setRows(await fetchLimits(client));
      return true;
    } catch {
      fail(true);
      return false;
    } finally {
      lock.current = false;
      wait(false);
    }
  }
  const byOffer = new Map(rows?.map((r) => [r.offer_id, r]));
  const mine = [...new Map(rows?.filter((r) => r.block_id).map((r) => [r.block_id, r])).values()];
  return {
    ready: !!rows && !error,
    busy,
    error,
    refresh,
    change,
    mine,
    forOffer: (id: string) => byOffer.get(id),
  };
}
export type Blocks = ReturnType<typeof useBlocks>;
