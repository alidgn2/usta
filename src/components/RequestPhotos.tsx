import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useI18n } from '@/i18n/context';

export function RequestPhotos({ paths, cover }: { paths: string[]; cover?: string }) {
  const { t } = useI18n();
  const [urls, setUrls] = useState<string[]>([]);
  const [failed, setFailed] = useState(false);
  const key = (cover ? paths.slice(0, 1) : paths).join('|');
  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!key) {
        setUrls([]);
        return;
      }
      const { data, error } = await supabase.storage
        .from('request-photos')
        .createSignedUrls(key.split('|'), 3600);
      if (active) {
        setUrls((data ?? []).flatMap((item) => (item.signedUrl ? [item.signedUrl] : [])));
        setFailed(Boolean(error) || (data ?? []).some((item) => item.error));
      }
    };
    void load();
    const timer = window.setInterval(
      () => {
        void load();
      },
      50 * 60 * 1000,
    );
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [key]);
  if (cover)
    return (
      <img
        alt=""
        loading="lazy"
        className="request-cover"
        src={urls[0] || '/services/' + cover + '.webp'}
        onError={(e) => {
          if (urls.length) {
            e.currentTarget.src = '/services/' + cover + '.webp';
            setUrls([]);
          }
        }}
      />
    );
  if (!paths.length) return null;
  return (
    <div className="mt-3">
      <div className="flex flex-wrap gap-2">
        {urls.map((url, index) => (
          <a key={url} href={url} target="_blank" rel="noreferrer">
            <img
              src={url}
              alt={`${t('req.photos')} ${index + 1}`}
              className="h-24 w-24 rounded-lg border border-forest-100 object-cover"
            />
          </a>
        ))}
      </div>
      {failed && <p className="text-xs text-red-600 mt-2">{t('image.loadError')}</p>}
    </div>
  );
}
