import { useRef, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { useI18n } from '@/i18n/context';
import { logoUrl, validImage } from '@/lib/images';
import { supabase } from '@/lib/supabase';
import { copyUI as d } from '@/help/design';
import { usePortfolio, workLimit } from '@/help/portfolio';

export function WorkStrip({ paths, remove }: { paths: string[]; remove?: (path: string) => Promise<void> }) {
  const { lang } = useI18n();
  const [photo, select] = useState('');
  const viewer = useRef<HTMLDialogElement>(null);
  if (!paths.length) return null;
  return (
    <>
      <div className={remove ? 'grid grid-cols-3 gap-2' : 'flex flex-wrap gap-2'}>
        {paths.map((path, i) => (
          <button
            type="button"
            key={path}
            className={remove ? 'aspect-square' : 'size-16'}
            onClick={() => {
              select(path);
              viewer.current?.showModal();
            }}
          >
            <img
              className="size-full rounded-xl object-cover"
              loading="lazy"
              src={logoUrl(path)}
              alt={d.samples[lang] + ' ' + (i + 1)}
            />
          </button>
        ))}
      </div>
      <dialog
        ref={viewer}
        aria-label={d.samples[lang]}
        onKeyDown={(e) => e.stopPropagation()}
        onClose={() => select('')}
        className="rounded-2xl p-3 backdrop:bg-forest-950/70"
      >
        {photo && (
          <img
            src={logoUrl(photo)}
            alt={d.samples[lang]}
            className="max-h-[68dvh] max-w-[84vw] rounded-xl object-contain"
          />
        )}
        <div className="flex justify-end mt-3 flex-wrap">
          {remove && (
            <button
              type="button"
              className="btn-ghost text-red-700"
              onClick={() => {
                if (window.confirm(d.remove[lang] + '?')) {
                  viewer.current?.close();
                  void remove(photo);
                }
              }}
            >
              <Trash2 size={16} />
              {d.remove[lang]}
            </button>
          )}
          <button type="button" className="btn-secondary" onClick={() => viewer.current?.close()}>
            <X size={16} />
            {d.close[lang]}
          </button>
        </div>
      </dialog>
    </>
  );
}
export function Portfolio({ user }: { user: string }) {
  const { lang, t } = useI18n();
  const { list, busy, error, retry, remove, add } = usePortfolio(supabase, user);
  const input = useRef<HTMLInputElement>(null);
  const [invalid, setInvalid] = useState(false);
  return (
    <section className="card p-5 space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h2 className="font-bold text-lg">
          {d.gallery[lang]}{' '}
          <span className="text-sm text-forest-500">
            {list.length}/{workLimit}
          </span>
        </h2>
        <input
          type="file"
          hidden
          accept="image/jpeg,image/png,image/webp"
          ref={input}
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (!file) return;
            setInvalid(!validImage(file));
            if (!validImage(file)) return;
            try {
              await add(await file.arrayBuffer(), file.type, crypto.randomUUID());
            } catch {
              setInvalid(true);
            }
          }}
        />
        <button
          disabled={busy || list.length >= workLimit}
          className="btn-secondary text-sm py-2 px-3"
          onClick={() => input.current?.click()}
        >
          <Plus size={17} />
          {d.add[lang]}
        </button>
      </div>
      <WorkStrip paths={list} remove={remove} />
      <p className="text-xs text-forest-600">{d.caption[lang]} JPG, PNG, WebP · 5 MB</p>
      {busy && <p role="status">{t('common.loading')}</p>}
      {invalid && <p role="alert">{t('image.invalid')}</p>}
      {error && (
        <p role="alert">
          {t('common.loadError')}{' '}
          <button onClick={retry} className="underline">
            {t('common.retry')}
          </button>
        </p>
      )}
    </section>
  );
}
