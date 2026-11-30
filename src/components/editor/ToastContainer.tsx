'use client';
// src/components/editor/ToastContainer.tsx

import React from 'react';
import { X, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { useEditorStore } from '@/stores/useEditorStore';
import { t } from '@/lib/i18n';

export function ToastContainer() {
  const toasts = useEditorStore((s) => s.toasts);
  const removeToast = useEditorStore((s) => s.removeToast);
  const showIndexedDbBanner = useEditorStore((s) => s.showIndexedDbBanner);

  return (
    <>
      {showIndexedDbBanner && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-xs text-amber-900 flex items-center justify-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>{t('toast.indexedDbBlocked')}</span>
        </div>
      )}

      {toasts.length > 0 && (
        <div className="fixed bottom-12 right-4 z-50 flex flex-col gap-2 max-w-sm pointer-events-none">
          {toasts.map((toast) => {
            const bg =
              toast.type === 'warning'
                ? 'bg-amber-950/95 border-amber-700 text-amber-50'
                : toast.type === 'error'
                ? 'bg-red-950/95 border-red-700 text-red-50'
                : toast.type === 'success'
                ? 'bg-emerald-950/95 border-emerald-700 text-emerald-50'
                : 'bg-zinc-900/95 border-zinc-700 text-zinc-50';

            const Icon =
              toast.type === 'warning' || toast.type === 'error'
                ? AlertTriangle
                : toast.type === 'success'
                ? CheckCircle2
                : Info;

            return (
              <div
                key={toast.id}
                className={`pointer-events-auto flex items-start gap-2.5 px-3.5 py-2.5 rounded-lg border shadow-lg text-xs ${bg}`}
              >
                <Icon className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="flex-1 leading-relaxed">{toast.message}</span>
                <button
                  onClick={() => removeToast(toast.id)}
                  className="opacity-70 hover:opacity-100 cursor-pointer"
                  aria-label="Tutup"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
