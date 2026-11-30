'use client';
// src/components/editor/TopToolbar.tsx

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Undo2,
  Redo2,
  Sun,
  Moon,
  Camera,
  Download,
  Upload,
  Keyboard,
  Check,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { useEditorStore } from '@/stores/useEditorStore';
import { t } from '@/lib/i18n';

export function TopToolbar() {
  const project = useEditorStore((s) => s.project);
  const autoSaveStatus = useEditorStore((s) => s.autoSaveStatus);
  const historyIndex = useEditorStore((s) => s.historyIndex);
  const historyLength = useEditorStore((s) => s.history.length);
  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);
  const renameProject = useEditorStore((s) => s.renameProject);
  const setDayNightMode = useEditorStore((s) => s.setDayNightMode);
  const updateLighting = useEditorStore((s) => s.updateLighting);
  const setShowExportPng = useEditorStore((s) => s.setShowExportPng);
  const setShowImportJson = useEditorStore((s) => s.setShowImportJson);
  const setShowShortcuts = useEditorStore((s) => s.setShowShortcuts);

  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(project?.name ?? '');

  if (!project) return null;

  const isNight = project.lighting.mode === 'night';
  const canUndo = historyIndex > 0;
  const canRedo = historyIndex < historyLength - 1;

  const handleCommitTitle = () => {
    setEditingTitle(false);
    if (titleDraft.trim() && titleDraft.trim() !== project.name) {
      renameProject(titleDraft);
    } else {
      setTitleDraft(project.name);
    }
  };

  const handleSaveJson = () => {
    const json = JSON.stringify(project, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeName = project.name.toLowerCase().replace(/[^a-z0-9-_]+/g, '-');
    a.href = url;
    a.download = `${safeName || 'rekaruang'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <header className="h-13 bg-white border-b border-zinc-200 px-3 flex items-center justify-between gap-3 shrink-0 select-none">
      {/* Left: Back + Title + Auto-save */}
      <div className="flex items-center gap-2.5 min-w-0">
        <Link
          href="/"
          className="p-2 rounded-lg text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 transition-colors"
          title={t('nav.home')}
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>

        <div className="flex items-center gap-2 min-w-0">
          {editingTitle ? (
            <input
              type="text"
              value={titleDraft}
              autoFocus
              maxLength={120}
              onChange={(e) => setTitleDraft(e.target.value)}
              onBlur={handleCommitTitle}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCommitTitle();
                if (e.key === 'Escape') {
                  setTitleDraft(project.name);
                  setEditingTitle(false);
                }
              }}
              className="px-2 py-1 text-sm font-semibold text-zinc-900 bg-zinc-50 border border-zinc-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500 w-48"
            />
          ) : (
            <button
              onClick={() => {
                setTitleDraft(project.name);
                setEditingTitle(true);
              }}
              className="text-sm font-semibold text-zinc-900 hover:bg-zinc-100 px-2 py-1 rounded-md truncate max-w-[200px] cursor-text"
              title="Klik untuk ubah judul proyek"
            >
              {project.name}
            </button>
          )}

          <span className="inline-flex items-center gap-1 text-xs text-zinc-500 shrink-0">
            {autoSaveStatus === 'saving' && (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-600" />
                <span>{t('editor.autoSave.saving')}</span>
              </>
            )}
            {(autoSaveStatus === 'saved' || autoSaveStatus === 'idle') && (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span>{t('editor.autoSave.saved')}</span>
              </>
            )}
            {autoSaveStatus === 'error' && (
              <>
                <AlertCircle className="w-3.5 h-3.5 text-red-600" />
                <span className="text-red-600">{t('editor.autoSave.error')}</span>
              </>
            )}
          </span>
        </div>

        <div className="h-5 w-px bg-zinc-200 mx-1" />

        {/* Undo / Redo */}
        <div className="flex items-center gap-1">
          <button
            onClick={undo}
            disabled={!canUndo}
            className="p-1.5 rounded-lg text-zinc-700 hover:bg-zinc-100 disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
            title={`${t('editor.toolbar.undo')} (Ctrl+Z)`}
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            onClick={redo}
            disabled={!canRedo}
            className="p-1.5 rounded-lg text-zinc-700 hover:bg-zinc-100 disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
            title={`${t('editor.toolbar.redo')} (Ctrl+Y)`}
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Center: Day / Night & Sun controls */}
      <div className="flex items-center gap-3 bg-zinc-50 border border-zinc-200 rounded-xl px-2.5 py-1">
        <div className="flex items-center rounded-lg bg-zinc-200/70 p-0.5">
          <button
            onClick={() => setDayNightMode('day')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              !isNight
                ? 'bg-white text-amber-700 shadow-xs'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            <Sun className="w-3.5 h-3.5" />
            {t('editor.toolbar.dayMode')}
          </button>
          <button
            onClick={() => setDayNightMode('night')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              isNight
                ? 'bg-zinc-900 text-amber-300 shadow-xs'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            <Moon className="w-3.5 h-3.5" />
            {t('editor.toolbar.nightMode')}
          </button>
        </div>

        {!isNight && (
          <div className="flex items-center gap-3 text-xs text-zinc-600">
            <label className="flex items-center gap-1.5">
              <span>Arah: {Math.round(project.lighting.sunAzimuthDeg)}°</span>
              <input
                type="range"
                min={0}
                max={360}
                step={5}
                value={project.lighting.sunAzimuthDeg}
                onChange={(e) =>
                  updateLighting({ sunAzimuthDeg: Number(e.target.value) })
                }
                className="w-20 accent-amber-600 cursor-pointer"
              />
            </label>
            <label className="flex items-center gap-1.5">
              <span>Sudut: {Math.round(project.lighting.sunElevationDeg)}°</span>
              <input
                type="range"
                min={15}
                max={75}
                step={1}
                value={project.lighting.sunElevationDeg}
                onChange={(e) =>
                  updateLighting({ sunElevationDeg: Number(e.target.value) })
                }
                className="w-20 accent-amber-600 cursor-pointer"
              />
            </label>
          </div>
        )}
      </div>

      {/* Right: Export / Import / Shortcuts */}
      <div className="flex items-center gap-1.5">
        <button
          onClick={() => setShowExportPng(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-medium transition-colors cursor-pointer"
        >
          <Camera className="w-3.5 h-3.5" />
          {t('editor.toolbar.exportPng')}
        </button>

        <button
          onClick={handleSaveJson}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 text-xs font-medium transition-colors cursor-pointer"
          title={t('editor.toolbar.saveJson')}
        >
          <Download className="w-3.5 h-3.5" />
          {t('editor.toolbar.saveJson')}
        </button>

        <button
          onClick={() => setShowImportJson(true)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 text-xs font-medium transition-colors cursor-pointer"
          title={t('editor.toolbar.importJson')}
        >
          <Upload className="w-3.5 h-3.5" />
          {t('editor.toolbar.importJson')}
        </button>

        <button
          onClick={() => setShowShortcuts(true)}
          className="p-2 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-600 transition-colors cursor-pointer"
          title={t('editor.toolbar.shortcuts')}
        >
          <Keyboard className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}
