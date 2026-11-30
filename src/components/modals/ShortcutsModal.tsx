'use client';
// src/components/modals/ShortcutsModal.tsx

import React from 'react';
import { X, Keyboard } from 'lucide-react';
import { useEditorStore } from '@/stores/useEditorStore';
import { t } from '@/lib/i18n';

const MOUSE_SHORTCUTS = [
  { key: 'Klik Kiri + Seret (Kosong)', action: t('modal.shortcuts.orbit') },
  { key: 'Klik Kanan + Seret', action: t('modal.shortcuts.pan') },
  { key: 'Scroll Mouse', action: t('modal.shortcuts.zoom') },
  { key: 'Klik Kiri pada Objek', action: t('modal.shortcuts.select') },
  { key: 'Klik + Seret Objek', action: t('modal.shortcuts.drag') },
  { key: 'Tahan Shift saat Seret', action: 'Geser bebas tanpa snap 5 cm' },
];

const KEYBOARD_SHORTCUTS = [
  { key: 'R', action: 'Putar objek +15°' },
  { key: 'Shift + R', action: 'Putar objek +90°' },
  { key: 'Delete / Backspace', action: t('modal.shortcuts.delete') },
  { key: 'Ctrl / Cmd + D', action: t('modal.shortcuts.duplicate') },
  { key: 'Ctrl / Cmd + Z', action: t('modal.shortcuts.undo') },
  { key: 'Ctrl / Cmd + Y', action: t('modal.shortcuts.redo') },
  { key: 'Esc', action: t('modal.shortcuts.deselect') },
];

export function ShortcutsModal() {
  const showShortcuts = useEditorStore((s) => s.showShortcuts);
  const setShowShortcuts = useEditorStore((s) => s.setShowShortcuts);

  if (!showShortcuts) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-amber-600" />
            <h2 className="text-sm font-semibold text-zinc-900">
              {t('modal.shortcuts.title')}
            </h2>
          </div>
          <button
            onClick={() => setShowShortcuts(false)}
            className="p-1 text-zinc-400 hover:text-zinc-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 max-h-[75vh] overflow-y-auto text-xs">
          <div>
            <h3 className="font-semibold text-zinc-800 mb-2">
              {t('modal.shortcuts.mouse')}
            </h3>
            <div className="border border-zinc-200 rounded-xl divide-y divide-zinc-100">
              {MOUSE_SHORTCUTS.map((s) => (
                <div key={s.key} className="flex items-center justify-between px-3 py-2">
                  <span className="text-zinc-600">{s.action}</span>
                  <kbd className="px-2 py-0.5 rounded bg-zinc-100 border border-zinc-200 font-mono text-[11px] text-zinc-800">
                    {s.key}
                  </kbd>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="font-semibold text-zinc-800 mb-2">
              {t('modal.shortcuts.keyboard')}
            </h3>
            <div className="border border-zinc-200 rounded-xl divide-y divide-zinc-100">
              {KEYBOARD_SHORTCUTS.map((s) => (
                <div key={s.key} className="flex items-center justify-between px-3 py-2">
                  <span className="text-zinc-600">{s.action}</span>
                  <kbd className="px-2 py-0.5 rounded bg-zinc-100 border border-zinc-200 font-mono text-[11px] text-zinc-800">
                    {s.key}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="px-5 py-3 border-t border-zinc-200 bg-zinc-50 flex justify-end">
          <button
            onClick={() => setShowShortcuts(false)}
            className="px-4 py-1.5 rounded-lg bg-zinc-900 text-white text-xs font-medium cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
