import { local } from './topics';
export const erasure = {
  erase: local('Izbriši nalog', 'Hesabımı sil', 'Delete account', 'Удалить аккаунт'),
  impact: local(
    'Brisanje se odnosi na oba profila. Nalog bez poslova, aktivnosti ili datoteka briše se trajno. Ako postoje poslovni zapisi, prigovori ili datoteke, šaljemo zahtjev na pregled radi zaštite drugih korisnika. Nalog ostaje aktivan do odobrenja. Nakon odobrenja, istorija poslova i poruke ostaju pod zamjenskim imenom.',
    'Silme iki paneli de kapsar. İşlem geçmişi ve dosyası olmayan hesap kalıcı olarak silinir. İlan, teklif, mesaj, şikâyet veya dosya varsa diğer kullanıcıların kayıtlarını korumak için silme talebi incelemeye alınır. Onaya kadar hesabın açık kalır. Onaydan sonra iş geçmişi ve yazışmalar profil bilgilerin kaldırılarak saklanır.',
    'Deletion covers both roles. Accounts without activity or files are permanently deleted. Requests, offers, messages, disputes or files require review to protect other users’ records. Your account stays open until approval. Job history and messages remain under a placeholder afterwards.',
    'Удаление касается обоих профилей. Аккаунт без операций и файлов удаляется навсегда. При наличии заявок, предложений, сообщений, жалоб или файлов запрос направляется на проверку для защиты данных других пользователей. До одобрения аккаунт активен. История и переписка сохраняются под псевдонимом.',
  ),
  password: local(
    'Unesite lozinku da potvrdite',
    'Doğrulamak için şifrenizi girin',
    'Enter your password to confirm',
    'Подтвердите пароль',
  ),
  confirm: local('Potvrdi brisanje', 'Silmeyi onayla', 'Confirm deletion', 'Подтвердить удаление'),
  cancel: local('Odustani', 'Vazgeç', 'Cancel', 'Отмена'),
  pending: local(
    'Zahtjev je na pregledu. Nalog još nije izbrisan.',
    'Silme talebiniz incelemede. Hesabınız henüz silinmedi.',
    'Your deletion request is under review. Your account has not been deleted.',
    'Запрос на рассмотрении. Аккаунт ещё не удалён.',
  ),
  withdraw: local('Povuci zahtjev', 'Talebi geri çek', 'Withdraw request', 'Отозвать запрос'),
  deleted: local('Nalog je izbrisan.', 'Hesabınız silindi.', 'Your account was deleted.', 'Аккаунт удалён.'),
  invalid: local(
    'Provjera lozinke nije uspjela.',
    'Şifreniz doğrulanamadı.',
    'Could not verify your password.',
    'Не удалось подтвердить пароль.',
  ),
  problem: local(
    'Nije moguće potvrditi rezultat. Provjerite vezu i pokušajte ponovo.',
    'İşlem sonucu doğrulanamadı. Bağlantınızı kontrol edip tekrar deneyin.',
    'Could not confirm the result. Check your connection and try again.',
    'Не удалось подтвердить результат. Проверьте соединение и повторите попытку.',
  ),
  admin: local(
    'Prvo prenesite administratorska prava.',
    'Önce yönetici yetkisini devredin.',
    'Transfer administrator access first.',
    'Сначала передайте права администратора.',
  ),
};
