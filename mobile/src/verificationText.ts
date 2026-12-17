import { local } from '../../src/help/topics';

export const verificationText = {
  title: local('Stručna verifikacija', 'Mesleki doğrulama', 'Professional verification', 'Проверка квалификации'),
  choose: local('Izaberi datoteku', 'Dosya seç', 'Choose file', 'Выбрать файл'),
  photo: local('Galerija','Galeriden seç','Photo library','Из галереи'),
  remove: local('Ukloni','Kaldır','Remove','Убрать'),
  send: local('Pošalji na pregled', 'İncelemeye gönder', 'Submit for review', 'Отправить на проверку'),
  pending: local('Dokument je na pregledu.', 'Belgen incelemede.', 'Document under review.', 'Документ на проверке.'),
  verified: local('Stručnost potvrđena', 'Mesleki belgen onaylandı.', 'Qualification verified.', 'Квалификация подтверждена.'),
  rejected: local('Dokument nije prihvaćen. Pošaljite novi.', 'Belgen onaylanmadı. Yeni bir belge gönderebilirsin.', 'Document declined. Submit a new one.', 'Документ отклонён. Отправьте новый.'),
  missing: local('Prvo sačuvajte profesionalni profil.', 'Önce usta profilini düzenleyip kaydet.', 'Save your professional profile first.', 'Сначала сохраните профиль мастера.'),
  hint: local(
    'Pošaljite dokaz o stručnosti. Ne šaljite ličnu kartu ili pasoš. Pristup imate samo vi i ovlašćeni administrator.',
    'Mesleki yeterlilik belgeni yükle. Kimlik veya pasaport gönderme. Belgeyi sadece sen ve yetkili yönetici görebilir.',
    'Upload proof of your qualification. No ID cards or passports. Only you and an authorised administrator can view it.',
    'Загрузите подтверждение квалификации. Не отправляйте паспорт или удостоверение личности. Доступ есть только у вас и администратора.',
  ),
  invalid: local('Nevažeća ili prevelika datoteka.', 'Dosya biçimi veya boyutu uygun değil.', 'Invalid or oversized file.', 'Недопустимый формат или размер файла.'),
  failed: local('Provjerite vezu i pokušajte ponovo.', 'İşlem doğrulanamadı. Bağlantını kontrol edip tekrar dene.', 'Could not confirm. Check your connection and retry.', 'Не удалось подтвердить. Проверьте соединение и повторите.'),
};
