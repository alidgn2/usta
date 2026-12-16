import { useOfferTerms } from '@/help/useOfferTerms';
import { ArrowRight, MapPin, Sparkles, CheckCircle2, Wallet, Search, Star, ShieldCheck, Wrench, TrendingUp } from 'lucide-react';
import { useI18n } from '@/i18n/context';
import { CATEGORIES, CITIES } from '@/constants';
import { CategoryIcon } from '@/components/CategoryIcon';
import { BrandMark } from '@/components/Brand';

interface LandingProps {
  navigate: (r: string) => void;
}

export function Landing({ navigate }: LandingProps) {
  const { t, lang } = useI18n();
  const terms = useOfferTerms();

  return (
    <div className="animate-fade-in">
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-forest-50 via-white to-sand-50">
        <div className="absolute inset-0 opacity-[0.03]" style={{
          backgroundImage: 'radial-gradient(circle at 1px 1px, #163028 1px, transparent 0)',
          backgroundSize: '24px 24px',
        }} />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 pt-14 pb-16 sm:pt-24 sm:pb-24 grid lg:grid-cols-[1.05fr_.8fr] gap-12 lg:gap-20 items-center">
          <div className="max-w-3xl">
            <div className="animate-slide-up">
              <span className="inline-flex items-center gap-2 rounded-full bg-forest-100 px-3 py-1.5 text-sm font-medium text-forest-700 mb-5">
                <MapPin size={14} />
                {t('landing.hero.badge')}
              </span>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold text-forest-950 leading-[1.1]">
                {t('landing.hero.title')}
              </h1>
              <p className="mt-5 text-lg text-forest-600 max-w-xl leading-relaxed">
                {t('landing.hero.subtitle')}
              </p>
              <div className="mt-8 flex flex-col sm:flex-row gap-3">
                <button onClick={() => navigate('auth')} className="btn-primary text-base px-6 py-3.5">
                  {t('landing.hero.cta')}
                  <ArrowRight size={20} />
                </button>
                <button onClick={() => navigate('auth')} className="btn-secondary text-base px-6 py-3.5">
                  <Wrench size={20} />
                  {t('landing.hero.cta2')}
                </button>
              </div>
            </div>

          </div>
          <div className="relative max-w-lg w-full mx-auto lg:ml-auto">
            <div className="absolute -inset-4 rounded-[2rem] bg-forest-100/60 rotate-2" aria-hidden="true" />
            <div className="relative rounded-3xl bg-white border border-forest-100 p-6 sm:p-8 shadow-card-hover">
              <div className="flex items-center justify-between gap-3 border-b border-forest-100 pb-5">
                <div><p className="text-xs font-bold uppercase tracking-[.16em] text-forest-500">PRISKOČI</p><h2 className="mt-2 text-xl font-bold text-forest-900">{t('landing.how.title')}</h2></div>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-forest-700 text-white"><BrandMark className="h-8 w-8" /></span>
              </div>
              <div className="mt-2 divide-y divide-forest-50">
                {[{ title: t('landing.how.step1.title'), desc: t('landing.how.step1.desc') }, { title: t('landing.how.step2.title'), desc: t('landing.how.step2.desc') }, { title: t('landing.how.step3.title'), desc: t('landing.how.step3.desc') }].map((step, index) => <div key={step.title} className="flex gap-4 py-4"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-forest-50 text-sm font-bold text-forest-700">0{index + 1}</span><div><p className="font-semibold text-forest-900">{step.title}</p><p className="mt-1 text-sm leading-relaxed text-forest-500">{step.desc}</p></div></div>)}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-16">
        <SectionHeader title={t('landing.categories.title')} subtitle={t('landing.categories.subtitle')} />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => navigate('auth')}
              className="group card overflow-hidden text-left hover:shadow-card-hover hover:border-forest-300 transition-all active:scale-[0.98]"
            >
              <span className="block overflow-hidden bg-forest-50"><img src={`/services/${cat}.webp`} alt="" loading="lazy" decoding="async" className="h-28 sm:h-32 w-full object-cover transition-transform duration-300 group-hover:scale-105" /></span>
              <span className="flex items-center gap-2 px-3 py-3.5 text-sm font-semibold text-forest-800"><CategoryIcon category={cat} className="size-4 shrink-0 text-forest-500" />{t(`cat.${cat}`)}</span>
            </button>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="bg-forest-50/50 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeader title={t('landing.how.title')} subtitle={t('landing.how.subtitle')} />
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { n: '1', icon: Search, title: t('landing.how.step1.title'), desc: t('landing.how.step1.desc') },
              { n: '2', icon: Sparkles, title: t('landing.how.step2.title'), desc: t('landing.how.step2.desc') },
              { n: '3', icon: Star, title: t('landing.how.step3.title'), desc: t('landing.how.step3.desc') },
            ].map((s) => (
              <div key={s.n} className="card p-6 relative">
                <span className="absolute -top-3 -left-3 flex h-8 w-8 items-center justify-center rounded-full bg-forest-600 text-white text-sm font-bold shadow-md">
                  {s.n}
                </span>
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-forest-100 text-forest-700 mb-4">
                  <s.icon size={22} />
                </span>
                <h3 className="font-semibold text-lg text-forest-900">{s.title}</h3>
                <p className="mt-2 text-sm text-forest-600 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* For customers & providers */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-16">
        <div className="grid lg:grid-cols-2 gap-8">
          {/* Customers */}
          <div className="card p-6 sm:p-8 bg-gradient-to-br from-white to-forest-50/50">
            <h3 className="font-display text-2xl font-bold text-forest-900 mb-1">{t('landing.forCustomers.title')}</h3>
            <div className="space-y-5 mt-6">
              <Feature icon={<CheckCircle2 size={20} />} title={t('landing.forCustomers.f1')} desc={t('landing.forCustomers.f1d')} />
              <Feature icon={<ShieldCheck size={20} />} title={t('landing.forCustomers.f2')} desc={t('landing.forCustomers.f2d')} />
              <Feature icon={<Star size={20} />} title={t('landing.forCustomers.f3')} desc={t('landing.forCustomers.f3d')} />
            </div>
            <button onClick={() => navigate('auth')} className="btn-primary mt-7 w-full">
              {t('landing.cta.customer')}
              <ArrowRight size={18} />
            </button>
          </div>

          {/* Providers */}
          <div className="card p-6 sm:p-8 bg-gradient-to-br from-forest-900 to-forest-700 text-white">
            <h3 className="font-display text-2xl font-bold mb-1">{t('landing.forProviders.title')}</h3>
            <div className="space-y-5 mt-6">
              <FeatureDark icon={<Wallet size={20} />} title={terms.title[lang]} desc={terms.detail[lang]} />
              <FeatureDark icon={<MapPin size={20} />} title={t('landing.forProviders.f2')} desc={t('landing.forProviders.f2d')} />
              <FeatureDark icon={<TrendingUp size={20} />} title={t('landing.forProviders.f3')} desc={t('landing.forProviders.f3d')} />
            </div>
            <button onClick={() => navigate('auth')} className="btn bg-white text-forest-700 hover:bg-sand-50 mt-7 w-full">
              {t('landing.cta.provider')}
              <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 pb-20">
        <div className="rounded-2xl bg-gradient-to-r from-forest-700 to-forest-900 px-6 py-12 sm:px-12 sm:py-16 text-center text-white relative overflow-hidden">
          <div className="absolute inset-0 opacity-10" style={{
            backgroundImage: 'radial-gradient(circle at 30% 50%, white 1px, transparent 0)',
            backgroundSize: '32px 32px',
          }} />
          <div className="relative">
            <h2 className="font-display text-3xl sm:text-4xl font-bold">{t('landing.cta.title')}</h2>
            <p className="mt-3 text-forest-100 max-w-xl mx-auto">{t('landing.cta.subtitle')}</p>
            <div className="mt-7 flex flex-col sm:flex-row gap-3 justify-center">
              <button onClick={() => navigate('auth')} className="btn bg-white text-forest-700 hover:bg-sand-50 px-6 py-3.5 text-base">
                {t('landing.cta.customer')}
              </button>
              <button onClick={() => navigate('auth')} className="btn border border-white/30 text-white hover:bg-white/10 px-6 py-3.5 text-base">
                {t('landing.cta.provider')}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Cities */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 pb-16">
        <p className="text-center text-sm text-forest-500 mb-4">{t('landing.stats.cities')}</p>
        <div className="flex flex-wrap justify-center gap-2">
          {CITIES.map((c) => (
            <span key={c} className="badge bg-forest-50 text-forest-600 border border-forest-100">
              <MapPin size={12} />
              {t(`city.${c}`)}
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}

function SectionHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="text-center mb-10">
      <h2 className="font-display text-3xl sm:text-4xl font-bold text-forest-950">{title}</h2>
      <p className="mt-2 text-forest-500 max-w-2xl mx-auto">{subtitle}</p>
    </div>
  );
}

function Feature({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div className="flex gap-4">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-forest-100 text-forest-700">{icon}</span>
      <div>
        <p className="font-semibold text-forest-900">{title}</p>
        <p className="text-sm text-forest-500 mt-0.5">{desc}</p>
      </div>
    </div>
  );
}

function FeatureDark({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div className="flex gap-4">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white">{icon}</span>
      <div>
        <p className="font-semibold text-white">{title}</p>
        <p className="text-sm text-forest-100/80 mt-0.5">{desc}</p>
      </div>
    </div>
  );
}
