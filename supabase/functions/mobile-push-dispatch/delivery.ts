export type Job = {
  id: number;
  device_id: string;
  token: string;
  claim_token: string;
  language: string;
  kind: 'offer' | 'message' | 'test';
  panel: 'customer' | 'provider';
  ticket: string | null;
};
type Result = { status?: string; id?: string; details?: { error?: string } };
const labels: Record<string, Record<Job['kind'], string>> = {
  tr: {
    test: 'Bildirimler çalışıyor. Bu bir test bildirimidir.',
    message: 'Yeni bir mesajınız var.',
    offer: 'Tekliflerinizde güncelleme var.',
  },
  en: {
    test: 'Notifications are working. This is a test.',
    message: 'You have a new message.',
    offer: 'There is an update to your offers.',
  },
  cnr: {
    test: 'Obavještenja rade. Ovo je probno obavještenje.',
    message: 'Imate novu poruku.',
    offer: 'Imate novosti o ponudama.',
  },
  ru: {
    test: 'Уведомления работают. Это тест.',
    message: 'У вас новое сообщение.',
    offer: 'Есть обновления предложений.',
  },
};
export function payload(j: Job) {
  return {
    to: j.token,
    title: 'PRISKOČI',
    body: (labels[j.language] ?? labels.cnr)[j.kind],
    channelId: 'default',
    priority: 'high',
    sound: 'default',
    ttl: 3600,
    data: { kind: j.kind, role: j.panel, device: j.device_id },
  };
}
export function finish(j: Job, result?: Result) {
  const key = { id: j.id, claim: j.claim_token };
  if (result?.status === 'ok') {
    if (j.ticket) return { ...key, state: 'ok' };
    if (result.id) return { ...key, state: 'ticket', ticket: result.id };
  }
  const reason = result?.details?.error;
  if (reason === 'DeviceNotRegistered') return { ...key, state: 'gone', token: j.token };
  if (
    reason === 'InvalidCredentials' ||
    reason === 'MismatchSenderId' ||
    reason === 'MessageTooBig' ||
    reason === 'InvalidProviderToken'
  )
    return { ...key, state: 'error' };
  return { ...key, state: 'retry' };
}
export async function deliver(jobs: Job[], request: typeof fetch = fetch) {
  const pending = jobs.filter((j) => !j.ticket),
    receipts = jobs.filter((j) => j.ticket);
  const run = async (batch: Job[], check: boolean) => {
    if (!batch.length) return [];
    try {
      const response = await request('https://exp.host/--/api/v2/push/' + (check ? 'getReceipts' : 'send'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(check ? { ids: batch.map((j) => j.ticket) } : batch.map(payload)),
        signal: AbortSignal.timeout(12000),
      });
      if (!response.ok) throw new Error('Push endpoint unavailable');
      const { data } = await response.json();
      if (!data || (!check && (!Array.isArray(data) || data.length !== batch.length)))
        throw new Error('Incomplete response');
      return batch.map((j, i) => finish(j, check ? data[j.ticket!] : data[i]));
    } catch {
      return batch.map((j) => finish(j));
    }
  };
  return (await Promise.all([run(pending, false), run(receipts, true)])).flat();
}
