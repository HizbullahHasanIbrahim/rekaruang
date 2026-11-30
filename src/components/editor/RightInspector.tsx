'use client';
// src/components/editor/RightInspector.tsx

import React from 'react';
import {
  RotateCw,
  Copy,
  Trash2,
  Sliders,
  Lightbulb,
  Monitor,
  Palette,
  Link2,
} from 'lucide-react';
import { useEditorStore } from '@/stores/useEditorStore';
import { getAsset } from '@/data/catalog';
import { MATERIALS } from '@/data/materials';
import { LIGHT_COLORS } from '@/lib/constants';
import { t } from '@/lib/i18n';

const SLOT_LABELS: Record<string, string> = {
  top: 'Permukaan Meja',
  legs: 'Kaki Meja',
  seat: 'Dudukan',
  backrest: 'Sandaran',
  frame: 'Rangka',
  bezel: 'Bezel',
  stand: 'Stand',
  chassis: 'Casing',
  body: 'Bodi',
  accent: 'Aksen',
  front: 'Muka Laci',
  shelves: 'Papan Rak',
  board: 'Papan',
  shade: 'Kap Lampu',
  base: 'Alas Lampu',
  pole: 'Tiang Lampu',
};

const SLOT_CATEGORIES: Record<string, string[]> = {
  top: ['wood', 'solid'],
  legs: ['metal', 'solid', 'wood'],
  seat: ['fabric', 'solid'],
  backrest: ['fabric', 'solid'],
  frame: ['metal', 'wood', 'solid'],
  bezel: ['solid', 'metal'],
  stand: ['metal', 'solid'],
  chassis: ['metal', 'solid'],
  body: ['solid', 'metal', 'wood'],
  accent: ['metal', 'solid'],
  front: ['wood', 'solid'],
  shelves: ['wood', 'solid'],
  board: ['wood', 'solid'],
  shade: ['solid', 'fabric'],
  base: ['metal', 'solid'],
  pole: ['metal', 'solid'],
};

