'use client';
// src/components/hub/WorkspaceHubClient.tsx
// Workspace Hub (/) — starter templates, local project management,
// import/export .json, and double-confirmed delete-all-local-data.

import React, { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Plus,
  Upload,
  FolderOpen,
  Copy,
  Download,
  Trash2,
  Sparkles,
  Box,
  Sun,
  Moon,
  AlertTriangle,
  ExternalLink,
} from 'lucide-react';
import * as storage from '@/lib/storage/adapter';
import { STARTER_TEMPLATES } from '@/data/templates';
import { createNewProject } from '@/stores/useEditorStore';
import { DeviceGuard } from '@/components/guards/DeviceGuard';
import { ImportJsonModal } from '@/components/modals/ImportJsonModal';
import { t } from '@/lib/i18n';
import type { ProjectExportSchema } from '@/schemas/project.schema';

export function WorkspaceHubClient() {
  const router = useRouter();
  const [projects, setProjects] = useState<storage.ProjectSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [idbBlocked, setIdbBlocked] = useState(false);

  // Double confirmation for delete all local data
  const [deleteStep, setDeleteStep] = useState<0 | 1 | 2>(0);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  const refreshProjects = useCallback(async () => {
    const list = await storage.listProjects();
    setProjects(list);
    setIdbBlocked(storage.isIndexedDbBlocked());
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    storage.listProjects().then((list) => {
      if (!active) return;
      setProjects(list);
      setIdbBlocked(storage.isIndexedDbBlocked());
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleNewRoom = async () => {
    if (creating) return;
    setCreating(true);
    try {
      const id = await createNewProject('Ruang Kerja Baru');
      router.push(`/editor/${id}`);
    } finally {
      setCreating(false);
    }
  };

  const handleUseTemplate = async (tpl: ProjectExportSchema) => {
    if (creating) return;
    setCreating(true);
    try {
      const now = new Date().toISOString();
      const newProject: ProjectExportSchema = {
        ...tpl,
        id: crypto.randomUUID(),
        createdAt: now,
        updatedAt: now,
      };
      await storage.saveProject(newProject);
      router.push(`/editor/${newProject.id}`);
    } finally {
      setCreating(false);
    }
  };

  const handleDuplicate = async (p: storage.ProjectSummary) => {
    await storage.duplicateProject(p.id, `${p.name} (Salinan)`);
    await refreshProjects();
  };

  const handleExportJson = async (id: string) => {
    const proj = await storage.loadProject(id);
    if (!proj) return;
    const blob = new Blob([JSON.stringify(proj, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeName = proj.name.toLowerCase().replace(/[^a-z0-9-_]+/g, '-');
    a.href = url;
    a.download = `${safeName || 'rekaruang'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDelete = async (id: string) => {
    await storage.deleteProject(id);
    await refreshProjects();
  };

  const handleDeleteAllConfirm = async () => {
    if (deleteConfirmText.trim().toUpperCase() !== 'HAPUS') return;
    await storage.deleteAllProjects();
    setDeleteStep(0);
    setDeleteConfirmText('');
    await refreshProjects();
  };

  const formatDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  return (
    <DeviceGuard>
      <div className="min-h-screen bg-stone-50 text-zinc-900 flex flex-col">
        {/* IndexedDB Blocked Banner */}
        {idbBlocked && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-xs text-amber-900 flex items-center justify-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{t('toast.indexedDbBlocked')}</span>
          </div>
        )}

        {/* Header */}
        <header className="bg-white border-b border-zinc-200">
          <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-zinc-900 text-amber-400 flex items-center justify-center">
                <Box className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-base font-bold tracking-tight text-zinc-900">
                    {t('app.name')}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-600 text-[11px] font-mono">
                    v{t('app.version')}
                  </span>
                </div>
                <p className="text-xs text-zinc-500">{t('app.tagline')}</p>
              </div>
            </div>

            <div className="flex items-center gap-4 text-xs text-zinc-500">
              <span>{t('app.copyright')}</span>
              <a
                href="https://opensource.org/licenses/MIT"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-zinc-700 font-medium transition-colors"
              >
                {t('app.license')}
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-8 space-y-10">
          {/* Hero CTA */}
          <section className="bg-white border border-zinc-200 rounded-2xl p-7 flex items-center justify-between gap-6 shadow-xs">
            <div className="space-y-1.5 max-w-xl">
              <h1 className="text-2xl font-bold text-zinc-900 tracking-tight">
                {t('hub.title')}
              </h1>
              <p className="text-sm text-zinc-600 leading-relaxed">
                {t('hub.subtitle')} Semua ukuran akurat dalam sentimeter dan tersimpan langsung di browser Anda tanpa perlu akun.
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button
                onClick={() => setShowImport(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-zinc-300 bg-white hover:bg-zinc-50 text-zinc-800 text-sm font-medium transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                {t('hub.cta.importJson')}
              </button>
              <button
                onClick={handleNewRoom}
                disabled={creating}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-900 hover:bg-amber-600 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                {t('hub.cta.newRoom')}
              </button>
            </div>
          </section>

          {/* 3 Starter Templates */}
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-600" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-700">
                {t('hub.templates.title')}
              </h2>
            </div>

            <div className="grid grid-cols-3 gap-5">
              {STARTER_TEMPLATES.map((tpl) => {
                const isNight = tpl.lighting.mode === 'night';
                const dimsLabel =
                  tpl.room.presetType === 'rectangle'
                    ? `${(tpl.room.dimensions as { widthCm: number; depthCm: number }).widthCm}×${(tpl.room.dimensions as { widthCm: number; depthCm: number }).depthCm} cm`
                    : `Bentuk L ${(tpl.room.dimensions as { outerWidthCm: number; outerDepthCm: number }).outerWidthCm}×${(tpl.room.dimensions as { outerWidthCm: number; outerDepthCm: number }).outerDepthCm} cm`;

                return (
                  <div
                    key={tpl.id}
                    className="bg-white border border-zinc-200 rounded-2xl overflow-hidden flex flex-col hover:border-amber-400 transition-colors shadow-xs"
                  >
                    <div
                      className={`h-28 p-4 flex flex-col justify-between ${
                        isNight ? 'bg-zinc-900 text-zinc-100' : 'bg-stone-100 text-zinc-800'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-mono opacity-80">{dimsLabel}</span>
                        {isNight ? (
                          <Moon className="w-4 h-4 text-amber-300" />
                        ) : (
                          <Sun className="w-4 h-4 text-amber-600" />
                        )}
                      </div>
                      <p className="text-xs opacity-75">
                        {tpl.objects.length} aset parametrik siap pakai
                      </p>
                    </div>
                    <div className="p-4 flex items-center justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-semibold text-zinc-900">
                          {tpl.name}
                        </h3>
                        <p className="text-xs text-zinc-500 mt-0.5">
                          {isNight ? 'Mode Malam' : 'Mode Siang'}
                        </p>
                      </div>
                      <button
                        onClick={() => handleUseTemplate(tpl)}
                        disabled={creating}
                        className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-amber-600 text-white text-xs font-medium transition-colors cursor-pointer shrink-0"
                      >
                        Pakai
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Local Saved Projects */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-700">
                {t('hub.projects.title')} ({projects.length})
              </h2>
              {projects.length > 0 && (
                <button
                  onClick={() => setDeleteStep(1)}
                  className="inline-flex items-center gap-1.5 text-xs text-red-600 hover:text-red-700 font-medium cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {t('hub.deleteAll.button')}
                </button>
              )}
            </div>

            {loading ? (
              <div className="bg-white border border-zinc-200 rounded-2xl p-10 text-center text-sm text-zinc-500">
                Memuat daftar proyek...
              </div>
            ) : projects.length === 0 ? (
              <div className="bg-white border border-dashed border-zinc-300 rounded-2xl p-12 text-center space-y-3">
                <p className="text-sm text-zinc-600">{t('hub.projects.empty')}</p>
                <button
                  onClick={handleNewRoom}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-zinc-900 text-white text-xs font-medium cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {t('hub.cta.newRoom')}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-5">
                {projects.map((p) => (
                  <div
                    key={p.id}
                    className="bg-white border border-zinc-200 rounded-2xl overflow-hidden flex flex-col shadow-xs hover:border-zinc-300 transition-colors"
                  >
                    <div
                      onClick={() => router.push(`/editor/${p.id}`)}
                      className="h-36 bg-stone-100 flex items-center justify-center cursor-pointer overflow-hidden relative group"
                    >
                      {p.thumbnailBlob ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={p.thumbnailBlob}
                          alt={p.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Box className="w-8 h-8 text-zinc-300" />
                      )}
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/15 transition-colors flex items-center justify-center">
                        <span className="opacity-0 group-hover:opacity-100 px-3 py-1.5 rounded-lg bg-zinc-900/90 text-white text-xs font-medium transition-opacity inline-flex items-center gap-1.5">
                          <FolderOpen className="w-3.5 h-3.5" />
                          {t('hub.projects.open')}
                        </span>
                      </div>
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-semibold text-zinc-900 truncate">
                          {p.name}
                        </h3>
                        <p className="text-[11px] text-zinc-500 mt-0.5">
                          Diperbarui: {formatDate(p.updatedAt)}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-zinc-100">
                        <button
                          onClick={() => router.push(`/editor/${p.id}`)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-medium cursor-pointer"
                        >
                          <FolderOpen className="w-3.5 h-3.5" />
                          {t('hub.projects.open')}
                        </button>

                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleDuplicate(p)}
                            className="p-1.5 rounded-lg text-zinc-600 hover:bg-zinc-100 cursor-pointer"
                            title={t('hub.projects.duplicate')}
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleExportJson(p.id)}
                            className="p-1.5 rounded-lg text-zinc-600 hover:bg-zinc-100 cursor-pointer"
                            title={t('hub.projects.export')}
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(p.id)}
                            className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer"
                            title={t('hub.projects.delete')}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </main>

        {/* Import Modal */}
        <ImportJsonModal
          open={showImport}
          onClose={() => setShowImport(false)}
          onImported={(imported) => {
            setShowImport(false);
            router.push(`/editor/${imported.id}`);
          }}
        />

        {/* Double Confirmation Dialog for Delete All Local Data */}
        {deleteStep > 0 && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
              <div className="flex items-center gap-2.5 text-red-600">
                <AlertTriangle className="w-5 h-5" />
                <h3 className="text-sm font-semibold text-zinc-900">
                  {t('hub.deleteAll.button')}
                </h3>
              </div>

              {deleteStep === 1 ? (
                <>
                  <p className="text-xs text-zinc-600 leading-relaxed">
                    {t('hub.deleteAll.confirm1')} Semua proyek yang belum diekspor ke `.json` akan hilang permanen.
                  </p>
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => setDeleteStep(0)}
                      className="px-3.5 py-2 rounded-lg border border-zinc-200 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      onClick={() => setDeleteStep(2)}
                      className="px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-medium cursor-pointer"
                    >
                      Lanjutkan
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p className="text-xs text-zinc-600 leading-relaxed">
                    {t('hub.deleteAll.confirm2')}
                  </p>
                  <input
                    type="text"
                    value={deleteConfirmText}
                    onChange={(e) => setDeleteConfirmText(e.target.value)}
                    placeholder="Ketik HAPUS"
                    className="w-full px-3 py-2 text-xs border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => {
                        setDeleteStep(0);
                        setDeleteConfirmText('');
                      }}
                      className="px-3.5 py-2 rounded-lg border border-zinc-200 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      onClick={handleDeleteAllConfirm}
                      disabled={deleteConfirmText.trim().toUpperCase() !== 'HAPUS'}
                      className="px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-40 text-white text-xs font-medium cursor-pointer"
                    >
                      Hapus Permanen
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </DeviceGuard>
  );
}
