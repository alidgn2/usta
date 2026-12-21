import type { CategoryKey, CityKey } from '@/constants';
import type { Language } from '@/types';

export function formatDate(iso: string, lang: Language = 'cnr'): string {
  const d = new Date(iso);
  const locale = lang === 'cnr' ? 'cnr-ME' : lang;
  return d.toLocaleDateString(locale, {
    day: '2-digit', month: 'short', year: 'numeric',
    timeZone: /^\d{4}-\d{2}-\d{2}$/.test(iso) ? 'UTC' : undefined,
  });
}

export function formatTime(iso: string, lang: Language = 'cnr'): string {
  const d = new Date(iso);
  const locale = lang === 'cnr' ? 'cnr-ME' : lang;
  return d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
}

export function formatEur(amount: number): string {
  return `€${amount.toFixed(2).replace('.', ',')}`;
}

export function relativeTime(iso: string, lang: Language = 'cnr'): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(mins / 60);
  const days = Math.floor(hours / 24);
  const formatter = new Intl.RelativeTimeFormat(lang === 'cnr' ? 'sr-Latn-ME' : lang, { numeric: 'auto' });
  if (days > 0) return formatter.format(-days, 'day');
  if (hours > 0) return formatter.format(-hours, 'hour');
  if (mins > 0) return formatter.format(-mins, 'minute');
  return formatter.format(0, 'second');
}

export function catIconKey(cat: string): CategoryKey {
  return cat as CategoryKey;
}

export function cityKey(city: string): CityKey {
  return city as CityKey;
}

export function initials(name: string): string {
  return name
    .split(' ')
    .map((s) => s[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}
