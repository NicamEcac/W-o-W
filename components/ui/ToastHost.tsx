import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { TOAST_EVENT, ToastType } from '@/lib/toast';
import { cn } from '@/lib/utils';

const STYLE: Record<ToastType, { icon: typeof Info; box: string; iconCls: string }> = {
  success: { icon: CheckCircle2, box: 'border-emerald-500/60 bg-[#071a12]', iconCls: 'text-emerald-400' },
  error: { icon: AlertTriangle, box: 'border-[#E63946] bg-[#1f0709]', iconCls: 'text-[#E63946]' },
  info: { icon: Info, box: 'border-white/25 bg-[#141414]', iconCls: 'text-white' },
};

/** Shows the latest pop-up message at the top of the screen. */
export const ToastHost: React.FC = () => {
  const [toast, setToast] = useState<{ type: ToastType; message: string; key: number } | null>(null);
  const counter = useRef(0);

  useEffect(() => {
    const onToast = (e: Event) => {
      const { type, message } = (e as CustomEvent<{ type: ToastType; message: string }>).detail;
      counter.current += 1;
      setToast({ type, message, key: counter.current });
    };
    window.addEventListener(TOAST_EVENT, onToast);
    return () => window.removeEventListener(TOAST_EVENT, onToast);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), toast.type === 'error' ? 15_000 : 8_000);
    return () => clearTimeout(timer);
  }, [toast]);

  const style = STYLE[toast?.type || 'info'];
  const Icon = style.icon;

  return createPortal(
    <div
      aria-live="assertive"
      className="fixed top-4 inset-x-4 z-[200] flex justify-center pointer-events-none"
    >
      {toast && (
        <div
          key={toast.key}
          id="app-toast"
          role={toast.type === 'error' ? 'alert' : 'status'}
          className={cn(
            'pointer-events-auto w-full max-w-lg flex items-start gap-3 p-4 border-2 rounded-xl text-white shadow-[0_20px_60px_rgba(0,0,0,0.9)]',
            style.box
          )}
        >
          <Icon className={cn('w-5 h-5 shrink-0 mt-0.5', style.iconCls)} />
          <p className="flex-1 min-w-0 text-sm font-semibold leading-relaxed break-words">{toast.message}</p>
          <button
            type="button"
            aria-label="Close message"
            onClick={() => setToast(null)}
            className="shrink-0 p-1 text-white/60 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>,
    document.body
  );
};
