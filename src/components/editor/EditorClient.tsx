'use client';
// src/components/editor/EditorClient.tsx
// Full 3D Editor shell — loads SceneCanvas dynamically with ssr: false,
// handles project hydration, keyboard shortcuts, modals, and device guard.

import React, { useEffect, useState, useRef, useCallback } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import * as storage from '@/lib/storage/adapter';
import { STARTER_TEMPLATES } from '@/data/templates';
import { useEditorStore } from '@/stores/useEditorStore';
import { DeviceGuard } from '@/components/guards/DeviceGuard';
import { TopToolbar } from './TopToolbar';
import { LeftPanel } from './LeftPanel';
import { RightInspector } from './RightInspector';
import { StatusBar } from './StatusBar';
import { ToastContainer } from './ToastContainer';
import { ExportPngModal } from '@/components/modals/ExportPngModal';
import { ImportJsonModal } from '@/components/modals/ImportJsonModal';
import { ShortcutsModal } from '@/components/modals/ShortcutsModal';
import { t } from '@/lib/i18n';
import type { PngExporterFn } from './SceneCanvas';

const SceneCanvas = dynamic(() => import('./SceneCanvas'), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center w-full h-full bg-zinc-100 text-zinc-500 text-sm">
      Memuat kanvas 3D...
    </div>
  ),
});

interface EditorClientProps {
  projectId: string;
}

export function EditorClient({ projectId }: EditorClientProps) {
  const router = useRouter();
  const project = useEditorStore((s) => s.project);
  const loadProject = useEditorStore((s) => s.loadProject);
  const setIndexedDbBanner = useEditorStore((s) => s.setIndexedDbBanner);
  const showImportJson = useEditorStore((s) => s.showImportJson);
  const setShowImportJson = useEditorStore((s) => s.setShowImportJson);
  const addToast = useEditorStore((s) => s.addToast);

  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [fps, setFps] = useState(60);
  const [showGrid, setShowGrid] = useState(true);
  const exporterRef = useRef<PngExporterFn | null>(null);

  const handleRegisterExporter = useCallback((fn: PngExporterFn | null) => {
    exporterRef.current = fn;
  }, []);

  // Load project on mount
  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setNotFound(false);

      // Check if it's a starter template URL
      const tpl = STARTER_TEMPLATES.find((item) => item.id === projectId);
      if (tpl) {
        const now = new Date().toISOString();
        const cloned = {
          ...tpl,
          id: crypto.randomUUID(),
          createdAt: now,
          updatedAt: now,
        };
        await storage.saveProject(cloned);
        if (active) {
          loadProject(cloned);
          setIndexedDbBanner(storage.isIndexedDbBlocked());
          router.replace(`/editor/${cloned.id}`);
          setLoading(false);
        }
        return;
      }

      const loaded = await storage.loadProject(projectId);
      if (!active) return;
      if (!loaded) {
        setNotFound(true);
      } else {
        loadProject(loaded);
        setIndexedDbBanner(storage.isIndexedDbBlocked());
      }
      setLoading(false);
    })();

    return () => {
      active = false;
    };
  }, [projectId, loadProject, setIndexedDbBanner, router]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }

      const state = useEditorStore.getState();
      const mod = e.metaKey || e.ctrlKey;

      // Undo: Ctrl/Cmd + Z
      if (mod && !e.shiftKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        state.undo();
        return;
      }
      // Redo: Ctrl/Cmd + Y or Ctrl/Cmd + Shift + Z
      if ((mod && e.key.toLowerCase() === 'y') || (mod && e.shiftKey && e.key.toLowerCase() === 'z')) {
        e.preventDefault();
        state.redo();
        return;
      }
      // Duplicate: Ctrl/Cmd + D
      if (mod && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        if (state.selectedObjectId) state.duplicateObject(state.selectedObjectId);
        return;
      }
      // Deselect: Esc
      if (e.key === 'Escape') {
        state.selectObject(null);
        return;
      }
      // Delete / Backspace
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (state.selectedObjectId) {
          e.preventDefault();
          state.deleteObject(state.selectedObjectId);
        }
        return;
      }
      // Rotate: R (15°) or Shift+R (90°)
      if (e.key.toLowerCase() === 'r' && !mod) {
        if (state.selectedObjectId) {
          e.preventDefault();
          state.rotateObject(state.selectedObjectId, e.shiftKey ? 90 : 15);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (loading) {
    return (
      <DeviceGuard requireWebGL2>
        <div className="flex items-center justify-center h-screen bg-zinc-50 text-zinc-500 text-sm">
          Memuat proyek ruang kerja...
        </div>
      </DeviceGuard>
    );
  }

  if (notFound || !project) {
    return (
      <DeviceGuard requireWebGL2>
        <div className="flex flex-col items-center justify-center h-screen bg-zinc-50 px-6 text-center">
          <h1 className="text-lg font-semibold text-zinc-900 mb-2">
            Proyek tidak ditemukan
          </h1>
          <p className="text-sm text-zinc-500 mb-6">
            Proyek mungkin sudah dihapus dari penyimpanan lokal Anda.
          </p>
          <Link
            href="/"
            className="px-4 py-2 rounded-lg bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </DeviceGuard>
    );
  }

  return (
    <DeviceGuard requireWebGL2>
      <div className="h-screen w-screen overflow-hidden flex flex-col bg-zinc-100">
        <ToastContainer />
        <TopToolbar />

        <div className="flex-1 flex min-h-0 overflow-hidden">
          <LeftPanel />

          <main className="flex-1 relative min-w-0 bg-zinc-200">
            <SceneCanvas
              showGrid={showGrid}
              onFpsChange={setFps}
              onRegisterExporter={handleRegisterExporter}
            />
          </main>

          <RightInspector />
        </div>

        <StatusBar
          fps={fps}
          showGrid={showGrid}
          onToggleGrid={() => setShowGrid((v) => !v)}
        />

        <ExportPngModal getExporter={() => exporterRef.current} />
        <ImportJsonModal
          open={showImportJson}
          onClose={() => setShowImportJson(false)}
          onImported={(imported) => {
            setShowImportJson(false);
            loadProject(imported);
            addToast(t('toast.importSuccess'), 'success');
            router.push(`/editor/${imported.id}`);
          }}
        />
        <ShortcutsModal />
      </div>
    </DeviceGuard>
  );
}
