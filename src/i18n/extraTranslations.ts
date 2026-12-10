// Turkish and Russian translations shared by every screen.
const rows = `
review.loadError|Değerlendirmeler yüklenemedi.|Не удалось загрузить отзывы.
review.saveError|Kaydedilemedi. Tekrar deneyin.|Не удалось сохранить. Попробуйте ещё раз.
req.markCompleted|İşi tamamlandı olarak işaretle|Отметить работу завершённой
app.name|PRISKOČI|PRISKOČI
app.tagline|Hizmetler parmaklarınızın ucunda|Услуги под рукой
app.description|Karadağ'da güvenilir ustaları bulun.|Найдите проверенных мастеров в Черногории.
nav.home|Ana sayfa|Главная
nav.menu|Menü|Меню
nav.howItWorks|Nasıl çalışır|Как это работает
nav.forCustomers|Müşteriler için|Для клиентов
nav.forProviders|Ustalar için|Для мастеров
nav.signIn|Giriş yap|Войти
nav.getStarted|Başla|Начать
role.customer|Müşteri|Клиент
role.provider|Usta|Мастер
role.admin|Yönetici|Администратор
common.back|Geri|Назад
common.save|Kaydet|Сохранить
common.cancel|İptal|Отмена
common.send|Gönder|Отправить
common.close|Kapat|Закрыть
common.confirm|Onayla|Подтвердить
common.delete|Sil|Удалить
common.search|Ara|Поиск
common.loading|Yükleniyor...|Загрузка...
common.all|Tümü|Все
common.none|Yok|Нет
common.yes|Evet|Да
common.no|Hayır|Нет
common.viewAll|Tümünü gör|Посмотреть все
common.viewDetails|Detayları gör|Подробнее
common.demo|DEMO|ДЕМО
landing.hero.title|Eviniz için doğru ustayı bulun|Найдите подходящего мастера для дома
landing.hero.subtitle|İlan oluşturun, ustalardan teklif alın, karşılaştırın ve seçin. Hızlı, kolay ve güvenli.|Создайте заявку, получите предложения мастеров, сравните и выберите. Быстро, просто и безопасно.
landing.hero.cta|İlan oluştur|Создать заявку
landing.hero.cta2|Usta olarak katıl|Стать мастером
landing.hero.badge|Podgorica'da hizmete başlıyoruz|Начинаем работу в Подгорице
landing.stats.requests|Aktif ilan|Активных заявок
landing.stats.providers|Usta|Мастеров
landing.stats.cities|Şehir|Городов
landing.stats.satisfaction|Memnuniyet|Удовлетворённость
landing.how.title|PRISKOČI nasıl çalışır?|Как работает PRISKOČI
landing.how.subtitle|Çözüme ulaşmak için üç kolay adım.|Три простых шага к решению.
landing.how.step1.title|İlan oluşturun|Создайте заявку
landing.how.step1.desc|İhtiyacınızı açıklayın, fotoğraf ekleyin ve tarih seçin.|Опишите задачу, добавьте фотографии и выберите дату.
landing.how.step2.title|Teklif alın|Получите предложения
landing.how.step2.desc|Ustaların fiyat ve süre tekliflerini tek yerden karşılaştırın.|Сравните цены и сроки, предложенные мастерами.
landing.how.step3.title|Seçin ve değerlendirin|Выберите и оцените
landing.how.step3.desc|Ustayla iletişime geçin, işi tamamlayın ve değerlendirin.|Свяжитесь с мастером, выполните работу и оставьте отзыв.
landing.categories.title|Popüler kategoriler|Популярные категории
landing.categories.subtitle|Eviniz ve iş yeriniz için tüm hizmetler bir arada.|Все услуги для дома и бизнеса в одном месте.
landing.forCustomers.title|Müşteriler için|Для клиентов
landing.forCustomers.f1|Ücretsiz ilan oluşturma|Бесплатное размещение заявок
landing.forCustomers.f1d|Yalnızca usta seçtiğinizde ödeme yapın; gizli ücret yok.|Платите только при выборе мастера, без скрытых расходов.
landing.forCustomers.f2|Doğrulanmış ustalardan teklifler|Предложения проверенных мастеров
landing.forCustomers.f2d|Ustalar doğrulama sürecinden geçer.|Мастера проходят проверку.
landing.forCustomers.f3|Puanlar ve deneyimler|Оценки и отзывы
landing.forCustomers.f3d|Karar vermeden önce diğer kullanıcıların yorumlarını görün.|Перед выбором ознакомьтесь с отзывами других пользователей.
landing.forProviders.title|Ustalar için|Для мастеров
landing.forProviders.f1|Yalnızca gönderdiğiniz teklifler için ödeme|Платите только за отправленные предложения
landing.forProviders.f1d|Teklif başına düşük ücret: 1,50 €. Abonelik yok.|Небольшая плата за предложение: 1,50 €. Без подписки.
landing.forProviders.f2|Yakınınızdaki ilanlara ulaşın|Находите заявки рядом
landing.forProviders.f2d|Kategori ve hizmet bölgesine göre filtreleyin.|Фильтруйте по категории и району работы.
landing.forProviders.f3|İtibarınızı oluşturun|Создавайте репутацию
landing.forProviders.f3d|Değerlendirmeler daha fazla iş getirir.|Отзывы помогут получать больше заказов.
landing.cta.title|Başlamaya hazır mısınız?|Готовы начать?
landing.cta.subtitle|Müşteri veya usta olarak bugün PRISKOČI'ye katılın.|Присоединяйтесь к PRISKOČI как клиент или мастер.
landing.cta.customer|İlan oluştur|Создать заявку
landing.cta.provider|Usta olarak kaydol|Зарегистрироваться как мастер
auth.createAccount|Hesap oluştur|Создать аккаунт
auth.signIn|Giriş yap|Войти
auth.haveAccount|Zaten hesabınız var mı?|Уже есть аккаунт?
auth.noAccount|Hesabınız yok mu?|Нет аккаунта?
auth.role|Hesap türü|Тип аккаунта
auth.email|E-posta adresi|Электронная почта
auth.password|Şifre|Пароль
auth.phoneOptional|Telefon numarası (isteğe bağlı)|Номер телефона (необязательно)
auth.confirmEmail|Giriş yapmadan önce e-postanızı kontrol edip adresinizi doğrulayın.|Перед входом проверьте почту и подтвердите адрес.
auth.profileMissing|Hesabınız oluşturuldu ancak profil bulunamadı. Destekle iletişime geçin.|Аккаунт создан, но профиль не найден. Обратитесь в поддержку.
auth.signInFailed|Giriş başarısız.|Не удалось войти.
auth.genericError|Bir hata oluştu. Tekrar deneyin.|Произошла ошибка. Попробуйте ещё раз.
auth.title|Giriş yap|Вход
auth.signInSubtitle|Hesabınıza giriş yapın.|Войдите в свой аккаунт.
auth.subtitle|Sizi hemen aramıza alalım.|Давайте начнём.
auth.phone|Telefon numarası|Номер телефона
auth.phonePlaceholder|+382 6X XXX XXX|+382 6X XXX XXX
auth.name|Ad soyad|Имя и фамилия
auth.namePlaceholder|Adınız Soyadınız|Имя Фамилия
auth.city|Şehir|Город
auth.continue|Devam|Продолжить
auth.selectRole|Hesap türünü seçin|Выберите тип аккаунта
auth.selectRoleDesc|PRISKOČI'yi nasıl kullanmak istiyorsunuz?|Как вы хотите пользоваться PRISKOČI?
auth.asCustomer|Müşteri olarak|Как клиент
auth.asCustomerDesc|Evim veya iş yerim için hizmet arıyorum.|Ищу услуги для дома или бизнеса.
auth.asProvider|Usta olarak|Как мастер
auth.asProviderDesc|Hizmet sunuyor ve yeni müşteriler arıyorum.|Предлагаю услуги и ищу клиентов.
auth.asAdmin|Yönetici|Администратор
auth.asAdminDesc|Platformu yönetiyorum.|Управляю платформой.
auth.otp|Doğrulama kodu|Код подтверждения
auth.otpPlaceholder|6 haneli kod|6-значный код
auth.otpSent|Demo: kod 000000. SMS entegrasyonu daha sonra eklenecek.|Демо: код 000000. SMS будет подключено позже.
auth.verify|Doğrula|Подтвердить
auth.logout|Çıkış yap|Выйти
auth.welcome|Hoş geldin|Добро пожаловать
dash.createRequest|Yeni ilan|Новая заявка
dash.myRequests|İlanlarım|Мои заявки
dash.offers|Teklifler|Предложения
dash.messages|Mesajlar|Сообщения
dash.reviews|Değerlendirmeler|Отзывы
dash.profile|Profil|Профиль
dash.browseRequests|İlanları incele|Просмотр заявок
dash.sentOffers|Gönderilen teklifler|Отправленные предложения
dash.payments|Ödemeler|Платежи
dash.overview|Genel bakış|Обзор
dash.customers|Müşteriler|Клиенты
dash.providers|Ustalar|Мастера
dash.allRequests|Tüm ilanlar|Все заявки
dash.allOffers|Tüm teklifler|Все предложения
dash.complaints|Şikayetler|Жалобы
dash.statistics|İstatistikler|Статистика
dash.revenue|Gelir|Доход
req.title|Başlık|Заголовок
req.titlePlaceholder|Örn. Mutfak musluğu tamiri|Например, ремонт кухонного крана
req.category|Kategori|Категория
req.city|Şehir|Город
req.description|İşin açıklaması|Описание задачи
req.descriptionPlaceholder|İhtiyacınızı ayrıntılı olarak açıklayın...|Подробно опишите, что вам нужно...
req.photos|Fotoğraflar|Фотографии
req.photosHint|En fazla 3 fotoğraf ekleyin (demo).|Добавьте до 3 фотографий (демо).
req.preferredDate|Tercih edilen tarih|Желаемая дата
req.budget|Bütçe (isteğe bağlı)|Бюджет (необязательно)
req.submit|İlanı gönder|Отправить заявку
req.created|İlan başarıyla oluşturuldu!|Заявка успешно создана!
req.empty|Henüz ilan yok.|Пока нет заявок.
req.emptyCta|İlk ilanınızı oluşturun|Создайте первую заявку
req.open|Açık|Открыта
req.in_progress|Devam ediyor|В работе
req.completed|Tamamlandı|Завершена
req.cancelled|İptal edildi|Отменена
req.offersCount|teklif|предложений
offer.price|Fiyat|Цена
offer.estimatedDays|Tamamlanma süresi (gün)|Срок выполнения (дни)
offer.message|Ustanın mesajı|Сообщение мастера
offer.accept|Kabul et|Принять
offer.decline|Reddet|Отклонить
offer.contact|İletişim|Контакт
offer.accepted|Teklif kabul edildi!|Предложение принято!
offer.declined|Teklif reddedildi.|Предложение отклонено.
offer.send|Teklif gönder|Отправить предложение
offer.fee|Teklif ücreti|Плата за предложение
offer.feeNote|Teklif göndermek 1,50 € tutarındadır (demo; gerçek ödeme alınmaz).|Стоимость предложения — 1,50 € (демо, реальные платежи отключены).
offer.alreadySent|Bu ilana zaten teklif gönderdiniz.|Вы уже отправили предложение на эту заявку.
offer.yourPrice|Teklif fiyatınız|Ваша цена
offer.yourMessage|Müşteriye mesajınız|Ваше сообщение клиенту
offer.sent|Teklif gönderildi!|Предложение отправлено!
offer.empty|Henüz teklif yok.|Пока нет предложений.
msg.placeholder|Mesaj yazın...|Напишите сообщение...
msg.loadError|Mesajlar yüklenemedi. Tekrar deneyin.|Не удалось загрузить сообщения. Попробуйте ещё раз.
msg.sendError|Mesaj gönderilemedi. Tekrar deneyin.|Не удалось отправить сообщение. Попробуйте ещё раз.
msg.empty|Henüz mesaj yok.|Пока нет сообщений.
msg.consent|Teklifi kabul ettikten sonra iletişim bilgileri açılır.|Контактные данные станут доступны после принятия предложения.
review.rating|Puan|Оценка
review.comment|Yorum|Комментарий
review.submit|Değerlendirme yap|Оставить отзыв
review.submitted|Değerlendirmeniz için teşekkürler!|Спасибо за отзыв!
review.alreadyLeft|Bu işi zaten değerlendirdiniz.|Вы уже оценили эту работу.
prov.businessName|İşletme adı|Название компании
prov.bio|Hakkınızda|О вас
prov.categories|Hizmet kategorileri|Категории услуг
prov.coverage|Hizmet bölgeleri|Города работы
prov.completeProfileTitle|İlanları görmek için profilini tamamla|Заполните профиль, чтобы видеть заявки
prov.completeProfileDescription|Sana uygun ilanları görmek için profilinden mesleğini ve hizmet verdiğin şehirleri seç.|Выберите категории услуг и города работы в профиле, чтобы видеть подходящие заявки.
prov.completeProfileAction|Profile git|Перейти в профиль
prov.verification|Doğrulama|Проверка
prov.verified|Doğrulanmış|Проверен
prov.pending|Beklemede|На рассмотрении
prov.unverified|Doğrulanmamış|Не проверен
prov.rejected|Reddedildi|Отклонён
prov.rating|Puan|Рейтинг
prov.jobsCompleted|Tamamlanan işler|Выполнено работ
prov.documents|Belgeler|Документы
prov.uploadDoc|Belge ekle (demo)|Добавить документ (демо)
admin.totalUsers|Toplam kullanıcı|Всего пользователей
admin.totalProviders|Ustalar|Мастеров
admin.totalRequests|İlanlar|Заявок
admin.totalOffers|Teklifler|Предложений
admin.totalRevenue|Gelir (demo)|Доход (демо)
admin.pendingVerifications|Bekleyen doğrulamalar|Ожидают проверки
admin.openComplaints|Açık şikayetler|Открытые жалобы
admin.verify|Onayla|Одобрить
admin.reject|Reddet|Отклонить
admin.refund|İade|Возврат
admin.resolve|Çözüldü|Решено
admin.dismiss|Kapat|Закрыть
admin.noComplaints|Açık şikayet yok.|Нет открытых жалоб.
admin.noPending|Bekleyen doğrulama yok.|Нет ожидающих проверок.
cat.electrical|Elektrikçi|Электрик
cat.plumbing|Tesisatçı|Сантехник
cat.carpentry|Marangoz|Плотник
cat.painting|Boyacı|Маляр
cat.cleaning|Temizlik|Уборка
cat.moving|Taşıma|Переезд
cat.appliance|Beyaz eşya tamiri|Ремонт техники
cat.gardening|Bahçe işleri|Садовые работы
cat.hvac|Klima ve ısıtma|Кондиционирование и отопление
cat.construction|İnşaat|Строительство
city.podgorica|Podgorica|Подгорица
city.niksic|Nikšić|Никшич
city.bar|Bar|Бар
city.budva|Budva|Будва
city.kotor|Kotor|Котор
city.tivat|Tivat|Тиват
city.hercegnovi|Herceg Novi|Херцег-Нови
city.cetinje|Cetinje|Цетине
footer.about|Hakkımızda|О нас
footer.contact|İletişim|Контакты
footer.terms|Koşullar|Условия
footer.privacy|Gizlilik|Конфиденциальность
footer.rights|Tüm hakları saklıdır.|Все права защищены.
footer.demoNote|MVP prototipi: veriler demodur. Gerçek ödemeler aktif değildir.|Прототип MVP: демонстрационные данные. Реальные платежи отключены.
`;

export const turkish: Record<string, string> = {};
export const russian: Record<string, string> = {};
for (const row of rows.trim().split('\n')) {
  const [key, tr, ru] = row.split('|');
  turkish[key] = tr;
  russian[key] = ru;
}
