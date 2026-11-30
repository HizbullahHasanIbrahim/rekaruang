'use client';
// src/components/modals/ImportJsonModal.tsx

import React, { useState, useRef } from 'react';
import { X, Upload, FileJson, AlertCircle, CheckCircle2 } from 'lucide-react';
import { validateProjectJson, type ProjectExportSchema } from '@/schemas/project.schema';
import { importFromJson } from '@/stores/useEditorStore';
import { t } from '@/lib/i18n';

interface ImportJsonModalProps {
  open: boolean;
  onClose: () => void;
  onImported: (project: ProjectExportSchema) => void;
}

export function ImportJsonModal({ open, onClose, onImported }: ImportJsonModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [draggingOver, setDraggingOver] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [parsedProject, setParsedProject] = useState<ProjectExportSchema | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [importing, setImporting] = useState(false);

  if (!open) return null;

  const reset = () => {
    setFileName(null);
    setParsedProject(null);
    setErrors([]);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const processFile = async (file: File) => {
    setFileName(file.name);
    setParsedProject(null);
    setErrors([]);

    if (file.size > 5 * 1024 * 1024) {
      setErrors([t('modal.importJson.error.tooLarge')]);
      return;
    }

    try {
      const text = await file.text();
      // Raw prototype-pollution guard before JSON.parse
      if (
        text.includes('"__proto__"') ||
        text.includes('"constructor"') ||
        text.includes('"prototype"')
      ) {
        setErrors([t('modal.importJson.error.dangerousProperty')]);
        return;
      }

      const raw = JSON.parse(text);
      const res = validateProjectJson(raw, file.size);
      if (!res.success) {
        setErrors(res.errors);
      } else {
        setParsedProject(res.data);
      }
    } catch {
      setErrors(['File bukan format JSON yang valid.']);
    }
  };

  const handleConfirmImport = async () => {
    if (!parsedProject) return;
    setImporting(true);
    try {
      const res = await importFromJson(parsedProject);
      if (res.success) {
        reset();
        onImported(res.project);
      } else {
        setErrors(res.errors);
      }
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Upload className="w-4 h-4 text-amber-600" />
            <h2 className="text-sm font-semibold text-zinc-900">
              {t('modal.importJson.title')}
            </h2>
          </div>
          <button
            onClick={handleClose}
            className="p-1 text-zinc-400 hover:text-zinc-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDraggingOver(true);
            }}
            onDragLeave={() => setDraggingOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDraggingOver(false);
              const file = e.dataTransfer.files?.[0];
              if (file) processFile(file);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${
              draggingOver
                ? 'border-amber-500 bg-amber-50'
                : 'border-zinc-300 hover:border-zinc-400 bg-zinc-50'
            }`}
          >
            <FileJson className="w-8 h-8 text-zinc-400 mx-auto mb-2" />
            <p className="text-xs font-medium text-zinc-700">
              {fileName ?? t('modal.importJson.dropzone')}
            </p>
            <p className="text-[11px] text-zinc-400 mt-1">
              Maks. 5 MB • Skema 1.0.0 • Maks. 150 objek & 20 bukaan
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) processFile(file);
              }}
            />
          </div>

          {/* Valid summary */}
          {parsedProject && (
            <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/70 space-y-2 text-xs">
              <div className="flex items-center gap-2 font-semibold text-emerald-900">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                {t('modal.importJson.summary')}
              </div>
              <div className="grid grid-cols-2 gap-y-1 text-emerald-800">
                <span className="text-emerald-700">Nama Proyek:</span>
                <span className="font-medium truncate">{parsedProject.name}</span>
                <span className="text-emerald-700">{t('modal.importJson.schemaVersion')}:</span>
                <span className="font-mono">{parsedProject.schemaVersion}</span>
                <span className="text-emerald-700">{t('modal.importJson.objectCount')}:</span>
                <span>{parsedProject.objects.length} objek</span>
                <span className="text-emerald-700">Bukaan:</span>
                <span>{parsedProject.room.openings.length} bukaan</span>
              </div>
            </div>
          )}

          {/* Validation errors */}
          {errors.length > 0 && (
            <div className="p-4 rounded-xl border border-red-200 bg-red-50 space-y-1.5 text-xs">
              <div className="flex items-center gap-2 font-semibold text-red-900">
                <AlertCircle className="w-4 h-4 text-red-600" />
                {t('modal.importJson.errors')}
              </div>
              <ul className="list-disc pl-5 space-y-1 text-red-800 max-h-36 overflow-y-auto">
                {errors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-zinc-200 bg-zinc-50 flex justify-end gap-2">
          <button
            onClick={handleClose}
            className="px-3.5 py-2 rounded-lg border border-zinc-200 bg-white text-xs font-medium text-zinc-700 hover:bg-zinc-100 cursor-pointer"
          >
            {t('modal.importJson.cancel')}
          </button>
          <button
            onClick={handleConfirmImport}
            disabled={!parsedProject || importing}
            className="px-4 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 disabled:pointer-events-none text-white text-xs font-medium cursor-pointer"
          >
            {importing ? 'Mengimpor...' : t('modal.importJson.import')}
          </button>
        </div>
      </div>
    </div>
  );
}
