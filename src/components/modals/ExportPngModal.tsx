'use client';
// src/components/modals/ExportPngModal.tsx

import React, { useState } from 'react';
import { X, Camera, Download } from 'lucide-react';
import { useEditorStore } from '@/stores/useEditorStore';
import { t } from '@/lib/i18n';
import type { PngExporterFn } from '@/components/editor/SceneCanvas';

interface ExportPngModalProps {
  getExporter: () => PngExporterFn | null;
}

export function ExportPngModal({ getExporter }: ExportPngModalProps) {
  const showExportPng = useEditorStore((s) => s.showExportPng);
  const setShowExportPng = useEditorStore((s) => s.setShowExportPng);
  const project = useEditorStore((s) => s.project);
  const addToast = useEditorStore((s) => s.addToast);

  const [resolution, setResolution] = useState<'1080p' | '2k'>('1080p');
  const [includeGrid, setIncludeGrid] = useState(false);

  if (!showExportPng || !project) return null;

  const handleExport = () => {
    const exporter = getExporter();
    if (!exporter) {
      addToast('Kanvas 3D belum siap.', 'error');
      return;
    }

    const [w, h] = resolution === '2k' ? [2560, 1440] : [1920, 1080];
    const dataUrl = exporter(w, h, includeGrid);
    if (!dataUrl) {
      addToast('Gagal merender gambar PNG.', 'error');
      return;
    }

    const a = document.createElement('a');
    const safeName = project.name.toLowerCase().replace(/[^a-z0-9-_]+/g, '-');
    a.href = dataUrl;
    a.download = `${safeName || 'rekaruang'}-${resolution}.png`;
    a.click();

    addToast(t('toast.exportSuccess'), 'success');
    setShowExportPng(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Camera className="w-4 h-4 text-amber-600" />
            <h2 className="text-sm font-semibold text-zinc-900">
              {t('modal.exportPng.title')}
            </h2>
          </div>
          <button
            onClick={() => setShowExportPng(false)}
            className="p-1 text-zinc-400 hover:text-zinc-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-2">
              {t('modal.exportPng.resolution')}
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={() => setResolution('1080p')}
                className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                  resolution === '1080p'
                    ? 'border-amber-600 bg-amber-50'
                    : 'border-zinc-200 hover:bg-zinc-50'
                }`}
              >
                <p className="text-xs font-semibold text-zinc-900">1080p (Full HD)</p>
                <p className="text-[11px] text-zinc-500 mt-0.5">1920 × 1080 px</p>
              </button>
              <button
                onClick={() => setResolution('2k')}
                className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                  resolution === '2k'
                    ? 'border-amber-600 bg-amber-50'
                    : 'border-zinc-200 hover:bg-zinc-50'
                }`}
              >
                <p className="text-xs font-semibold text-zinc-900">2K (QHD)</p>
                <p className="text-[11px] text-zinc-500 mt-0.5">2560 × 1440 px</p>
              </button>
            </div>
          </div>

          <label className="flex items-center justify-between p-3 rounded-xl border border-zinc-200 bg-zinc-50 text-xs cursor-pointer">
            <span className="font-medium text-zinc-800">
              {t('modal.exportPng.showGrid')}
            </span>
            <input
              type="checkbox"
              checked={includeGrid}
              onChange={(e) => setIncludeGrid(e.target.checked)}
              className="w-4 h-4 accent-amber-600 cursor-pointer"
            />
          </label>

          <p className="text-[11px] text-zinc-500">
            Render bersih otomatis menyembunyikan gizmo seleksi dan antarmuka editor.
          </p>
        </div>

        <div className="px-5 py-3.5 border-t border-zinc-200 bg-zinc-50 flex justify-end gap-2">
          <button
            onClick={() => setShowExportPng(false)}
            className="px-3.5 py-2 rounded-lg border border-zinc-200 bg-white text-xs font-medium text-zinc-700 hover:bg-zinc-100 cursor-pointer"
          >
            {t('modal.exportPng.cancel')}
          </button>
          <button
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-medium cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {t('modal.exportPng.export')}
          </button>
        </div>
      </div>
    </div>
  );
}
