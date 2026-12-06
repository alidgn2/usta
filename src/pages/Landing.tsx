import { ArrowRight, MapPin, Sparkles, CheckCircle2, Wallet, Search, Star, ShieldCheck, Users, Wrench, TrendingUp } from 'lucide-react';
import { useI18n } from '@/i18n/context';
import { useDataStore } from '@/data/dataStore';
import { CATEGORIES, CITIES } from '@/constants';
import { CategoryIcon } from '@/components/CategoryIcon';
import { Stars } from '@/components/Badges';
import { formatEur } from '@/lib/format';

interface LandingProps {
  navigate: (r: string) => void;
}

export function Landing({ navigate }: LandingProps) {
  const { t } = useI18n();
  const store = useDataStore();

  const activeRequests = store.requests.filter((r) => r.status === 'open').length;
  const providerCount = store.profiles.length;
  const avgRating = store.profiles.length
    ? (store.profiles.reduce((s, p) => s + p.rating, 0) / store.profiles.length).toFixed(1)
    : '0';

  return (
    <div className="animate-fade-in">
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-forest-50 via-white to-sand-50">
        <div className="absolute inset-0 opacity-[0.03]" style={{
          backgroundImage: 'radial-gradient(circle at 1px 1px, #163028 1px, transparent 0)',
          backgroundSize: '24px 24px',
        }} />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 pt-16 pb-20 sm:pt-24 sm:pb-28">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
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
              {/* Stats */}
              <div className="mt-10 grid grid-cols-3 gap-4 max-w-md">
                <Stat value={String(activeRequests)} label={t('landing.stats.requests')} />
                <Stat value={String(providerCount)} label={t('landing.stats.providers')} />
                <Stat value={`${avgRating}★`} label={t('landing.stats.satisfaction')} />
              </div>
            </div>

            {/* Hero visual card */}
            <div className="hidden lg:block animate-scale-in">
              <HeroCard />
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
              className="group card p-5 text-center hover:shadow-card-hover hover:border-forest-300 transition-all active:scale-[0.98]"
            >
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-forest-100 text-forest-700 group-hover:bg-forest-600 group-hover:text-white transition-colors">
                <CategoryIcon category={cat} className="size-6" />
              </span>
              <span className="block mt-3 text-sm font-semibold text-forest-800">{t(`cat.${cat}`)}</span>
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
              <FeatureDark icon={<Wallet size={20} />} title={t('landing.forProviders.f1')} desc={t('landing.forProviders.f1d')} />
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

      {/* Top providers preview */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 pb-16">
        <SectionHeader title={t('dash.providers')} subtitle={t('app.description')} />
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {store.profiles.slice(0, 4).map((p) => {
            const user = store.users.find((u) => u.id === p.userId);
            if (!user) return null;
            return (
              <div key={p.id} className="card p-5 hover:shadow-card-hover transition-shadow">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full text-white font-semibold" style={{ backgroundColor: user.avatarColor }}>
                    {user.name.split(' ').map((s) => s[0]).join('').slice(0, 2)}
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold text-forest-900 text-sm truncate">{p.businessName}</p>
                    <p className="text-xs text-forest-500 truncate">{t(`city.${user.city}`)}</p>
                  </div>
                </div>
                <div className="mt-3">
                  <Stars rating={p.rating} />
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {p.categories.slice(0, 2).map((c) => (
                    <span key={c} className="badge bg-forest-100 text-forest-700">{t(`cat.${c}`)}</span>
                  ))}
                </div>
              </div>
            );
          })}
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

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <p className="font-display text-2xl sm:text-3xl font-bold text-forest-800">{value}</p>
      <p className="text-xs text-forest-500 mt-0.5">{label}</p>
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

function HeroCard() {
  const { t } = useI18n();
  return (
    <div className="relative">
      <div className="card p-6 max-w-sm ml-auto shadow-card-hover">
        <div className="flex items-center justify-between mb-4">
          <span className="badge bg-forest-100 text-forest-700">{t('req.open')}</span>
          <span className="text-xs text-forest-400">{t('city.podgorica')}</span>
        </div>
        <h4 className="font-semibold text-forest-900">Popravka slavine u kuhinji</h4>
        <p className="text-sm text-forest-500 mt-1">Kuhinjska slavina curi ispod sudopera...</p>
        <div className="mt-4 flex items-center justify-between">
          <span className="text-sm font-medium text-forest-700">Budžet: {formatEur(50)}</span>
          <span className="badge bg-sand-100 text-sand-700">1 {t('req.offersCount')}</span>
        </div>
      </div>
      <div className="card p-4 max-w-xs absolute -bottom-6 -left-6 shadow-card-hover">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-forest-600 text-white">
            <Wrench size={18} />
          </span>
          <div>
            <p className="text-sm font-semibold text-forest-900">Elektro Servis Nikola</p>
            <Stars rating={4.9} size={12} />
          </div>
        </div>
      </div>
      <div className="card p-3 absolute -top-4 -right-2 shadow-card-hover flex items-center gap-2">
        <Users size={16} className="text-forest-600" />
        <span className="text-sm font-medium text-forest-800">+120 {t('landing.stats.providers')}</span>
      </div>
    </div>
  );
}
