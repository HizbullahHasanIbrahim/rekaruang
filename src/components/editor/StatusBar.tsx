'use client';
// src/components/editor/StatusBar.tsx

import React from 'react';
import { RotateCcw, Box, Layers, Activity } from 'lucide-react';
import { useEditorStore } from '@/stores/useEditorStore';
import { getAsset } from '@/data/catalog';
import { t } from '@/lib/i18n';

interface StatusBarProps {
  fps: number;
  showGrid: boolean;
  onToggleGrid: () => void;
}

export function StatusBar({ fps, showGrid, onToggleGrid }: StatusBarProps) {
  const project = useEditorStore((s) => s.project);
  const selectedObjectId = useEditorStore((s) => s.selectedObjectId);
  const resetCamera = useEditorStore((s) => s.resetCamera);

  if (!project) return null;

  const selectedObj = project.objects.find((o) => o.id === selectedObjectId);
  const asset = selectedObj ? getAsset(selectedObj.catalogAssetId) : null;

  let dimSummary = 'Tidak ada objek dipilih';
  if (selectedObj && asset) {
    const p = selectedObj.customParams;
    if (p.diagonalInch) {
      dimSummary = `${asset.name} — ${p.diagonalInch}"`;
    } else if (p.mainWidthCm && p.wingWidthCm) {
      dimSummary = `${asset.name} — ${p.mainWidthCm}×${p.wingWidthCm}×${p.heightCm} cm`;
    } else if (p.widthCm && p.depthCm && p.heightCm) {
      dimSummary = `${asset.name} — ${p.widthCm}×${p.depthCm}×${p.heightCm} cm`;
    } else if (p.widthCm && p.depthCm) {
      dimSummary = `${asset.name} — ${p.widthCm}×${p.depthCm} cm`;
    } else if (p.seatWidthCm) {
      dimSummary = `${asset.name} — ${p.seatWidthCm}×${p.totalHeightCm} cm`;
    } else if (p.heightCm) {
      dimSummary = `${asset.name} — T ${p.heightCm} cm`;
    } else if (p.size) {
      dimSummary = `${asset.name} — ${String(p.size).toUpperCase()}`;
    } else {
      dimSummary = asset.name;
    }
  }

  return (
    <footer className="h-8 bg-white border-t border-zinc-200 px-3 flex items-center justify-between text-xs text-zinc-600 shrink-0 select-none">
      <div className="flex items-center gap-4">
        <span className="inline-flex items-center gap-1.5 font-medium text-zinc-700">
          <Box className="w-3.5 h-3.5 text-amber-600" />
          {dimSummary}
        </span>
        <span className="text-zinc-400">|</span>
        <span className="inline-flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5" />
          {t('statusbar.objectCount')}: {project.objects.length}/150
        </span>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={onToggleGrid}
          className={`px-2 py-0.5 rounded text-xs cursor-pointer transition-colors ${
            showGrid ? 'bg-zinc-200 text-zinc-900 font-medium' : 'hover:bg-zinc-100 text-zinc-500'
          }`}
        >
          Grid: {showGrid ? 'Aktif' : 'Nonaktif'}
        </button>

        <button
          onClick={resetCamera}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded hover:bg-zinc-100 text-zinc-700 cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          {t('statusbar.resetCamera')}
        </button>

        <span className="inline-flex items-center gap-1 font-mono text-zinc-700 bg-zinc-100 px-2 py-0.5 rounded">
          <Activity className={`w-3 h-3 ${fps >= 30 ? 'text-emerald-600' : 'text-amber-600'}`} />
          {fps} {t('statusbar.fps')}
        </span>
      </div>
    </footer>
  );
}
