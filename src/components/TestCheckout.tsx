import { webPackages } from './OfferPrice';
import { useState, useEffect } from 'react';
import { local, packagePrice, packageCount } from '@/help/topics';
import { useI18n } from '@/i18n/context';
import { supabase } from '@/lib/supabase';

const note = local(
  'Samo testni krediti. Nema naplate ni slanja stvarne ponude.',
  'Sadece test bakiyesi kullanılır. Para çekilmez, gerçek ilanlara teklif gönderilmez.',
  'Test credits only. No charges or real offers.',
  'Только тестовые кредиты. Без оплаты и реальных предложений.',
);
const labels = [
  local('Dostupno', 'Kalan hak', 'Available', 'Доступно'),
  local('Kupljeno', 'Yüklenen', 'Purchased', 'Куплено'),
  local('Iskorišćeno', 'Kullanılan', 'Used', 'Использовано'),
  local('Vraćeno', 'İade edilen', 'Refunded', 'Возврат'),
  local('Za odbitak', 'Sonraki paketten düşülecek', 'Deduct from next pack', 'К вычету'),
];
const useOne = local('Pošalji test ponudu', 'Test teklifi gönder', 'Send a test offer', 'Тестовое предложение');
type Balance = { available: number; bought: number; spent: number; returned: number; debt: number };

export function TestCheckout() {
  const { t, lang } = useI18n();
  const [pending, setPending] = useState<number>();
  const [failed, setFailed] = useState(false);
  const [wallet, setWallet] = useState<Balance>();
  const [readError, setReadError] = useState(false);
  const [request, setRequest] = useState(() => crypto.randomUUID());
  useEffect(() => {
    if (pending !== undefined) return;
    let active = true;
    async function refresh() {
      if (document.hidden) return;
      const { data, error } = await supabase.rpc('pf_test_wallet');
      if (!active) return;
      setReadError(!!error);
      if (!error) setWallet(data);
    }
    void refresh();
    const timer = window.setInterval(refresh, 10000);
    window.addEventListener('focus', refresh);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
    };
  }, [pending]);
  async function spend() {
    if (pending !== undefined || !wallet?.available) return;
    setPending(0);
    setFailed(false);
    try {
      const { data, error } = await supabase.rpc('pf_test_wallet', { p_request: request });
      if (error) throw error;
      setWallet(data);
      setRequest(crypto.randomUUID());
    } catch {
      setFailed(true);
    } finally {
      setPending(undefined);
    }
  }
  async function open(count: number) {
    if (pending !== undefined) return;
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
      {wallet && <dl className="my-5 flex flex-wrap gap-5">
        {[wallet.available, wallet.bought, wallet.spent, wallet.returned, wallet.debt].map((value, i) =>
          i === 4 && !value ? null : <div key={i}>
            <dt className="text-sm text-forest-600">{labels[i][lang]}</dt>
            <dd className="text-2xl font-bold text-forest-900">{value}</dd>
          </div>)}
      </dl>}
      <button className="btn-primary mb-5" onClick={() => void spend()}
        disabled={!wallet?.available || readError || pending !== undefined}>
        {pending === 0 ? t('common.loading') : useOne[lang] + ' (−1)'}
      </button>
      <div className="flex gap-3 flex-wrap">
        {webPackages.map(({ count, price }) => (
          <button className="btn-secondary" key={count} disabled={pending !== undefined} onClick={() => void open(count)}>
            {pending === count ? t('common.loading') : packageCount(count)[lang] + ' · ' + packagePrice(price, lang)}
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm text-forest-600">{local(
        'Provjerite iznos sa PDV-om prije testa. Drugačiji iznos neće dodati kredite.',
        'Testten önce KDV dahil toplamı kontrol edin. Tutar farklıysa teklif hakkı yüklenmez.',
        'Check the VAT-inclusive total before testing. A different amount will not grant credits.',
        'Проверьте итог с НДС перед тестом. Если сумма отличается, отклики не начисляются.',
      )[lang]}</p>
      {(failed || readError) && <p role="alert" className="mt-3 text-red-700">{t('common.loadError')}</p>}
    </section>
  );
}
