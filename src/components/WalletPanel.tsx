import { webPackages, taxNote, vatLabel } from './OfferPrice';
import { packagePrice, packageCount, packageFree, packageHeading } from '@/help/topics';
import { ArrowRight, Gift } from 'lucide-react';
import { useI18n } from '@/i18n/context';
import { useOfferTerms } from '@/help/useOfferTerms';

export function WalletPanel({ browse }: { browse: () => void }) {
  const { t, lang } = useI18n();
  const terms = useOfferTerms();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-forest-900">{t('wallet.title')}</h1>
      <section className="rounded-[22px] bg-[#1e493a] text-white p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <span className="inline-flex rounded-xl bg-white/10 p-3">
            <Gift size={22} />
          </span>
          <div>
            <h2 className="font-bold text-2xl">{terms.title[lang]}</h2>
            {terms.launch && <p className="text-sm text-forest-100 mt-1">{terms.period[lang]}</p>}
          </div>
        </div>
        <div className="my-6 flex items-center justify-between border-y border-white/20 py-4 gap-3">
          <span>{terms.fee[lang]}</span>
          <strong className="font-display text-3xl">0 €</strong>
        </div>
        <p className="text-forest-50">{terms.detail[lang]}</p>
        <button
          type="button"
          onClick={browse}
          className="mt-5 inline-flex items-center gap-2 rounded-xl px-5 py-3 font-semibold bg-white text-forest-800 hover:bg-forest-50"
        >
          {t('dash.browseRequests')}
          <ArrowRight size={18} />
        </button>
      </section>
      {terms.launch && (
        <section>
          <h2 className="font-semibold text-forest-900 mb-3">{packageHeading[lang]}</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {webPackages.map((item) => (
              <div key={item.count} className="card p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold text-forest-900">{packageCount(item.count)[lang]}</h3>
                  <span className="badge bg-sand-100 text-sand-800">{packageFree[lang]}</span>
                </div>
                <p className="mt-3 flex items-center gap-3">
                  <s className="text-lg text-forest-500 decoration-sand-600 decoration-2">
                    {packagePrice(item.price, lang)}
                  </s>
                  <strong className="font-display text-3xl text-forest-800">0 €</strong>
                </p>
                <p className="text-xs text-forest-600">{vatLabel(lang)}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-sm text-forest-600">{taxNote(lang)}</p>
        </section>
      )}
      <p className="text-sm text-forest-600">{terms.note[lang]}</p>
    </div>
  );
}
