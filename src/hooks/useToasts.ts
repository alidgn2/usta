import { createContext, useContext } from 'react';
import type { Toast } from '@/components/Feedback';

interface ToastContextValue {
  toast: (message: string, type?: Toast['type']) => void;
}

export const ToastContext = createContext<ToastContextValue | null>(null);

export function useToasts(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToasts must be used within ToastProvider');
  return ctx;
}
