import { local } from './topics';

export const cases = {
  closed: local('Završeni prigovori','Sonuçlanan şikâyetler','Closed reports','Закрытые жалобы'),
  resolve: local('Označi kao riješeno','Çözüldü olarak işaretle','Mark resolved','Отметить решённой'),
  dismiss: local('Odbij','Reddet','Dismiss','Отклонить'),
  report: local('Prigovor','Şikâyet','Report','Жалоба'),
  action: local('Pošalji prigovor','Şikâyet gönder','Submit report','Отправить жалобу'),
  close: local('Zatvori','Kapat','Close','Закрыть'),
  hint: local('Opišite problem u 10–1500 znakova. Administrator vidi prijavu, ali nema pristup porukama.','Sorunu 10–1500 karakterle anlat. Yönetici şikâyeti görür, sohbeti okuyamaz.','Describe the issue in 10–1500 characters. The reviewer sees the report and cannot read your chat.','Опишите проблему в 10–1500 символах. Администратор видит жалобу без переписки.'),
  open: local('Čeka pregled','İncelemede','Under review','На рассмотрении'),
  resolved: local('Riješeno','Çözüldü','Resolved','Решено'),
  dismissed: local('Odbijeno','Reddedildi','Dismissed','Отклонено'),
  note: local('Odgovor podnosiocu','Şikâyeti gönderene yanıt','Reply to the reporter','Ответ заявителю'),
  fail: local('Provjerite vezu i pokušajte ponovo.','İşlem doğrulanamadı. Tekrar dene.','Could not confirm. Please retry.','Не удалось подтвердить. Повторите попытку.'),
  approve: local('Završi brisanje','Silmeyi tamamla','Complete deletion','Завершить удаление'),
  warning: local('Trajno izbrisati pristup, profil i datoteke? Istorija poslova i poruke ostaju pod zamjenskim imenom.','Giriş hesabı, profil ve dosyalar kalıcı olarak silinsin mi? İş geçmişi ve yazışmalar kimlik yerine kodla saklanır.','Permanently remove login, profile and files? Job history and messages remain under a placeholder.','Навсегда удалить учётную запись, профиль и файлы? История и сообщения сохранятся под псевдонимом.'),
  jobs: local('Prvo završite aktivne poslove.','Önce açık ilanlar ve devam eden işler sonuçlanmalı.','Active jobs or offers must close first.','Сначала завершите активные заказы.'),
  reports: local('Riješite otvorene prigovore.','Önce açık şikâyetleri sonuçlandırın.','Resolve open reports first.','Сначала обработайте открытые жалобы.'),
  finance: local('Provjerite uplate.','Ödeme kayıtları ayrı inceleme gerektiriyor.','Payments require a separate review.','Необходима проверка платежей.'),
  ownership: local('Provjerite vlasništvo datoteka.','Dosya sahipliği kontrol edilmeli.','Review file ownership.','Проверьте владельца файлов.'),
  processing: local('Odobreno. Brisanje je u toku.','Onaylandı. Silme işlemi sürüyor.','Approved. Deletion in progress.','Одобрено. Идёт удаление.'),
};

export type Report = { reason: string; status: 'open' | 'resolved' | 'dismissed'; resolution: string | null };
