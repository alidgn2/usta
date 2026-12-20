import { useState } from 'react';
import { local, offerPackages, packageCount } from '@/help/topics';
import { useI18n } from '@/i18n/context';
import { supabase } from '@/lib/supabase';

const note = local(
  'Test plaćanja bez naplate i bez dodavanja ponuda.',
  'Test ödemesi. Para çekilmez ve hesaba teklif hakkı eklenmez.',
  'Test payment. No money is charged and no credits are added.',
  'Тестовая оплата. Деньги не списываются, кредиты не начисляются.',
);

export function TestCheckout() {
  const { t, lang } = useI18n();
  const [pending, setPending] = useState<number>();
  const [failed, setFailed] = useState(false);
  async function open(count: number) {
    if (pending) return;
    setPending(count);
    setFailed(false);
    try {
      const { data, error } = await supabase.functions.invoke('pocketsflow-test', { body: { count } });
      if (error || !data?.url) throw Error();
      const url = new URL(data.url);
      if (url.origin !== 'https://priskoci.pocketsflow.com' || url.pathname !== '/checkout') throw Error();
      window.location.assign(url.href);
    } catch {
      setFailed(true);
      setPending(undefined);
    }
  }
  return (
    <section className="card p-6">
      <h2 className="font-semibold text-forest-900 text-lg">Pocketsflow · TEST</h2>
      <p className="my-3 text-forest-700">{note[lang]}</p>
      <div className="flex gap-3 flex-wrap">
        {offerPackages.map(({ count, price }) => (
          <button className="btn-secondary" key={count} disabled={!!pending} onClick={() => void open(count)}>
            {pending === count ? t('common.loading') : packageCount(count)[lang] + ' · ' + price.toFixed(2) + ' €'}
          </button>
        ))}
      </div>
      {failed && <p role="alert" className="mt-3 text-red-700">{t('common.loadError')}</p>}
    </section>
  );
}
