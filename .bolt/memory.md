# Project memory

## Product intent & audience

- Proje bir MVP aşamasında; ana hedefler arasında giriş (login) ekranı ve panoların (dashboards) Supabase'e bağlanması var.
- Hedef kitle ve ürünün tam kapsamı henüz açık değil.

## Brand personality & voice

- (Henüz çıkarım yok)

## Visual design & UX direction

- (Henüz spesifik çıkarım yok; `.bolt/prompt` genel tasarım/icon/alias kurallarını belirler, burada tekrarlanmaz.)

## Decisions, constraints & rationale

- Backend olarak Supabase kullanılıyor (panolar ve giriş akışı buna bağlanacak).
- Dağıtım/versiyonlama için Bolt'un GitHub entegrasyonu tercih ediliyor; kullanıcı push yapmayı sordu, manuel indirme alternatifi de bildirildi.
- Stack: Vite + React (JSX), Tailwind — paket kurulumu yalnızca gerektiğinde.

## Open questions & assumptions

- Giriş ekranı ve panoların Supabase bağlantısı henüz tamamlanmadı — arayüz şu an veritabanına bağlı değil.
- Ürünün hedef kullanıcısı, tam özellik listesi ve marka dili belirsiz; sonraki turlarda netleştirilmeli.