export function RightInspector() {
  const project = useEditorStore((s) => s.project);
  const selectedObjectId = useEditorStore((s) => s.selectedObjectId);
  const updateObjectParams = useEditorStore((s) => s.updateObjectParams);
  const updateObjectMaterials = useEditorStore((s) => s.updateObjectMaterials);
  const updateObjectLightState = useEditorStore((s) => s.updateObjectLightState);
  const rotateObject = useEditorStore((s) => s.rotateObject);
  const duplicateObject = useEditorStore((s) => s.duplicateObject);
  const deleteObject = useEditorStore((s) => s.deleteObject);

  if (!project) return null;

  const obj = project.objects.find((o) => o.id === selectedObjectId);
  const asset = obj ? getAsset(obj.catalogAssetId) : null;

  if (!obj || !asset) {
    return (
      <aside className="w-76 bg-white border-l border-zinc-200 p-5 flex flex-col items-center justify-center text-center shrink-0 select-none">
        <div className="w-10 h-10 rounded-xl bg-zinc-100 text-zinc-400 flex items-center justify-center mb-3">
          <Sliders className="w-5 h-5" />
        </div>
        <p className="text-xs font-medium text-zinc-600">{t('inspector.empty')}</p>
        <p className="text-[11px] text-zinc-400 mt-1">
          Klik objek di kanvas 3D untuk mengedit ukuran, material, dan rotasi.
        </p>
      </aside>
    );
  }

  const parentDesk = obj.parentObjectId
    ? project.objects.find((o) => o.id === obj.parentObjectId)
    : null;

  // Parametric fields excluding material slots and light fields handled below
  const dimParams = asset.params.filter(
    (p) =>
      !p.key.endsWith('Material') &&
      p.key !== 'lightOn' &&
      p.key !== 'intensity' &&
      p.key !== 'colorPreset' &&
      p.key !== 'screenOn' &&
      p.key !== 'screenBrightness' &&
      p.key !== 'glowOn' &&
      p.key !== 'glowIntensity'
  );

  const hasScreen =
    asset.id === 'monitor_flat' ||
    asset.id === 'monitor_ultra' ||
    asset.id === 'laptop_stand';

  return (
    <aside className="w-76 bg-white border-l border-zinc-200 flex flex-col shrink-0 overflow-hidden select-none">
      {/* Header */}
      <div className="px-4 py-3 border-b border-zinc-200 bg-zinc-50 shrink-0">
        <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
          {t('inspector.title')}
        </h2>
        <p className="text-sm font-semibold text-zinc-900 mt-0.5 truncate">
          {asset.name}
        </p>
        {parentDesk && (
          <div className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[11px] font-medium">
            <Link2 className="w-3 h-3" />
            Terikat di atas meja
          </div>
        )}
      </div>

      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {/* Position & Rotation */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-600">
            <span>Posisi (cm)</span>
            <span className="font-mono text-zinc-800">
              X:{Math.round(obj.positionX)} Z:{Math.round(obj.positionZ)} • {Math.round(obj.rotationYDeg)}°
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              onClick={() => rotateObject(obj.id, 15)}
              className="inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg border border-zinc-200 hover:bg-zinc-50 text-xs font-medium text-zinc-700 cursor-pointer"
            >
              <RotateCw className="w-3.5 h-3.5" />
              {t('inspector.rotateSnap15')}
            </button>
            <button
              onClick={() => rotateObject(obj.id, 90)}
              className="inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg border border-zinc-200 hover:bg-zinc-50 text-xs font-medium text-zinc-700 cursor-pointer"
            >
              <RotateCw className="w-3.5 h-3.5" />
              {t('inspector.rotateSnap90')}
            </button>
          </div>
        </div>

        {/* Dimensions */}
        {dimParams.length > 0 && (
          <div className="pt-3 border-t border-zinc-100 space-y-3">
            <h3 className="text-xs font-semibold text-zinc-800 flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-amber-600" />
              {t('inspector.dimensions')}
            </h3>
            {dimParams.map((p) => {
              const val = obj.customParams[p.key] ?? p.default;
              if (p.type === 'number') {
                const numVal = Number(val);
                return (
                  <div key={p.key}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-zinc-600">{p.label}</span>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min={p.min}
                          max={p.max}
                          step={p.step ?? 1}
                          value={numVal}
                          onChange={(e) => {
                            const raw = Number(e.target.value);
                            if (Number.isFinite(raw)) {
                              const clamped = Math.max(
                                p.min ?? -9999,
                                Math.min(p.max ?? 9999, raw)
                              );
                              updateObjectParams(obj.id, { [p.key]: clamped });
                            }
                          }}
                          className="w-16 px-1.5 py-0.5 text-right font-mono text-xs border border-zinc-200 rounded bg-zinc-50"
                        />
                        {p.unit && <span className="text-zinc-500 text-[11px]">{p.unit}</span>}
                      </div>
                    </div>
                    <input
                      type="range"
                      min={p.min}
                      max={p.max}
                      step={p.step ?? 1}
                      value={numVal}
                      onChange={(e) =>
                        updateObjectParams(obj.id, { [p.key]: Number(e.target.value) })
                      }
                      className="w-full accent-amber-600 cursor-pointer"
                    />
                  </div>
                );
              }
              if (p.type === 'select' && p.options) {
                return (
                  <div key={p.key}>
                    <label className="block text-xs text-zinc-600 mb-1">{p.label}</label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {p.options.map((opt) => (
                        <button
                          key={opt.value}
                          onClick={() => updateObjectParams(obj.id, { [p.key]: opt.value })}
                          className={`py-1.5 px-2 rounded-lg border text-xs font-medium cursor-pointer ${
                            String(val) === opt.value
                              ? 'border-amber-600 bg-amber-50 text-amber-900'
                              : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              }
              return null;
            })}
          </div>
        )}

        {/* Screen Emissive Controls */}
        {hasScreen && (
          <div className="pt-3 border-t border-zinc-100 space-y-2.5">
            <h3 className="text-xs font-semibold text-zinc-800 flex items-center gap-1.5">
              <Monitor className="w-3.5 h-3.5 text-amber-600" />
              Layar
            </h3>
            <label className="flex items-center justify-between text-xs cursor-pointer">
              <span className="text-zinc-700">{t('inspector.screen.toggle')}</span>
              <input
                type="checkbox"
                checked={Boolean(obj.customParams.screenOn ?? true)}
                onChange={(e) =>
                  updateObjectParams(obj.id, { screenOn: e.target.checked })
                }
                className="w-4 h-4 accent-amber-600 cursor-pointer"
              />
            </label>
            {Boolean(obj.customParams.screenOn ?? true) && (
              <div>
                <div className="flex justify-between text-xs text-zinc-600 mb-1">
                  <span>{t('inspector.screen.brightness')}</span>
                  <span className="font-mono">
                    {Math.round(Number(obj.customParams.screenBrightness ?? 0.5) * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={Number(obj.customParams.screenBrightness ?? 0.5)}
                  onChange={(e) =>
                    updateObjectParams(obj.id, {
                      screenBrightness: Number(e.target.value),
                    })
                  }
                  className="w-full accent-amber-600 cursor-pointer"
                />
              </div>
            )}
          </div>
        )}

        {/* Light Controls (Lamp Desk, Lamp Floor, PC Tower) */}
        {asset.supportsLightSource && obj.lightState && (
          <div className="pt-3 border-t border-zinc-100 space-y-2.5">
            <h3 className="text-xs font-semibold text-zinc-800 flex items-center gap-1.5">
              <Lightbulb className="w-3.5 h-3.5 text-amber-600" />
              {t('inspector.lighting')}
            </h3>
            <label className="flex items-center justify-between text-xs cursor-pointer">
              <span className="text-zinc-700">{t('inspector.light.toggle')}</span>
              <input
                type="checkbox"
                checked={obj.lightState.on}
                onChange={(e) => {
                  const on = e.target.checked;
                  updateObjectLightState(obj.id, { on });
                  if (asset.id === 'pc_tower') {
                    updateObjectParams(obj.id, { glowOn: on });
                  }
                }}
                className="w-4 h-4 accent-amber-600 cursor-pointer"
              />
            </label>

            <div>
              <div className="flex justify-between text-xs text-zinc-600 mb-1">
                <span>{t('inspector.light.intensity')}</span>
                <span className="font-mono">{Math.round(obj.lightState.intensity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={obj.lightState.intensity}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  updateObjectLightState(obj.id, { intensity: val });
                  if (asset.id === 'pc_tower') {
                    updateObjectParams(obj.id, { glowIntensity: val });
                  }
                }}
                className="w-full accent-amber-600 cursor-pointer"
              />
            </div>

            {asset.id !== 'pc_tower' && (
              <div className="grid grid-cols-3 gap-1.5">
                {(['warm', 'neutral', 'cool'] as const).map((preset) => {
                  const hex = LIGHT_COLORS[preset];
                  const active =
                    String(obj.customParams.colorPreset ?? 'warm') === preset;
                  const label =
                    preset === 'warm'
                      ? t('inspector.light.color.warm')
                      : preset === 'neutral'
                      ? t('inspector.light.color.neutral')
                      : t('inspector.light.color.cool');
                  return (
                    <button
                      key={preset}
                      onClick={() => {
                        updateObjectParams(obj.id, { colorPreset: preset });
                        updateObjectLightState(obj.id, { colorHex: hex });
                      }}
                      className={`py-1.5 px-2 rounded-lg border text-[11px] font-medium flex items-center justify-center gap-1 cursor-pointer ${
                        active
                          ? 'border-amber-600 bg-amber-50 text-amber-900'
                          : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-zinc-300"
                        style={{ backgroundColor: hex }}
                      />
                      {label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Materials per slot */}
        <div className="pt-3 border-t border-zinc-100 space-y-3">
          <h3 className="text-xs font-semibold text-zinc-800 flex items-center gap-1.5">
            <Palette className="w-3.5 h-3.5 text-amber-600" />
            {t('inspector.materials')}
          </h3>
          {asset.slots.map((slot) => {
            const allowedCats = SLOT_CATEGORIES[slot] ?? ['wood', 'solid', 'metal', 'fabric'];
            const options = MATERIALS.filter((m) => allowedCats.includes(m.category));
            const currentId = String(obj.materialOverrides[slot] ?? options[0]?.id ?? '');
            return (
              <div key={slot}>
                <label className="block text-[11px] font-medium text-zinc-600 mb-1.5">
                  {SLOT_LABELS[slot] ?? slot}
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {options.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => updateObjectMaterials(obj.id, { [slot]: m.id })}
                      title={m.name}
                      className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer ${
                        currentId === m.id
                          ? 'border-amber-600 scale-110 shadow-xs'
                          : 'border-zinc-200 hover:scale-105'
                      }`}
                      style={{ backgroundColor: m.colorHex }}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Footer Actions */}
      <div className="p-3 border-t border-zinc-200 bg-zinc-50 grid grid-cols-2 gap-2 shrink-0">
        <button
          onClick={() => duplicateObject(obj.id)}
          className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-100 text-xs font-medium text-zinc-700 cursor-pointer"
        >
          <Copy className="w-3.5 h-3.5" />
          {t('inspector.duplicate')}
        </button>
        <button
          onClick={() => deleteObject(obj.id)}
          className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-medium cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          {t('inspector.delete')}
        </button>
      </div>
    </aside>
  );
}
