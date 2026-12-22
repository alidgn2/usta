import { type ReactNode, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '@/i18n/context';
import { copyUI } from '@/help/design';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  size?: 'sm' | 'md' | 'lg';
}

export function Modal({ open, onClose, title, children, size = 'md' }: ModalProps) {
  const { lang } = useI18n();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return;
    const original = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      dialog.close();
      document.body.style.overflow = original;
    };
  }, [open]);

  if (!open) return null;

  const width = size === 'sm' ? 'max-w-md' : size === 'lg' ? 'max-w-3xl' : 'max-w-xl';

  return createPortal(
    <dialog ref={ref} aria-label={title} onCancel={e => { e.preventDefault(); onClose(); }}
      className="fixed inset-0 m-0 p-0 h-dvh w-full max-w-none max-h-none bg-transparent text-forest-900 backdrop:bg-transparent open:flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-forest-950/40 backdrop-blur-sm animate-fade-in" onClick={onClose} />
      <div className={`relative w-full ${width} bg-white rounded-t-2xl sm:rounded-2xl shadow-xl max-h-[92vh] overflow-y-auto animate-slide-up`}>
        {title && (
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-forest-100 bg-white/95 backdrop-blur px-5 py-4 rounded-t-2xl">
            <h3 className="text-lg font-bold text-forest-900 min-w-0 break-words">{title}</h3>
            <button type="button" aria-label={copyUI.close[lang]} onClick={onClose} className="grid place-items-center size-11 shrink-0 rounded-lg text-forest-600 hover:bg-forest-50 hover:text-forest-700 transition-colors">
              <X size={20} />
            </button>
          </div>
        )}
        <div className="p-5 [overflow-wrap:anywhere]">{children}</div>
      </div>
    </dialog>, document.body
  );
}
