import { local, type Group, type Locale, type Topic } from './topics';

type Copy = ReturnType<typeof local>;
type Entry = { title: Copy; body: Copy };
type Question = Entry & { group: Exclude<Group, 'all'> };
export const faq: Question[] = [
  { group: 'customer',
    title: local("Kako objavljujem oglas?", "Nasıl ilan oluştururum?", "How do I post a request?", "Как разместить заявку?"),
    body: local(
      "U korisničkom profilu otvorite oglase i izaberite novi oglas. Opišite posao, odaberite grad i kategoriju. Budžet i fotografije su opcioni.",
      "Müşteri panelinde İlanlarım bölümünden yeni ilan açın. İşi tarif edip şehir ve hizmeti seçin. Bütçe ve fotoğraf eklemek isteğe bağlı.",
      "Open your requests in the customer panel and start a new one. Describe the job and choose a city and service. Budget and photos are optional.",
      "В разделе заявок заказчика создайте новую заявку. Опишите работу, выберите город и услугу. Бюджет и фото можно не указывать."),
  },
  { group: 'customer',
    title: local("Mogu li dobiti ponude bez broja telefona?", "Telefonumu paylaşmadan teklif alabilir miyim?", "Can I receive offers without sharing my phone?", "Можно получать предложения без номера телефона?"),
    body: local(
      "Da. Ostavite dijeljenje broja isključeno i nemojte unositi broj u opis ili fotografije. Nakon ponude možete pisati majstoru.",
      "Evet. İlanda telefon paylaşımını kapalı bırakın. Açıklamaya ve fotoğraflara numaranızı eklemeyin. Teklif geldiğinde uygulamadan yazabilirsiniz.",
      "Yes. Leave the option to share your phone number off. Keep it out of photos and descriptions. You can chat once an offer arrives.",
      "Да. Оставьте показ номера выключенным и не указывайте его в описании или на фото. После предложения можно общаться в чате."),
  },
  { group: 'customer',
    title: local("Kako biram ponudu?", "Teklifleri nasıl karşılaştırırım?", "How do I choose an offer?", "Как выбрать предложение?"),
    body: local(
      "Otvorite detalje oglasa, uporedite cijene i rokove i dogovorite troškove materijala. Kad prihvatite jednu ponudu, ostale ponude na čekanju se odbijaju.",
      "İlan detayında fiyatları ve süreleri karşılaştırın. Malzeme ve yol masrafını netleştirin. Bir teklifi kabul ettiğinizde bekleyen diğer teklifler reddedilir.",
      "Open the request details, compare prices and timing and clarify materials and travel costs. Accepting one offer declines the other pending offers.",
      "В деталях заявки сравните цены и сроки, уточните стоимость материалов и выезда. При выборе одного предложения остальные ожидающие предложения отклоняются."),
  },
  { group: 'customer',
    title: local("Kako povlačim oglas?", "İlanımı nasıl kaldırırım?", "How do I withdraw my request?", "Как снять заявку?"),
    body: local(
      "U detaljima otvorenog oglasa izaberite uklanjanje i potvrdite. Nove ponude se zaustavljaju. Ako je posao već dogovoren, direktno razgovarajte sa majstorom o raskidu.",
      "İlanlarım bölümünde açık ilanın detayına girip İlanı kaldır seçeneğini onaylayın. Yeni teklif gelmez. Teklif kabul ettiyseniz iptali doğrudan ustayla görüşün.",
      "Open an open request in My requests, choose remove and confirm. New offers stop. If an offer was already accepted, discuss cancellation directly with the provider.",
      "В разделе своих заявок откройте активную заявку, выберите снятие и подтвердите. Новых предложений не будет. После принятия предложения обсудите отмену с мастером."),
  },
  { group: 'customer',
    title: local("Kada mogu ocijeniti majstora?", "Ustaya ne zaman puan verebilirim?", "When can I leave a review?", "Когда можно оставить отзыв?"),
    body: local(
      "Označite dogovoreni posao kao završen tek nakon provjere radova. U ocjenama možete opisati iskustvo sa izabranim majstorom.",
      "Yapılan işi kontrol ettikten sonra işi tamamlandı olarak işaretleyin. Değerlendirmeler bölümünde seçtiğiniz ustayla deneyiminizi paylaşabilirsiniz.",
      "Check the work before marking it complete. Then open Reviews to rate the professional whose offer you accepted.",
      "Проверьте работу и отметьте заказ завершённым. В разделе отзывов оцените мастера, чьё предложение вы приняли."),
  },
  { group: 'provider',
    title: local("Zašto ne vidim poslove?", "Neden iş fırsatı göremiyorum?", "Why is my job list empty?", "Почему нет заказов?"),
    body: local(
      "Na profilu majstora sačuvajte bar jednu uslugu i grad. Vidite otvorene oglase koji odgovaraju i usluzi i gradu. Sopstveni oglasi su isključeni.",
      "Usta profilinize en az bir meslek ve hizmet bölgesi kaydedin. Hem meslek hem şehir eşleşen açık ilanlar görünür. Kendi ilanınıza teklif veremezsiniz.",
      "Save at least one service and city in your professional profile. Only open requests matching both appear. You cannot bid on your own request.",
      "Сохраните хотя бы одну услугу и город в профиле мастера. Видны открытые заявки с совпадением обоих условий, кроме ваших собственных."),
  },
  { group: 'provider',
    title: local("Kako šaljem ponudu?", "Nasıl teklif veririm?", "How do I send an offer?", "Как отправить предложение?"),
    body: local(
      "Izaberite otvoren oglas. Navedite iznos u eurima, broj dana i šta cijena uključuje. Provjerite detalje prije slanja. Za isti oglas se šalje jedna ponuda.",
      "İş fırsatlarından açık ilanı seçin. Euro cinsinden fiyatı, gün sayısını ve fiyata dahil işleri belirtin. Göndermeden önce kontrol edin. Her ilana bir kez teklif verebilirsiniz.",
      "Pick an open job. Enter the price in euros, the number of days and what is included. Review it before sending. You can bid once per request.",
      "Выберите открытый заказ. Укажите цену в евро, число дней и состав работ. Проверьте данные перед отправкой. На одну заявку можно откликнуться один раз."),
  },
  { group: 'provider',
    title: local("Šta znači oznaka provjere?", "Doğrulama rozeti ne anlama geliyor?", "What does verification mean?", "Что означает отметка проверки?"),
    body: local(
      "Na sajtu možete poslati stručnu potvrdu na pregled. Ne šaljite pasoš ili ličnu kartu. Oznaka se odnosi na pregled dokumenta i ne garantuje kvalitet rada.",
      "Siteden inceleme için mesleki yeterlilik belgesi gönderebilirsiniz. Kimlik veya pasaport yüklemeyin. Rozet belge incelemesini gösterir, iş kalitesini garanti etmez.",
      "You can submit professional qualifications for review on the website. Do not upload ID cards or passports. The badge reflects document review and does not guarantee quality.",
      "На сайте можно отправить документ о квалификации на проверку. Не загружайте паспорт или удостоверение личности. Отметка означает проверку документа и не гарантирует качество работ."),
  },
  { group: 'provider',
    title: local("Da li kupujem paket ponuda?", "Teklif paketi satın almam gerekiyor mu?", "Do I need to buy an offer package?", "Нужно покупать пакет откликов?"),
    body: local(
      "Prodaja paketa je isključena. PRISKOČI trenutno ne naplaćuje slanje ponuda. Cijenu rada i plaćanje direktno dogovarate sa korisnikom.",
      "Paket satışı kapalı. PRISKOČI şu anda teklif gönderirken ücret almıyor. İşin fiyatını ve ödemesini doğrudan müşteriyle kararlaştırırsınız.",
      "Package sales are disabled. PRISKOČI currently does not charge for sending offers. Agree service fees and payment directly with the customer.",
      "Продажа пакетов отключена. Сейчас PRISKOČI не взимает плату за отклики. Стоимость и оплату работы согласуйте с заказчиком напрямую."),
  },
  { group: 'account',
    title: local("Mogu li koristiti oba profila?", "Tek hesapla hem müşteri hem usta olabilir miyim?", "Can I use both roles?", "Можно быть заказчиком и мастером?"),
    body: local(
      "Da. Otvorite profil i pređite na drugi panel. Isti nalog čuva vašu aktivnost u obje uloge, a razgovori su razdvojeni po ulozi.",
      "Evet. Profilinizden diğer panele geçin. İki roldeki işlemler aynı hesaba bağlıdır. Mesajları ilgili panelden görebilirsiniz.",
      "Yes. Switch panels from your profile. Both roles use one account. Open the corresponding panel to see its conversations.",
      "Да. Переключите режим в профиле. Для обеих ролей используется один аккаунт. Переписка разделена по ролям."),
  },
  { group: 'account',
    title: local("Kada je razgovor dostupan?", "Mesajlaşma ne zaman açılır ve kapanır?", "When can we chat?", "Когда работает чат?"),
    body: local(
      "Svaka ponuda otvara poseban razgovor. Možete pisati i nakon odbijanja dok je oglas otvoren ili posao u toku. Po završetku ili uklanjanju ostaje istorija, bez novih poruka.",
      "Her teklifle ayrı bir sohbet açılır. İlan açıkken veya iş sürerken teklif reddedilse de yazabilirsiniz. İş tamamlandığında ya da ilan kaldırıldığında geçmiş okunur, yeni mesaj gönderilemez.",
      "Each offer opens a separate chat. A declined offer still allows messages while the job is open or in progress. After completion or withdrawal, history is read-only.",
      "Каждое предложение открывает отдельный чат. Даже при отказе можно писать, пока заявка открыта или работа идёт. После завершения или снятия доступно только чтение."),
  },
  { group: 'account',
    title: local("Zaboravili ste lozinku?", "Şifremi unuttum, ne yapmalıyım?", "How do I reset my password?", "Как восстановить пароль?"),
    body: local(
      "Na ekranu za prijavu otvorite opciju za zaboravljenu lozinku. Unesite e-mail naloga i pratite link iz poruke. Provjerite i neželjenu poštu.",
      "Giriş yap ekranında Şifremi unuttum seçeneğine basın. Hesap e-postanızı girip gelen bağlantıyı açın. Spam klasörünü de kontrol edin.",
      "Choose Forgot password on the sign-in screen, enter the account email and follow the link. Check your spam folder as well.",
      "На экране входа нажмите «Забыли пароль?», введите адрес почты и откройте ссылку из письма. Проверьте папку «Спам»."),
  },
  { group: 'account',
    title: local("Kako mijenjam ili brišem podatke?", "Bilgilerimi nasıl değiştirir veya silerim?", "How do I edit or delete my data?", "Как изменить или удалить данные?"),
    body: local(
      "Kontakt podatke možete izmijeniti na profilu. U mobilnoj aplikaciji izaberite Profil → Izbriši nalog i potvrdite lozinku. Brisanje obuhvata oba profila. Nalog sa aktivnostima ili datotekama ostaje aktivan dok se zahtjev ne pregleda. Zahtjev možete povući u profilu. Ostali nalozi bez tih podataka brišu se odmah. Za zahtjeve i prava pogledajte odjeljak o privatnosti. Odjava ne briše podatke.",
      "İletişim bilgilerinizi profilinizden düzenleyebilirsiniz. Mobilde Profil → Hesabımı sil bölümünde şifrenizle onaylayın. İşlem iki paneli kapsar. Geçmişi veya dosyası olan hesabınız inceleme sırasında açık kalır, talebi profilden geri çekebilirsiniz. Geçmişi ve dosyası olmayan hesaplar hemen silinir. Başvuru ve haklar için gizlilik bölümüne bakın. Çıkış yapmak verileri silmez.",
      "Edit contact details in your profile. In the mobile app, open Profile → Delete account and confirm your password. This covers both roles. Accounts with activity or files remain active pending review. Withdraw your request from your profile. Accounts without activity or files are deleted immediately. See Privacy for requests and rights. Signing out does not delete data.",
      "Контакты можно изменить в профиле. В приложении откройте Профиль → Удалить аккаунт и подтвердите пароль. Удаляются оба профиля. Аккаунт с операциями или файлами остаётся активным до проверки. Запрос можно отозвать в профиле. Аккаунты без операций и файлов удаляются сразу. О правах и обращениях см. раздел о конфиденциальности. Выход не удаляет данные."),
  },
];

