import { Clock3, FileText, History, Ticket, Wallet } from 'lucide-react';
import { useI18n } from '@/i18n/context';
import { formatEur } from '@/lib/format';

const packages = [
  { offers: 5, price: 7.5, discount: 0 },
  { offers: 15, price: 20, discount: 11 },
  { offers: 30, price: 36, discount: 20 },
];

export function WalletPanel() {
  const { t } = useI18n();
  return <div className="space-y-6">
    <div><h1 className="text-2xl font-bold text-forest-900">{t('wallet.title')}</h1><p className="text-sm text-forest-500 mt-1">{t('wallet.subtitle')}</p></div>
    <div className="rounded-xl border border-forest-200 bg-forest-50 p-5 flex gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-forest-700"><Wallet size={20} /></span>
      <div><h2 className="font-semibold text-forest-900">{t('wallet.comingSoon')}</h2><p className="text-sm text-forest-600 mt-1">{t('wallet.statusDescription')}</p></div>
    </div>
    <section>
      <div className="mb-4"><h2 className="font-semibold text-lg text-forest-900">{t('wallet.packages')}</h2><p className="text-sm text-forest-500 mt-1">{t('wallet.packageDescription')}</p></div>
      <div className="grid gap-3 sm:grid-cols-3">
        {packages.map((item) => <div key={item.offers} className="card p-5 flex flex-col gap-4">
          <div className="flex justify-between items-start gap-2"><span className="flex h-10 w-10 items-center justify-center rounded-lg bg-forest-100 text-forest-700"><Ticket size={20} /></span>{item.discount > 0 && <span className="badge bg-sand-100 text-sand-700">{item.discount === 11 ? t('wallet.discountApprox11') : t('wallet.discount20')}</span>}</div>
          <div><p className="font-semibold text-forest-900">{item.offers} {t('wallet.offers')}</p><p className="font-display text-3xl font-bold text-forest-900 mt-2">{formatEur(item.price)}</p><p className="text-xs text-forest-500 mt-1">{item.offers === 15 ? t('wallet.approximately') : ''}{formatEur(item.price / item.offers)} {t('wallet.perOffer')}</p></div>
          <span className="mt-auto text-sm text-forest-500 flex items-center gap-1.5"><Clock3 size={15} />{t('wallet.notAvailable')}</span>
        </div>)}
      </div>
    </section>
    <div className="grid sm:grid-cols-2 gap-3">
      <div className="card p-4 flex gap-3"><History className="text-forest-500 shrink-0" size={20} /><div><p className="font-semibold text-forest-900">{t('wallet.history')}</p><p className="text-sm text-forest-500 mt-1">{t('wallet.historyDescription')}</p></div></div>
      <div className="card p-4 flex gap-3"><FileText className="text-forest-500 shrink-0" size={20} /><div><p className="font-semibold text-forest-900">{t('wallet.invoices')}</p><p className="text-sm text-forest-500 mt-1">{t('wallet.invoicesDescription')}</p></div></div>
    </div>
  </div>;
}
