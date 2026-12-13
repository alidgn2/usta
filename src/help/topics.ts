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
  status: local('Plaćanja preko platforme još nijesu aktivna.', 'Platform üzerinden ödeme henüz açık değil.', 'Platform payments are not enabled yet.', 'Оплата через платформу пока недоступна.'),
  draft: local('Nacrt za pregled · 13.12.2026. Podaci o pravnom licu i kontaktu su u pripremi. Tekst još nije konačan.',
    'İnceleme taslağı · 13.12.2026. İşletme ve iletişim bilgileri hazırlanıyor. Metin henüz kesinleşmedi.',
    'Draft for review · 13 Dec 2026. Operator and contact details are pending. This text is provisional.',
    'Проект для проверки · 13.12.2026. Сведения об операторе и контакты готовятся. Текст предварительный.'),
  print: local('Štampaj ili sačuvaj PDF', 'Yazdır veya PDF kaydet', 'Print or save PDF', 'Печать или PDF'),
};
export const groups = ['all', 'customer', 'provider', 'account'] as const;
export type Group = typeof groups[number];
