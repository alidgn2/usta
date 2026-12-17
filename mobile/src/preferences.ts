import { erasure } from '../../src/help/erasure';
import { local } from '../../src/help/topics';
export const preferences = {
  push: local('Obavještenja', 'Bildirimler', 'Notifications', 'Уведомления'),
  notes: local(
    'Poruke i ponude na ovom uređaju. Expo i Google ili Apple obrađuju oznaku uređaja. Tekst poruke i broj telefona se ne šalju.',
    'Bu cihazda mesaj ve teklif bildirimleri. Expo ve Google ya da Apple cihaz tanımlayıcısını işler. Mesaj metni ve telefon numarası gönderilmez.',
    'Messages and offers on this device. Expo and Google or Apple process a device identifier. No message text or phone number is sent.',
    'Сообщения и предложения на этом устройстве. Expo и Google или Apple обрабатывают идентификатор устройства. Текст сообщений и номер телефона не передаются.',
  ),
  setup: local(
    'Za obavještenja je potrebna posebna verzija aplikacije.',
    'Bildirimler için bağımsız uygulama kurulumu gerekiyor.',
    'Notifications need a standalone app build.',
    'Уведомления требуют отдельной сборки приложения.',
  ),
  denied: local(
    'Dozvolite obavještenja u podešavanjima telefona.',
    'Telefon ayarlarından bildirimlere izin verin.',
    'Allow notifications in your phone settings.',
    'Разрешите уведомления в настройках телефона.',
  ),
  settings: local('Otvori podešavanja', 'Ayarları aç', 'Open settings', 'Открыть настройки'),
  ...erasure,
};
