import { type ReactNode } from 'react';

export type Toast = { id: string; message: string; type: 'success' | 'error' | 'info' };

export function ToastContainer({ toasts, onDismiss }: { toasts: Toast[]; onDismiss: (id: string) => void }) {
  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[60] flex flex-col gap-2 w-full max-w-sm px-4">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`rounded-lg px-4 py-3 shadow-lg text-sm font-medium animate-slide-up flex items-center justify-between gap-3 ${
            t.type === 'success' ? 'bg-forest-600 text-white' : t.type === 'error' ? 'bg-red-600 text-white' : 'bg-forest-900 text-white'
          }`}
          onClick={() => onDismiss(t.id)}
        >
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ icon, title, description, action }: { icon?: ReactNode; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-16 px-4">
      {icon && <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-forest-50 text-forest-400">{icon}</div>}
      <h3 className="text-lg font-semibold text-forest-800">{title}</h3>
      {description && <p className="mt-1 text-sm text-forest-500 max-w-sm">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
