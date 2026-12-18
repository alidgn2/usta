import { useCallback, useEffect, useRef, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';

export type Work = {
  offer_id: string;
  rating: number;
  review_count: number;
  verified: boolean;
  photos: string[];
};
export function useWorkSamples(client: SupabaseClient | null, request: string) {
  const [record, set] = useState<{ id: string; rows: Work[] }>();
  useEffect(() => {
    let active = true;
    if (client)
      void client.rpc('priskoci_offer_portfolios', { p_request_id: request }).then(({ data, error }) => {
        if (active && !error && Array.isArray(data)) set({ id: request, rows: data });
      });
    return () => {
      active = false;
    };
  }, [client, request]);
  return (offer: string) =>
    record?.id === request ? record.rows.find((x) => x.offer_id === offer) : undefined;
}
export const workLimit = 9;
const extensions: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
export function usePortfolio(client: SupabaseClient | null, user: string) {
  const folder = user + '/work';
  const [list, setList] = useState<string[]>([]);
  const [error, fail] = useState(false);
  const [busy, setBusy] = useState(true);
  const locked = useRef(false);
  const reload = useCallback(async () => {
    if (!client) return;
    const { data, error } = await client.storage
      .from('provider-logos')
      .list(folder, { limit: workLimit, sortBy: { column: 'created_at', order: 'desc' } });
    if (error) throw error;
    setList(
      data.filter((x) => /^[a-f0-9-]+\.(jpg|png|webp)$/.test(x.name)).map((x) => folder + '/' + x.name),
    );
  }, [client, folder]);
  useEffect(() => {
    void reload()
      .catch(() => fail(true))
      .finally(() => setBusy(false));
  }, [reload]);
  async function update(action: () => Promise<void>) {
    if (locked.current || !client) return;
    locked.current = true;
    setBusy(true);
    fail(false);
    try {
      await action();
      await reload();
    } catch {
      fail(true);
    } finally {
      setBusy(false);
      locked.current = false;
    }
  }
  const bucket = client?.storage.from('provider-logos');
  return {
    list,
    error,
    busy,
    retry: () => update(async () => {}),
    add: (bytes: ArrayBuffer, type: string, id: string) =>
      update(async () => {
        const ext = extensions[type];
        if (!bucket || !ext || list.length >= workLimit || !bytes.byteLength || bytes.byteLength > 5242880)
          throw Error();
        const { error } = await bucket.upload(folder + '/' + id + '.' + ext, bytes, {
          contentType: type,
          upsert: false,
        });
        if (error) throw error;
      }),
    remove: (path: string) =>
      update(async () => {
        if (!bucket || !list.includes(path) || !path.startsWith(folder + '/')) throw Error();
        const { error } = await bucket.remove([path]);
        if (error) throw error;
      }),
  };
}
