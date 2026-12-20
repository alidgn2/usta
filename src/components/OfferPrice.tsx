import { local, packagePrice, type Locale } from '@/help/topics';

const label = local('Sa PDV-om u Crnoj Gori', 'Karadağ’da KDV dahil', 'Incl. VAT in Montenegro', 'С НДС в Черногории');
const disclaimer = local(
  'Procjena sa 21% PDV-a. Iznos zavisi od adrese za naplatu.',
  'Karadağ için %21 KDV dahil tahmini tutarlar. Kesin tutar fatura adresine göre değişebilir.',
  'Estimated totals include 21% VAT in Montenegro. Billing address may affect the final amount.',
  'Оценка включает НДС 21% в Черногории. Итог зависит от платёжного адреса.',
);

export function taxNote(lang: Locale) {
  return disclaimer[lang];
}
export function grossPrice(price: number, lang: Locale) {
  // Match the Montenegro checkout preview (750 cents + 157 cents).
  const cents = Math.round(price * 100);
  return packagePrice((cents + Math.floor(cents * 21 / 100)) / 100, lang);
}
export function vatLabel(lang: Locale) {
  return label[lang];
}
