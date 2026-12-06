import type { CategoryKey, CityKey } from '@/constants';
import type { Language } from '@/types';

export function formatDate(iso: string, lang: Language = 'cnr'): string {
  const d = new Date(iso);
  const locale = lang === 'cnr' ? 'cnr-ME' : lang;
  return d.toLocaleDateString(locale, { day: '2-digit', month: 'short', year: 'numeric' });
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
  if (lang === 'cnr') {
    if (days > 0) return `prije ${days} d`;
    if (hours > 0) return `prije ${hours} h`;
    if (mins > 0) return `prije ${mins} min`;
    return 'sada';
  }
  if (days > 0) return `${days}d ago`;
  if (hours > 0) return `${hours}h ago`;
  if (mins > 0) return `${mins}m ago`;
  return 'now';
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
