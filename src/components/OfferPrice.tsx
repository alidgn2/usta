import { local, type Locale } from '@/help/topics';

// Final web prices in euros. Checkout must not add VAT again.
export const webPackages = [
  { count: 5, price: 8.99 },
  { count: 15, price: 23.99 },
  { count: 30, price: 42.99 },
] as const;

const label = local('PDV uključen', 'KDV dahil', 'VAT included', 'С НДС');
const note = local(
  'Cijene paketa uključuju PDV. Tokom promocije ponude su besplatne.',
  'Paket fiyatlarına KDV dahildir. Kampanya süresince teklif vermek ücretsizdir.',
  'Package prices include VAT. Offers are free during the promotion.',
  'НДС включён в стоимость пакетов. Во время акции отклики бесплатны.',
);

export function taxNote(lang: Locale) {
  return note[lang];
}
export function vatLabel(lang: Locale) {
  return label[lang];
}
