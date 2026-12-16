export const local = (cnr: string, tr: string, en: string, ru: string) => ({ cnr, tr, en, ru });
export type Locale = keyof ReturnType<typeof local>;

export const titles = {
  help: local('Česta pitanja', 'Sıkça sorulan sorular', 'Frequently asked questions', 'Частые вопросы'),
  terms: local('Uslovi korišćenja', 'Kullanıcı sözleşmesi', 'User agreement', 'Пользовательское соглашение'),
  privacy: local('Privatnost i zaštita podataka', 'Gizlilik ve kişisel veriler', 'Privacy and personal data', 'Конфиденциальность и персональные данные'),
  communication: local('Pozivi i poruke', 'Telefon ve mesajlaşma', 'Calls and messaging', 'Звонки и переписка'),
  security: local('Politika informacione bezbjednosti', 'Bilgi güvenliği politikası', 'Information security policy', 'Политика информационной безопасности'),
  contact: local('Kontakt i prigovori', 'İletişim ve şikâyetler', 'Contact and complaints', 'Контакты и жалобы'),
};
export type Topic = keyof typeof titles;
export const topics = Object.keys(titles) as Topic[];
export const isTopic = (value: string): value is Topic => topics.some(topic => topic === value);
export const ui = {
  center: local('Centar za pomoć', 'Yardım merkezi', 'Help centre', 'Центр помощи'),
  search: local('Pretražite pitanja i odgovore', 'Soru ve yanıtlarda ara', 'Search questions and answers', 'Поиск по вопросам и ответам'),
  none: local('Nema rezultata. Pokušajte drugu riječ.', 'Sonuç bulunamadı. Başka bir kelime deneyin.', 'No results. Try another word.', 'Нет результатов. Попробуйте другое слово.'),
  clear: local('Obriši pretragu', 'Aramayı temizle', 'Clear search', 'Очистить поиск'),
  all: local('Sve', 'Tümü', 'All', 'Все'),
  customer: local('Za korisnike', 'Müşteri', 'Customers', 'Заказчикам'),
  provider: local('Za majstore', 'Usta', 'Professionals', 'Мастерам'),
  account: local('Nalog i privatnost', 'Hesap ve gizlilik', 'Account and privacy', 'Аккаунт и данные'),

  draft: local('Nacrt za pregled · 13.12.2026. Podaci o pravnom licu i kontaktu su u pripremi. Tekst još nije konačan.',
    'İnceleme taslağı · 13.12.2026. İşletme ve iletişim bilgileri hazırlanıyor. Metin henüz kesinleşmedi.',
    'Draft for review · 13 Dec 2026. Operator and contact details are pending. This text is provisional.',
    'Проект для проверки · 13.12.2026. Сведения об операторе и контакты готовятся. Текст предварительный.'),
  print: local('Štampaj ili sačuvaj PDF', 'Yazdır veya PDF kaydet', 'Print or save PDF', 'Печать или PDF'),
};
export const groups = ['all', 'customer', 'provider', 'account'] as const;
export type Group = typeof groups[number];

// Launch immediately on 17 December in Istanbul. Include all of 16 January in Montenegro.
export const launchStart = Date.parse('2026-12-17T00:00:00+03:00');
export const launchEnd = Date.parse('2027-01-17T00:00:00+01:00');
export function offerTerms(now = Date.now()) {
  const launch = now >= launchStart && now < launchEnd;
  const title = launch
    ? local('Mjesec dana besplatnih ponuda', '1 ay ücretsiz teklif', 'One month of free offers', 'Месяц бесплатных откликов')
    : local('Besplatne ponude', 'Ücretsiz teklif', 'Free offers', 'Бесплатные отклики');
  const period = launch
    ? local('17. decembar 2026. – 16. januar 2027.', '17 Aralık 2026 – 16 Ocak 2027', '17 Dec 2026 – 16 Jan 2027', '17 декабря 2026 – 16 января 2027')
    : local('Po ponudi', 'Teklif başına', 'Per offer', 'За отклик');
  const detail = launch
    ? local('Šaljite ponude besplatno zaključno sa 16. januarom 2027. Nema automatske naplate.', '16 Ocak 2027 sonuna kadar ücretsiz teklif gönder. Otomatik ücret alınmaz.', 'Send offers for free through 16 January 2027. No automatic charges.', 'Отправляйте отклики бесплатно до 16 января 2027 года включительно. Автоматических списаний нет.')
    : local('Slanje ponuda je besplatno. Nema automatske naplate.', 'Teklif göndermek ücretsiz. Otomatik ücret alınmaz.', 'Sending offers is free. No automatic charges.', 'Отклики бесплатны. Автоматических списаний нет.');
  const fee = local('Naknada po ponudi', 'Teklif başına ücret', 'Fee per offer', 'Плата за отклик');
  const note = local('Cijenu rada i način plaćanja dogovorite direktno sa korisnikom.', 'İşin fiyatını ve ödeme şeklini doğrudan müşteriyle kararlaştır.', 'Agree on the service price and payment method directly with the customer.', 'Стоимость работы и способ оплаты согласуйте с заказчиком напрямую.');
  return { launch, title, period, detail, fee, note };
}

export const offerPackages = [
  { count: 5, price: 7.5 },
  { count: 15, price: 20 },
  { count: 30, price: 36 },
] as const;
export const packageHeading = local('Planirane cijene paketa', 'Planlanan paket fiyatları', 'Planned package prices', 'Планируемые цены пакетов');
export const packageFree = local('Mjesec dana besplatno', '1 ay ücretsiz', 'One month free', 'Месяц бесплатно');
export const packageCount = (n: number) => local(n+' ponuda', n+' teklif', n+' offers', n+' откликов');
export function packagePrice(price: number, lang: Locale) {
  const value = String(price);
  const formatted = Number.isInteger(price) ? value : price.toFixed(2);
  return lang === 'en' ? '€'+formatted : formatted.replace('.', ',')+' €';
}