export const documents: Record<Exclude<Topic, 'help'>, Entry[]> = {
  terms: [
    {
      title: local("Uloga platforme", "Platformun rolü", "Our role", "Роль платформы"),
      body: local(
        "PRISKOČI povezuje korisnike i samostalne pružaoce usluga u Crnoj Gori putem sajta i aplikacije. Posao obavlja izabrani pružalac. Platforma ne ugovara radove u svoje ime, ne drži novac i ne garantuje broj ponuda ili rezultat rada.",
        "PRISKOČI, Karadağ’da müşterilerle bağımsız hizmet sağlayıcıları site ve uygulama üzerinden buluşturur. İşi seçilen usta yapar. Platform kendi adına iş üstlenmez, ödeme tutmaz ve teklif sayısı veya iş sonucu için garanti vermez.",
        "PRISKOČI connects customers and independent providers in Montenegro through its website and app. The chosen provider performs the work. The platform does not contract for the work in its own name, hold funds or guarantee offers or results.",
        "PRISKOČI связывает заказчиков и независимых исполнителей в Черногории через сайт и приложение. Работу выполняет выбранный мастер. Платформа не берёт подряд на себя, не хранит деньги и не гарантирует отклики или результат."),
    },
    {
      title: local("Nalog i odgovornost", "Hesap ve sorumluluk", "Accounts and responsibility", "Аккаунт и ответственность"),
      body: local(
        "Koristite tačne podatke i čuvajte pristup nalogu. Za drugog postupajte samo uz ovlašćenje. Majstor navodi da li posluje kao trgovac, svoje poslovne podatke i potrebne dozvole prije dogovora. Kod privatnog pružaoca posebna prava potrošača prema trgovcu mogu izostati.",
        "Bilgilerinizi doğru tutun ve hesabınızı koruyun. Başkası adına yalnızca yetkiyle hareket edin. Usta anlaşmadan önce ticari sıfatını, işletme bilgilerini ve gerekli ruhsatları bildirmelidir. Ticari amaçla çalışmayan kişilerden alınan hizmetlerde tüketiciye özgü korumalar uygulanmayabilir.",
        "Keep details accurate and protect access. Only act for others with authority. Before agreement, providers must disclose trader status, business details and required licences. Special consumer protections may not apply when the provider is a private individual acting outside a trade.",
        "Указывайте достоверные данные, защищайте аккаунт и действуйте от чужого имени только с полномочиями. До соглашения мастер сообщает свой коммерческий статус, реквизиты и необходимые разрешения. При работе с частным лицом вне его бизнеса специальные гарантии потребителя могут не применяться."),
    },
    {
      title: local("Oglasi i ponude", "İlan ve teklif", "Requests and offers", "Заявки и предложения"),
      body: local(
        "Otvoreni oglasi se povezuju po gradu i usluzi, noviji se prikazuju prvo. Nema plaćenog prioriteta. Budžet je okviran. Prije prihvatanja potvrdite obim, termin, ukupan iznos u eurima sa porezima, materijalom i prevozom, način plaćanja i uslove otkaza. Sačuvajte dogovor.",
        "Açık ilanlar şehir ve hizmete göre eşleşir, en yeniler önce görünür. Ücretli öncelik yoktur. Bütçe tahminidir. Kabulden önce kapsamı, tarihi, vergi, malzeme ve yol dahil toplam euro tutarını, ödeme ve iptal koşullarını doğrulayın. Anlaşmayı saklayın.",
        "Open jobs match by city and service, newest first. There is no paid priority. Budgets are estimates. Before accepting, confirm scope, timing, total in euros including tax, materials and travel, payment and cancellation terms. Keep a copy.",
        "Открытые заявки подбираются по городу и услуге, новые показываются первыми. Платного приоритета нет. Бюджет ориентировочный. До принятия уточните объём, сроки, сумму в евро с налогами, материалами и выездом, порядок оплаты и отмены. Сохраните договорённость."),
    },
    {
      title: local("Izbor i završetak", "Seçim ve tamamlama", "Selection and completion", "Выбор и завершение"),
      body: local(
        "Prihvatanje bira jednog majstora i označava posao u toku. Dogovor može obavezivati obje strane. Dodatni rad i cijenu odobrite unaprijed. Povlačenje otvorenog oglasa zaustavlja nove ponude. Oznaka završetka zatvara dopisivanje i ne ukida prava zbog nedostataka.",
        "Kabul bir ustayı seçer ve işi devam ediyor durumuna getirir. Anlaşma tarafları bağlayabilir. Ek işi ve ücretini önceden onaylayın. Açık ilanı kaldırmak yeni teklifleri durdurur. İşi tamamlamak sohbeti kapatır, ayıplı hizmete ilişkin hakları ortadan kaldırmaz.",
        "Acceptance selects one provider and marks work in progress. Your agreement may bind both parties. Approve extras and their cost beforehand. Withdrawing an open request stops offers. Marking work complete closes chat and preserves rights concerning defects.",
        "Принятие выбирает одного мастера и переводит заказ в работу. Договорённость может быть обязательной. Согласуйте доплаты заранее. Снятие открытой заявки останавливает предложения. Завершение закрывает чат и сохраняет права в отношении недостатков."),
    },
    {
      title: local("Odustanak od usluge", "Hizmetten cayma", "Withdrawal from a service", "Отказ от услуги"),
      body: local(
        "Za ugovor o usluzi između potrošača i trgovca zaključen na daljinu ili van poslovnih prostorija, opšti rok za raskid je 14 dana od zaključenja. Pošaljite trgovcu nedvosmislenu izjavu u roku i sačuvajte dokaz. Rano izvršenje na izričit zahtjev može značiti srazmjernu naknadu. Postoje izuzeci za posebno tražene hitne popravke i potpuno izvršene usluge uz zakonske uslove, uključujući potrebnu izričitu saglasnost i potvrdu gubitka prava. Sam klik na prihvatanje ne zamjenjuje te uslove.",
        "Tüketiciyle ticari hizmet sağlayıcı arasında uzaktan veya iş yeri dışında kurulan hizmet sözleşmelerinde genel cayma süresi sözleşmeden itibaren 14 gündür. Süresi içinde sağlayıcıya açık bir bildirim gönderip kanıtını saklayın. Açık talebinizle erken başlanan iş için orantılı bedel gerekebilir. Özellikle istenen acil onarımlar ve gerekli açık onay ile hak kaybı bildiriminin teyidi dahil yasal koşullarla tamamen ifa edilen hizmetler için istisnalar vardır. Teklifi kabul etmek tek başına bu koşulları karşılamaz.",
        "For a consumer service contract with a trader concluded remotely or off premises, the usual withdrawal period is 14 days from conclusion. Send the trader a clear statement in time and retain proof. Starting early at your express request may entail proportionate payment. Exceptions include specifically requested urgent repairs and fully performed services under statutory conditions, including any required express consent and acknowledgement of loss of the right. Accepting an offer alone does not meet those conditions.",
        "Для договора оказания услуг между потребителем и предпринимателем, заключённого дистанционно или вне офиса, общий срок отказа составляет 14 дней с заключения. Направьте исполнителю однозначное заявление в срок и сохраните доказательство. При досрочном начале по вашей явной просьбе может потребоваться соразмерная оплата. Есть исключения для специально запрошенного срочного ремонта и полностью оказанных услуг при соблюдении условий закона, включая необходимое явное согласие и подтверждение утраты права. Одного принятия предложения недостаточно."),
    },
    {
      title: local("Sadržaj i ocjene", "İçerik ve yorumlar", "Content and reviews", "Материалы и отзывы"),
      body: local(
        "Postavljajte samo sadržaj koji smijete dijeliti. Dozvoljavate njegovo čuvanje i prikaz radi pružanja usluge. Zabranjeni su prevara, uznemiravanje, spam i lažne ocjene. Ocjena se vezuje za završeni oglas i prihvaćenu ponudu. Rad na licu mjesta se ne provjerava nezavisno.",
        "Paylaşma hakkınız olan içerikleri yükleyin. Hizmet için saklanmasına ve gösterilmesine izin verirsiniz. Dolandırıcılık, taciz, spam ve sahte yorum yasaktır. Yorumlar tamamlanan ilan ve kabul edilen teklifle ilişkilidir. İş yerinde bağımsız denetim yapılmaz.",
        "Upload only content you can lawfully share. You allow storage and display for operating the service. Fraud, harassment, spam and fake reviews are prohibited. Reviews are tied to completed requests and accepted offers. Work is not independently inspected on site.",
        "Размещайте только разрешённые к публикации материалы. Вы разрешаете их хранение и показ для работы сервиса. Запрещены обман, преследование, спам и ложные отзывы. Отзыв связан с завершённой заявкой и принятым предложением. На месте работа независимо не проверяется."),
    },
    {
      title: local("Sporovi i izmjene", "Uyuşmazlıklar ve değişiklikler", "Disputes and changes", "Споры и изменения"),
      body: local(
        "Za radove se obratite majstoru, a za platformu njenom operatoru. Primjenjuju se propisi Crne Gore uz očuvanje obaveznih prava, pristupa nadležnom sudu i vansudskom rješavanju sporova. Prestanak korišćenja ne briše postojeće obaveze. Bitne izmjene treba najaviti prije primjene.",
        "İşle ilgili itirazınızı ustaya, platformla ilgili itirazınızı işletmeciye yöneltin. Karadağ hukuku uygulanır. Emredici haklar, yetkili mahkemeye ve mahkeme dışı çözüm yollarına başvuru hakkı saklıdır. Kullanımı bırakmak mevcut yükümlülükleri kaldırmaz. Önemli değişiklikler uygulanmadan önce duyurulmalıdır.",
        "Direct service complaints to the provider and platform complaints to the operator. Montenegrin law applies subject to mandatory rights, access to competent courts and out-of-court remedies. Stopping use does not cancel existing obligations. Material changes should be announced before they take effect.",
        "Претензии по работе направляйте мастеру, по платформе — оператору. Применяется право Черногории с сохранением обязательных прав, доступа к компетентному суду и внесудебным способам разрешения споров. Прекращение использования не отменяет обязательств. О существенных изменениях следует сообщать заранее."),
    },
  ],
  privacy: [
    {
      title: local('Obavještenja na telefonu', 'Mobil bildirimler', 'Mobile notifications', 'Мобильные уведомления'),
      body: local(
        "Ako u profilu uključite obavještenja, povezujemo oznaku uređaja sa sesijom i jezikom. Expo i Google FCM prenose obavještenja na Androidu bez teksta razgovora i broja telefona. Isključivanjem se uklanja registracija, a odjava zaustavlja novo slanje. Zapisi o slanju se čiste nakon 24 sata, neaktivne registracije nakon 60 dana.",
        "Profilde bildirimleri açarsanız cihaz tanımlayıcısı, oturum ve dilinizle eşleştirilir. Android’de bildirimleri Expo ve Google FCM iletir. Mesaj içeriği ve telefon numarası gönderilmez. Bildirimleri kapatmak cihaz kaydını kaldırır, çıkış yapmak yeni gönderimleri durdurur. Gönderim kayıtları 24 saat, kullanılmayan cihaz kayıtları 60 gün sonra düzenli olarak temizlenir.",
        "If you opt in from Profile, a device identifier is linked to your session and language. Expo and Google FCM deliver Android alerts without message text or phone numbers. Switching off unregisters this device and signing out stops new deliveries. Scheduled cleanup removes delivery records after 24 hours and inactive registrations after 60 days.",
        "При включении уведомлений в профиле идентификатор устройства связывается с сеансом и языком. На Android уведомления доставляют Expo и Google FCM без текста переписки и номера телефона. Отключение удаляет регистрацию, выход останавливает новые отправки. Записи доставки очищаются через 24 часа, неактивные регистрации через 60 дней."),
    },
    {
      title: local("Ko obrađuje podatke?", "Verileri kim işler?", "Who processes data?", "Кто обрабатывает данные?"),
      body: local(
        "Operator PRISKOČI je rukovalac podacima platforme. Njegov puni naziv, sjedište i adresa za zahtjeve su u pripremi. Majstor koji koristi podatke za svoj ugovor ili račun odgovara za tu obradu.",
        "Platformdaki verilerin sorumlusu PRISKOČI işletmecisidir. Tam unvanı, adresi ve başvuru kanalı hazırlanıyor. Kendi sözleşmesi veya faturası için bilgi kullanan usta o işlemeden sorumludur.",
        "The PRISKOČI operator controls platform data. Its legal name, address and request channel are pending. A provider using data for its own contract or invoices is responsible for that processing.",
        "За данные платформы отвечает оператор PRISKOČI. Полное название, адрес и канал обращений готовятся. Мастер отвечает за использование данных для своего договора или счёта."),
    },
    {
      title: local("Nalog i pružanje usluge", "Hesap ve hizmet", "Accounts and services", "Аккаунт и услуги"),
      body: local(
        "Ime, e-mail, podaci za prijavu, grad i uloga služe za nalog. Podaci o oglasima, ponudama, porukama i ocjenama omogućavaju povezivanje i izvršenje dogovora. Osnov je tražena usluga i predugovorne radnje. Bez obaveznih podataka ne možemo otvoriti nalog ili objaviti oglas. Fotografije, logo i dijeljenje telefona su izborni.",
        "Ad, e-posta, oturum bilgileri, şehir ve rol hesap yönetimi içindir. İlanlar, teklifler, mesajlar ve değerlendirmeler eşleşme ve hizmetin yürütülmesi için işlenir. Dayanak sözleşmenin ifası ve talep edilen sözleşme öncesi adımlardır. Zorunlu bilgiler olmadan hesap veya ilan oluşturulamaz. Fotoğraf, logo ve telefon paylaşımı isteğe bağlıdır.",
        "Name, email, login details, city and role support the account. Requests, offers, messages and reviews are processed for matching and service delivery, based on contract performance and steps you request beforehand. Required fields enable account creation or posting. Photos, logos and phone sharing are optional.",
        "Имя, почта, данные входа, город и роль нужны для аккаунта. Заявки, предложения, сообщения и отзывы используются для подбора и оказания услуги на основании договора и запрошенных до него действий. Без обязательных полей нельзя создать аккаунт или заявку. Фото, логотип и показ телефона необязательны."),
    },
    {
      title: local("Vidljivost", "Kimler görebilir?", "Visibility", "Видимость"),
      body: local(
        "Oglas, slike i broj ako ga podijelite vide majstori koji odgovaraju gradu i usluzi, kao i oni koji su poslali ponudu. Uklanjanje oglasa ne briše istoriju. Poslovno ime, logo i ocjene mogu vidjeti drugi. Logo je dostupan javnim linkom. Stručni dokument je za vlasnika i ovlašćene administratore. Ne šaljite lične isprave.",
        "İlan, fotoğraflar ve paylaştıysanız telefonunuz şehir ve hizmeti eşleşen ustalara ve teklif verenlere görünür. İlan kaldırılınca geçmiş silinmez. İşletme adı, logo ve yorumlar başkalarına görünebilir. Logo bağlantısı herkese açıktır. Mesleki belgeye belge sahibi ve yetkili yöneticiler erişebilir. Kimlik belgesi göndermeyin.",
        "Matching professionals and those who bid can see the request, photos and any shared phone number. Withdrawal does not erase history. Others may see business names, logos and reviews. Logo links are public. Professional documents are for the owner and authorised administrators. Do not send identity documents.",
        "Подходящие по городу и услуге мастера и уже откликнувшиеся видят заявку, фотографии и указанный для показа телефон. Снятие заявки не удаляет историю. Название компании, логотип и отзывы могут быть видны другим. Ссылка на логотип общедоступна. Документ о квалификации доступен владельцу и уполномоченным администраторам. Не отправляйте удостоверения личности."),
    },
    {
      title: local("Zaštita i izbor", "Güvenlik ve seçim", "Security and choices", "Защита и выбор"),
      body: local(
        "Tehnički podaci kao IP adresa i zapisi o greškama mogu služiti bezbjednosti i sprečavanju zloupotreba na osnovu opravdanog interesa uz zaštitu vaših prava. Zakonske zahtjeve ispunjavamo na osnovu propisa. Saglasnost možete povući za buduću obradu kada je ona osnov. Primalac je možda već sačuvao podijeljene podatke.",
        "IP adresi ve hata kayıtları gibi teknik veriler haklarınız gözetilerek güvenlik ve kötüye kullanımı önleme yönündeki meşru menfaat için işlenebilir. Yasal talepler mevzuat gereği karşılanır. Rızaya dayanan işlemlerde rızanızı ileriye dönük geri çekebilirsiniz. Alıcı önceden paylaşılan bilgileri kaydetmiş olabilir.",
        "Technical data such as IP addresses and error logs may support the legitimate interest in preventing abuse and securing the service, subject to your rights. Lawful demands are handled under legal obligations. Where consent is the basis, you may withdraw it for the future. Recipients may already have saved shared information.",
        "IP-адрес и журналы ошибок могут использоваться для законного интереса в защите сервиса и предупреждении злоупотреблений с учётом ваших прав. Законные требования исполняются по закону. Согласие можно отозвать на будущее, если оно служит основанием. Получатели могли сохранить ранее переданные сведения."),
    },
    {
      title: local("Tehnologija i prenos", "Altyapı ve aktarım", "Infrastructure and transfers", "Инфраструктура и передача"),
      body: local(
        "Supabase podržava prijavu, bazu, datoteke i poruke. Vercel isporučuje sajt, Google Fonts učitava fontove. Pregledač i aplikacija čuvaju sesiju i izbor jezika. Brisanje lokalnih podataka može vas odjaviti. Dobavljači mogu obrađivati podatke van Crne Gore. Zemlje, podizvođači i pravni uslovi prenosa još se provjeravaju.",
        "Supabase oturum, veri tabanı, dosya ve mesaj altyapısını sağlar. Vercel siteyi sunar, Google Fonts yazı tiplerini yükler. Tarayıcı ve uygulama oturumu ve dil tercihini saklar. Yerel verileri temizlemek oturumu kapatabilir. Tedarikçiler Karadağ dışında veri işleyebilir. Ülkeler, alt işleyenler ve aktarımın hukuki koşulları henüz doğrulanıyor.",
        "Supabase handles sign-in, database, files and messaging. Vercel serves the site and Google Fonts supplies fonts. Browser and app store session and language preferences. Clearing local data may sign you out. Vendors may process data outside Montenegro. Destinations, subprocessors and transfer safeguards are under review.",
        "Supabase обеспечивает вход, базу, файлы и сообщения. Vercel обслуживает сайт, Google Fonts загружает шрифты. Браузер и приложение сохраняют сеанс и язык. Очистка данных может завершить сеанс. Обработка возможна за пределами Черногории. Страны, субподрядчики и основания передачи уточняются."),
    },
    {
      title: local("Rokovi čuvanja", "Saklama", "Retention", "Хранение"),
      body: local(
        "Podatke treba čuvati samo dok su potrebni za nalog, uslugu, spor ili zakonsku obavezu, zatim brisati ili anonimizovati. Rokovi za poruke, priloge, dokumente i rezervne kopije još se utvrđuju. U mobilnoj aplikaciji izaberite Profil → Izbriši nalog i potvrdite lozinku. Brisanje obuhvata oba profila. Nalog sa aktivnostima ili datotekama ostaje aktivan dok se zahtjev ne pregleda. Zahtjev možete povući u profilu. Ostali nalozi bez tih podataka brišu se odmah.",
        "Veriler yalnızca hesap, hizmet, uyuşmazlık veya yasal yükümlülük için gerekli olduğu sürece tutulmalı, ardından silinmeli veya anonimleştirilmelidir. Mesaj, ek, belge ve yedeklerin süreleri belirleniyor. Mobilde Profil → Hesabımı sil bölümünde şifrenizle onaylayın. İşlem iki paneli kapsar. Geçmişi veya dosyası olan hesabınız inceleme sırasında açık kalır, talebi profilden geri çekebilirsiniz. Geçmişi ve dosyası olmayan hesaplar hemen silinir.",
        "Data should be kept only as needed for the account, services, disputes or legal duties, then erased or anonymised. Specific periods for messages, files, documents and backups remain under review. In the mobile app, open Profile → Delete account and confirm your password. This covers both roles. Accounts with activity or files remain active pending review. Withdraw your request from your profile. Accounts without activity or files are deleted immediately.",
        "Данные следует хранить лишь на время, необходимое для аккаунта, услуги, спора или законной обязанности, затем удалять или обезличивать. Сроки для сообщений, вложений, документов и резервных копий уточняются. В приложении откройте Профиль → Удалить аккаунт и подтвердите пароль. Удаляются оба профиля. Аккаунт с операциями или файлами остаётся активным до проверки. Запрос можно отозвать в профиле. Аккаунты без операций и файлов удаляются сразу."),
    },
    {
      title: local("Vaša prava", "Haklarınız", "Your rights", "Ваши права"),
      body: local(
        "Pisanim zahtjevom rukovaocu možete tražiti podatke o obradi, pristup, dopunu, ispravku i brisanje nezakonito obrađenih podataka. Navedite nalog i zahtjev bez lozinke. Identitet se provjerava. Za zaštitu prava možete se obratiti Agenciji za zaštitu ličnih podataka i slobodan pristup informacijama (AZLP).",
        "İşletmeciye yazılı olarak işleme hakkında bilgi, erişim, tamamlama, düzeltme ve hukuka aykırı işlenen verilerin silinmesini talep edebilirsiniz. Hesabınızı ve talebinizi belirtin, şifre göndermeyin. Kimlik doğrulaması yapılır. Haklarınız için Karadağ Kişisel Verileri Koruma ve Bilgiye Serbest Erişim Ajansına (AZLP) başvurabilirsiniz.",
        "Write to the operator to request information, access, completion, correction or erasure of unlawfully processed data. Identify the account and request without sending a password. Identity verification is required. You can seek protection from Montenegro’s Agency for Personal Data Protection and Free Access to Information (AZLP).",
        "Письменно запросите у оператора информацию об обработке, доступ, дополнение, исправление или удаление незаконно обработанных данных. Укажите аккаунт и суть запроса без пароля. Требуется проверка личности. За защитой можно обратиться в Агентство по защите персональных данных и свободному доступу к информации Черногории (AZLP)."),
    },
  ],
  communication: [
    {
      title: local("Pozivi", "Aramalar", "Calls", "Звонки"),
      body: local(
        "PRISKOČI nema pozivni centar i ne snima telefonske razgovore. Dodir broja otvara poziv preko vašeg operatera. Pravila i troškovi operatera mogu se primijeniti.",
        "PRISKOČI’nin çağrı merkezi yoktur ve platform telefon görüşmelerini kaydetmez. Numaraya dokunmak operatörünüz üzerinden arama ekranını açar. Operatörün koşulları ve ücretleri uygulanabilir.",
        "PRISKOČI has no call centre and does not record calls. Tapping a number opens your dialler. Your carrier’s terms and charges may apply.",
        "У PRISKOČI нет кол-центра, платформа не записывает звонки. Нажатие на номер открывает набор через вашего оператора. Возможна плата по тарифу."),
    },
    {
      title: local("Dijeljenje broja", "Numara paylaşımı", "Sharing a number", "Показ номера"),
      body: local(
        "Broj na profilu ne uključuje automatski prikaz u oglasu. Ako uključite prikaz, broj vide i odgovarajući majstori prije ponude i oni koji su već ponudili. Koristite broj samo za taj posao. Ne prosljeđujte ga i ne šaljite reklame.",
        "Profile numara eklemek onu otomatik olarak ilanda göstermez. Paylaşımı açarsanız uygun ustalar teklif vermeden önce de numarayı görür. Teklif verenlerin de erişimi olur. Numarayı yalnızca o işle ilgili kullanın. Başkasına iletmeyin veya reklam göndermeyin.",
        "Adding a profile number does not automatically display it on a request. Enabling sharing lets matching providers see it even before bidding, as well as providers who already bid. Use the number only for that job. Do not forward it or send ads.",
        "Номер в профиле не публикуется автоматически. При включении показа его видят подходящие мастера до отклика и уже откликнувшиеся. Используйте номер только по этому заказу. Не передавайте его другим и не отправляйте рекламу."),
    },
    {
      title: local("Poruke i prijave", "Mesaj ve şikâyetler", "Messages and reports", "Переписка и жалобы"),
      body: local(
        "Poruke se čuvaju po ponudi radi dogovora i istorije. Učesnici ih vide i nakon zatvaranja posla. Administratorski panel prikazuje statistiku i prijave bez sadržaja privatnih poruka. U prijavi podijelite samo neophodne informacije.",
        "Mesajlar iş görüşmesi ve geçmiş için teklif bazında saklanır. İş kapandıktan sonra da taraflar okuyabilir. Yönetim panelinde istatistik ve şikâyetler görünür, özel mesaj içeriği gösterilmez. Şikâyetinizde yalnızca gerekli bilgileri paylaşın.",
        "Chats are stored per offer for coordination and history. Participants can still read them after closure. The admin panel displays statistics and reports without private message bodies. Include only necessary information in a report.",
        "Чаты хранятся по предложениям для согласования работ и истории. После закрытия участники могут читать переписку. В панели управления видны статистика и жалобы без содержания личных сообщений. В жалобе указывайте только необходимые сведения."),
    },
  ],
  security: [
    {
      title: local("Cilj i odgovornosti", "Amaç ve sorumluluklar", "Scope and responsibility", "Цель и ответственность"),
      body: local(
        "Cilj je očuvanje povjerljivosti, tačnosti i dostupnosti podataka. Pristup se ograničava prema ulozi i poslu. Administrativna ovlašćenja treba redovno provjeravati i ukloniti kada nijesu potrebna.",
        "Amaç verilerin gizliliğini, bütünlüğünü ve erişilebilirliğini korumaktır. Erişim role ve işe göre sınırlanır. Yönetici yetkileri düzenli gözden geçirilmeli ve ihtiyaç bitince kaldırılmalıdır.",
        "The goal is confidentiality, integrity and availability of data. Access is limited by role and job. Administrative privileges should be reviewed regularly and removed when no longer needed.",
        "Цель — конфиденциальность, целостность и доступность данных. Доступ ограничен ролью и заказом. Полномочия администраторов следует регулярно проверять и отзывать, когда они больше не нужны."),
    },
    {
      title: local("Zaštita naloga", "Hesabınızı koruyun", "Protect your account", "Защитите аккаунт"),
      body: local(
        "Koristite posebnu lozinku i odjavite se sa zajedničkih uređaja. Ne šaljite lozinke, kodove ili linkove za prijavu. Na slikama sakrijte adrese, lica i podatke drugih osoba.",
        "Benzersiz şifre kullanın ve ortak cihazlardan çıkış yapın. Şifre, kod veya giriş bağlantısı paylaşmayın. Fotoğraflarda adresleri, yüzleri ve başkalarının bilgilerini gizleyin.",
        "Use a unique password and sign out on shared devices. Never send passwords, codes or sign-in links. Hide addresses, faces and other people’s information in photos.",
        "Используйте уникальный пароль и выходите на общих устройствах. Не пересылайте пароли, коды и ссылки для входа. Скрывайте адреса, лица и чужие данные на фото."),
    },
    {
      title: local("Incidenti i oporavak", "Olay ve kurtarma", "Incidents and recovery", "Инциденты и восстановление"),
      body: local(
        "Ako sumnjate na zloupotrebu, promijenite lozinku i zabilježite vrijeme događaja. Operator treba da procijeni prijavu, ograniči posljedice, sačuva dokaze, obavijesti nadležne i pogođena lica kada je potrebno, testira oporavak i preispita mjere zaštite.",
        "Şüpheli erişimde şifrenizi değiştirip olay saatini kaydedin. İşletmeci bildirimi değerlendirmeli, etkiyi sınırlamalı, kanıtları korumalı, gerektiğinde yetkilileri ve etkilenenleri bilgilendirmeli, kurtarmayı test etmeli ve tedbirleri gözden geçirmelidir.",
        "If you suspect misuse, change your password and note the time. The operator should assess reports, contain impact, preserve evidence, notify authorities and affected people when required, test recovery and review safeguards.",
        "При подозрении на взлом смените пароль и запишите время. Оператор должен оценить сообщение, ограничить последствия, сохранить доказательства, при необходимости уведомить органы и затронутых лиц, проверить восстановление и пересмотреть меры защиты."),
    },
  ],
  contact: [
    {
      title: local("Podaci o operatoru", "İşletme bilgileri", "Operator details", "Реквизиты"),
      body: local(
        "PRISKOČI je naziv platforme. Puni naziv operatora, sjedište, registracioni i poreski podaci, e-mail za podršku i adresa za zahtjeve su u pripremi. Kanal za direktne prijave još nije otvoren.",
        "PRISKOČI platformun adıdır. İşletmecinin tam unvanı, adresi, sicil ve vergi bilgileri, destek e-postası ve başvuru adresi hazırlanıyor. Doğrudan başvuru kanalı henüz açık değil.",
        "PRISKOČI is the platform name. The legal name, address, registration and tax details, support email and requests address are being prepared. Direct support is not yet available.",
        "PRISKOČI — название платформы. Полное название оператора, адрес, регистрационные и налоговые данные, почта поддержки и адрес для обращений готовятся. Прямой канал поддержки пока недоступен."),
    },
    {
      title: local("Prigovor na radove", "Hizmetle ilgili şikâyet", "Work complaints", "Претензии по работе"),
      body: local(
        "Pošaljite trgovcu pisani prigovor sa datumom, opisom posla, dokazom i traženim rješenjem. Sačuvajte kopiju. Za potrošačke prigovore iz člana 29 Zakona o zaštiti potrošača trgovac odgovara pisano bez odlaganja, najkasnije osam dana od prijema. Ne čekajte otvaranje podrške platforme.",
        "Ticari sağlayıcıya tarih, iş tanımı, kanıt ve istediğiniz çözümü içeren yazılı itiraz iletin. Kopyasını saklayın. Karadağ Tüketicinin Korunması Kanunu’nun 29. maddesi kapsamındaki itirazlara satıcı gecikmeden, en geç itirazın kendisine ulaşmasından itibaren sekiz gün içinde yazılı yanıt verir. Platform desteğinin açılmasını beklemeyin.",
        "Give the trader a written complaint with the date, job, evidence and remedy sought. Keep a copy. For complaints under Article 29 of Montenegro’s Consumer Protection Law, the trader must answer in writing without delay and within eight days of receipt. Do not wait for platform support to open.",
        "Направьте предпринимателю письменную претензию с датой, описанием работ, доказательствами и требованием. Сохраните копию. По статье 29 Закона Черногории о защите потребителей ответ на такие претензии даётся письменно без промедления, не позднее восьми дней после получения. Не ждите запуска поддержки."),
    },
  ],
};

// Fold diacritics and dotted/dotless I on both sides for multilingual search.
export function matches(query: string, group: Group, lang: Locale) {
  const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
  const parts = fold(query).trim().split(/\s+/);
  return faq.filter(item => {
    if (group !== 'all' && item.group !== group) return false;
    const value = fold(item.title[lang] + ' ' + item.body[lang]);
    return parts.every(word => value.includes(word));
  });
}
