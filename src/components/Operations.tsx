import { useEffect, useState } from 'react';
import { AlertCircle, ShieldCheck } from 'lucide-react';
import { useI18n } from '@/i18n/context';
import { local } from '@/help/topics';
import { supabase } from '@/lib/supabase';

type Health = {
  check: { checked_at: string; restored_at: string | null; backup_ok: boolean; server_errors: number | null } | null;
  errors: { platform: string; code: string; hits: number; latest: string }[];
};

export function Operations({ updated }: { updated?: Date }) {
  const { lang, t } = useI18n();
  const [health, setHealth] = useState<Health | null>();
  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const { data, error } = await supabase.rpc('priskoci_health');
        if (active) setHealth(error || !Array.isArray(data?.errors) ? null : data);
      } catch { if (active) setHealth(null); }
    };
    void refresh();
    const timer = window.setInterval(() => { if (!document.hidden) void refresh(); }, 60000);
    return () => { active = false; clearInterval(timer); };
  }, [updated]);
  if (health === undefined) return <p role="status">{t('common.loading')}</p>;
  const check = health?.check;
  const recent = (v: string | null | undefined, hours: number) =>
    !!v && Date.parse(v) >= Date.now() - hours * 3600000;
  const format = (s?: string | null) => s ? new Date(s).toLocaleString(lang === 'cnr' ? 'sr-ME' : lang,
    { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';
  const stale = !recent(check?.checked_at, 2) || check?.server_errors == null;
  const backup = check?.backup_ok && recent(check.restored_at, 36);
  const warning = stale || !backup || health?.errors.length || check?.server_errors;
  const codes: Record<string, string> = {
    startup: local('Pokretanje','Açılış','Startup','Запуск')[lang],
    render: local('Prikaz','Ekran','Display','Экран')[lang],
    adminRead: local('Čitanje','Panel okuma','Admin read','Чтение')[lang],
    adminWrite: local('Upis','Panel kayıt','Admin write','Запись')[lang],
    runtime: local('Izvršavanje','Çalışma zamanı','Runtime','Выполнение')[lang],
    promise: local('Zahtjev','Asenkron işlem','Async task','Асинхронная операция')[lang],
  };
  return <section className="card p-5 space-y-3 text-sm" aria-live="polite">
    <h2 className="font-semibold text-lg flex items-center gap-2">
      {warning ? <AlertCircle className="text-amber-700" /> : <ShieldCheck className="text-forest-700" />}
      {local('Stanje sistema','Sistem durumu','System health','Состояние системы')[lang]}
    </h2>
    {stale && <p className="font-medium text-amber-800">
      {local('Provjera nije ažurna','Güncel kontrol verisi yok','Check unavailable or overdue','Нет свежей проверки')[lang]}</p>}
    <p className={backup ? 'text-forest-700' : 'text-red-700 font-medium'}>
      {backup ? local('Lokalna kopija provjerena','Yerel yedek doğrulandı','Local backup verified','Локальная копия проверена')[lang]
        : local('Provjerite kopiju','Yedeği kontrol edin','Check backup','Проверьте копию')[lang]} · {format(check?.restored_at)}
    </p>
    <p>{local('Greške servera (24 h)','Sunucu hataları (24 sa.)','Server errors (24h)','Ошибки сервера (24 ч)')[lang]} · {check?.server_errors ?? '—'}{check?.server_errors === 1000 ? '+' : ''} · {format(check?.checked_at)}</p>
    {health && <div className="border-t pt-3">
      <p className="font-medium">{local('Prijave aplikacije (24 h)','Uygulama hata bildirimleri (24 sa.)','App error reports (24h)','Ошибки приложения (24 ч)')[lang]} · {health.errors.reduce((n, e) => n + e.hits, 0)}</p>
      {health.errors.map(e => <div key={e.platform + e.code} className="flex flex-wrap justify-between gap-2 mt-2">
        <span>{e.platform} · {codes[e.code]} × {e.hits}</span><span>{format(e.latest)}</span>
      </div>)}
    </div>}
  </section>;
}
