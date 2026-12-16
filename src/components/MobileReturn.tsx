import { useState } from 'react';
import { Brand } from './Brand';
import { appLink } from '@/help/mailLinks';
import { local, type Locale } from '@/help/topics';

const heading = local(
  'Nastavite u aplikaciji',
  'Uygulamada devam et',
  'Continue in the app',
  'Продолжить в приложении',
);
const advice = local(
  'Otvorite PRISKOČI na uređaju na kojem ste započeli postupak.',
  'İşlemi başlattığın telefonda PRISKOČI’yi aç.',
  'Open PRISKOČI on the device where you started this request.',
  'Откройте PRISKOČI на устройстве, где вы начали операцию.',
);
const copy = local('Kopiraj kôd', 'Kodu kopyala', 'Copy code', 'Скопировать код');
const copied = local('Kopirano', 'Kopyalandı', 'Copied', 'Скопировано');
const help = local(
  'Ako se aplikacija ne otvori, kopirajte kôd i izaberite „Unesi kôd” u aplikaciji. Ne dijelite kôd.',
  'Uygulama açılmazsa kodu kopyala. Uygulamada “Kod gir” seçeneğine yapıştır. Kodu kimseyle paylaşma.',
  'If the app does not open, copy this code and use “Enter code” in the app. Keep it private.',
  'Если приложение не открылось, скопируйте код и выберите «Ввести код» в приложении. Никому не сообщайте код.',
);
const expired = local(
  'Link je istekao ili je već korišćen. Zatražite novi u aplikaciji.',
  'Bağlantı geçersiz veya süresi dolmuş. Uygulamadan yeni bir bağlantı iste.',
  'This link is invalid or expired. Request a new one in the app.',
  'Ссылка недействительна или устарела. Запросите новую ссылку в приложении.',
);
const second = local(
  'Za promjenu e-pošte provjerite obje adrese.',
  'E-posta değişikliği için eski ve yeni adresine gelen bağlantıları kontrol et.',
  'Check both inboxes to confirm the email change.',
  'Для смены почты проверьте оба почтовых ящика.',
);

export function MobileReturn({
  code,
  lang,
  pending,
}: {
  code: string | null;
  lang: Locale;
  pending: boolean;
}) {
  const [done, setDone] = useState(false);
  return (
    <main className="min-h-screen bg-forest-50 px-4 py-14">
      <div className="card mx-auto max-w-md p-6 sm:p-8">
        <Brand />
        {code ? (
          <>
            <h1 className="mt-7 text-2xl font-bold text-forest-900">{heading[lang]}</h1>
            <p className="mt-2 text-forest-700">{advice[lang]}</p>
            <a className="btn-primary mt-6 w-full" href={appLink(code)}>
              PRISKOČI
            </a>
            <p className="mt-7 text-sm text-forest-600">{help[lang]}</p>
            <button
              className="btn-secondary mt-3 w-full"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(code);
                  setDone(true);
                } catch {
                  window.prompt(copy[lang], code);
                }
              }}
            >
              {done ? copied[lang] : copy[lang]}
            </button>
          </>
        ) : (
          <p role="status" className="mt-6 text-forest-800">
            {pending ? second[lang] : expired[lang]}
          </p>
        )}
      </div>
    </main>
  );
}
