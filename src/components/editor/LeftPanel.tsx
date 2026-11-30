'use client';
// src/components/editor/LeftPanel.tsx

import React, { useState } from 'react';
import {
  Home,
  Package,
  Plus,
  Trash2,
  Pencil,
  DoorOpen,
  AppWindow,
  AlertTriangle,
} from 'lucide-react';
import { useEditorStore } from '@/stores/useEditorStore';
import { CATALOG, type Category } from '@/data/catalog';
import { MATERIALS } from '@/data/materials';
import {
  getRoomWalls,
  getWallLengthCm,
  validateOpeningPosition,
} from '@/engine/room/RoomGenerator';
import { t } from '@/lib/i18n';
import type {
  RectDimensions,
  LShapeDimensions,
  RoomOpeningData,
} from '@/schemas/project.schema';

const CATEGORIES: { key: 'all' | Category; label: string }[] = [
  { key: 'all', label: t('panel.catalog.filter.all') },
  { key: 'desk', label: t('panel.catalog.filter.desk') },
  { key: 'chair', label: t('panel.catalog.filter.chair') },
  { key: 'tech', label: t('panel.catalog.filter.tech') },
  { key: 'storage', label: t('panel.catalog.filter.storage') },
  { key: 'lighting', label: t('panel.catalog.filter.lighting') },
];

const SURFACE_BADGE: Record<string, string> = {
  floor: 'Lantai',
  tabletop: 'Atas Meja',
  wall: 'Dinding',
};

export function LeftPanel() {
  const project = useEditorStore((s) => s.project);
  const updateRoom = useEditorStore((s) => s.updateRoom);
  const addOpening = useEditorStore((s) => s.addOpening);
  const updateOpening = useEditorStore((s) => s.updateOpening);
  const removeOpening = useEditorStore((s) => s.removeOpening);
  const addObject = useEditorStore((s) => s.addObject);
  const addToast = useEditorStore((s) => s.addToast);

  const [activeTab, setActiveTab] = useState<'room' | 'catalog'>('catalog');
  const [catFilter, setCatFilter] = useState<'all' | Category>('all');

  // Opening modal/form state
  const [openingForm, setOpeningForm] = useState<RoomOpeningData | null>(null);
  const [isEditingOpening, setIsEditingOpening] = useState(false);
  const [openingError, setOpeningError] = useState<string | null>(null);

  // Confirmation dialog when switching from l_shape to rectangle with affected openings
  const [confirmPresetSwitch, setConfirmPresetSwitch] = useState(false);

  if (!project) return null;

  const { room } = project;
  const walls = getRoomWalls(room);
  const wallMaterials = MATERIALS.filter((m) => m.category === 'wall');
  const floorMaterials = MATERIALS.filter((m) => m.category === 'floor');
  const frameMaterials = MATERIALS.filter(
    (m) => m.id === 'frame_white' || m.id === 'frame_wood' || m.category === 'solid'
  );

  // ── Switch preset ──────────────────────────────────────────────────────────
  const handleSelectPreset = (nextPreset: 'rectangle' | 'l_shape') => {
    if (nextPreset === room.presetType) return;

    if (nextPreset === 'rectangle') {
      const hasAffectedOpenings = room.openings.some((o) => o.wallIndex >= 4);
      if (hasAffectedOpenings) {
        setConfirmPresetSwitch(true);
        return;
      }
      applySwitchToRectangle();
    } else {
      const rectDims = room.dimensions as RectDimensions;
      const ow = Math.max(240, rectDims.widthCm ?? 320);
      const od = Math.max(240, rectDims.depthCm ?? 300);
      updateRoom({
        presetType: 'l_shape',
        dimensions: {
          outerWidthCm: Math.max(400, ow),
          outerDepthCm: Math.max(400, od),
          cutoutWidthCm: 180,
          cutoutDepthCm: 180,
          cutoutCorner: 'top-right',
        },
      });
    }
  };

  const applySwitchToRectangle = () => {
    const lDims = room.dimensions as LShapeDimensions;
    const newW = lDims.outerWidthCm ?? 360;
    const newD = lDims.outerDepthCm ?? 340;
    const filteredOpenings = room.openings.filter((o) => o.wallIndex < 4);
    const removedCount = room.openings.length - filteredOpenings.length;

    updateRoom({
      presetType: 'rectangle',
      dimensions: { widthCm: newW, depthCm: newD },
      openings: filteredOpenings,
    });
    if (removedCount > 0) {
      addToast(t('toast.openingRemoved'), 'warning');
    }
    setConfirmPresetSwitch(false);
  };

  // ── Opening form handlers ──────────────────────────────────────────────────
  const startNewOpening = (type: 'door' | 'window') => {
    const wallLen = walls[0]?.lengthCm ?? 300;
    const defaultW = type === 'door' ? 90 : 120;
    const defaultH = type === 'door' ? 210 : 120;
    const defaultElev = type === 'door' ? 0 : 95;
    setOpeningForm({
      id: crypto.randomUUID(),
      type,
      wallIndex: 0,
      offsetCm: Math.max(15, Math.round((wallLen - defaultW) / 2)),
      elevationCm: defaultElev,
      widthCm: defaultW,
      heightCm: defaultH,
      frameMaterialId: 'frame_white',
    });
    setIsEditingOpening(false);
    setOpeningError(null);
  };

  const startEditOpening = (opening: RoomOpeningData) => {
    setOpeningForm({ ...opening });
    setIsEditingOpening(true);
    setOpeningError(null);
  };

  const saveOpeningForm = () => {
    if (!openingForm) return;
    const wallLen = getWallLengthCm(room, openingForm.wallIndex);
    const err = validateOpeningPosition(
      openingForm,
      wallLen,
      room.wallHeightCm,
      room.openings
    );
    if (err) {
      setOpeningError(err);
      return;
    }
    if (isEditingOpening) {
      updateOpening(openingForm.id, openingForm);
    } else {
      addOpening(openingForm);
    }
    setOpeningForm(null);
    setOpeningError(null);
  };

  const filteredCatalog =
    catFilter === 'all' ? CATALOG : CATALOG.filter((a) => a.category === catFilter);

  return (
    <aside className="w-76 bg-white border-r border-zinc-200 flex flex-col shrink-0 overflow-hidden select-none">
      {/* Tabs */}
      <div className="grid grid-cols-2 border-b border-zinc-200 bg-zinc-50 p-1 gap-1 shrink-0">
        <button
          onClick={() => setActiveTab('catalog')}
          className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
            activeTab === 'catalog'
              ? 'bg-white text-zinc-900 shadow-xs'
              : 'text-zinc-600 hover:text-zinc-900'
          }`}
        >
          <Package className="w-3.5 h-3.5" />
          {t('panel.catalog.title')}
        </button>
        <button
          onClick={() => setActiveTab('room')}
          className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
            activeTab === 'room'
              ? 'bg-white text-zinc-900 shadow-xs'
              : 'text-zinc-600 hover:text-zinc-900'
          }`}
        >
          <Home className="w-3.5 h-3.5" />
          {t('panel.room.title')}
        </button>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-5">
        {activeTab === 'catalog' ? (
          <>
            {/* Category chips */}
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((c) => (
                <button
                  key={c.key}
                  onClick={() => setCatFilter(c.key)}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                    catFilter === c.key
                      ? 'bg-zinc-900 text-white'
                      : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            {/* 12 Assets Grid */}
            <div className="space-y-2">
              {filteredCatalog.map((asset) => (
                <div
                  key={asset.id}
                  className="p-2.5 rounded-xl border border-zinc-200 hover:border-amber-400 bg-white hover:bg-amber-50/30 transition-all flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-zinc-900 truncate">
                      {asset.name}
                    </p>
                    <p className="text-[11px] text-zinc-500 mt-0.5">
                      {SURFACE_BADGE[asset.placementSurface] ?? asset.placementSurface}
                      {asset.supportsLightSource ? ' • Sumber Cahaya' : ''}
                    </p>
                  </div>
                  <button
                    onClick={() => addObject(asset.id)}
                    className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-amber-600 text-white text-xs font-medium transition-colors cursor-pointer"
                    title={t('panel.catalog.addAsset')}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Tambah
                  </button>
                </div>
              ))}
            </div>
          </>
        ) : (
          <>
            {/* Preset shape */}
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-2">
                {t('panel.room.preset')}
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => handleSelectPreset('rectangle')}
                  className={`py-2 px-3 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                    room.presetType === 'rectangle'
                      ? 'border-amber-600 bg-amber-50 text-amber-900'
                      : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                  }`}
                >
                  {t('panel.room.preset.rectangle')}
                </button>
                <button
                  onClick={() => handleSelectPreset('l_shape')}
                  className={`py-2 px-3 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                    room.presetType === 'l_shape'
                      ? 'border-amber-600 bg-amber-50 text-amber-900'
                      : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                  }`}
                >
                  {t('panel.room.preset.lshape')}
                </button>
              </div>
            </div>

            {/* Dimensions */}
            {room.presetType === 'rectangle' ? (
              <div className="space-y-3">
                {(() => {
                  const d = room.dimensions as RectDimensions;
                  return (
                    <>
                      <DimensionField
                        label={t('panel.room.width')}
                        value={d.widthCm}
                        min={180}
                        max={800}
                        step={10}
                        onChange={(v) =>
                          updateRoom({ dimensions: { ...d, widthCm: v } })
                        }
                      />
                      <DimensionField
                        label={t('panel.room.depth')}
                        value={d.depthCm}
                        min={180}
                        max={800}
                        step={10}
                        onChange={(v) =>
                          updateRoom({ dimensions: { ...d, depthCm: v } })
                        }
                      />
                    </>
                  );
                })()}
              </div>
            ) : (
              <div className="space-y-3">
                {(() => {
                  const d = room.dimensions as LShapeDimensions;
                  const maxCutW = Math.max(90, d.outerWidthCm - 90);
                  const maxCutD = Math.max(90, d.outerDepthCm - 90);
                  return (
                    <>
                      <DimensionField
                        label={t('panel.room.outerWidth')}
                        value={d.outerWidthCm}
                        min={180}
                        max={800}
                        step={10}
                        onChange={(v) =>
                          updateRoom({
                            dimensions: {
                              ...d,
                              outerWidthCm: v,
                              cutoutWidthCm: Math.min(d.cutoutWidthCm, Math.max(90, v - 90)),
                            },
                          })
                        }
                      />
                      <DimensionField
                        label={t('panel.room.outerDepth')}
                        value={d.outerDepthCm}
                        min={180}
                        max={800}
                        step={10}
                        onChange={(v) =>
                          updateRoom({
                            dimensions: {
                              ...d,
                              outerDepthCm: v,
                              cutoutDepthCm: Math.min(d.cutoutDepthCm, Math.max(90, v - 90)),
                            },
                          })
                        }
                      />
                      <DimensionField
                        label={t('panel.room.cutoutWidth')}
                        value={d.cutoutWidthCm}
                        min={90}
                        max={maxCutW}
                        step={10}
                        onChange={(v) =>
                          updateRoom({ dimensions: { ...d, cutoutWidthCm: v } })
                        }
                      />
                      <DimensionField
                        label={t('panel.room.cutoutDepth')}
                        value={d.cutoutDepthCm}
                        min={90}
                        max={maxCutD}
                        step={10}
                        onChange={(v) =>
                          updateRoom({ dimensions: { ...d, cutoutDepthCm: v } })
                        }
                      />
                      <div>
                        <label className="block text-xs font-medium text-zinc-700 mb-1">
                          {t('panel.room.cutoutCorner')}
                        </label>
                        <select
                          value={d.cutoutCorner}
                          onChange={(e) =>
                            updateRoom({
                              dimensions: {
                                ...d,
                                cutoutCorner: e.target.value as LShapeDimensions['cutoutCorner'],
                              },
                            })
                          }
                          className="w-full px-2.5 py-1.5 text-xs border border-zinc-200 rounded-lg bg-white"
                        >
                          <option value="top-left">{t('panel.room.cutoutCorner.topLeft')}</option>
                          <option value="top-right">{t('panel.room.cutoutCorner.topRight')}</option>
                          <option value="bottom-left">{t('panel.room.cutoutCorner.bottomLeft')}</option>
                          <option value="bottom-right">{t('panel.room.cutoutCorner.bottomRight')}</option>
                        </select>
                      </div>
                    </>
                  );
                })()}
              </div>
            )}

            <DimensionField
              label={t('panel.room.height')}
              value={room.wallHeightCm}
              min={220}
              max={400}
              step={5}
              onChange={(v) => updateRoom({ wallHeightCm: v })}
            />

            {/* Wall & Floor Materials */}
            <div className="space-y-3 pt-2 border-t border-zinc-100">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  {t('panel.room.wallMaterial')}
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {wallMaterials.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => updateRoom({ wallMaterialId: m.id })}
                      className={`p-1.5 rounded-lg border text-[11px] flex flex-col items-center gap-1 cursor-pointer ${
                        room.wallMaterialId === m.id
                          ? 'border-amber-600 bg-amber-50 font-medium'
                          : 'border-zinc-200 hover:bg-zinc-50'
                      }`}
                    >
                      <span
                        className="w-5 h-5 rounded-full border border-zinc-300"
                        style={{ backgroundColor: m.colorHex }}
                      />
                      <span className="truncate w-full text-center">{m.name.replace('Dinding ', '')}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  {t('panel.room.floorMaterial')}
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {floorMaterials.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => updateRoom({ floorMaterialId: m.id })}
                      className={`p-1.5 rounded-lg border text-[11px] flex flex-col items-center gap-1 cursor-pointer ${
                        room.floorMaterialId === m.id
                          ? 'border-amber-600 bg-amber-50 font-medium'
                          : 'border-zinc-200 hover:bg-zinc-50'
                      }`}
                    >
                      <span
                        className="w-5 h-5 rounded-full border border-zinc-300"
                        style={{ backgroundColor: m.colorHex }}
                      />
                      <span className="truncate w-full text-center">{m.name.replace('Lantai ', '')}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Openings (Doors & Windows) */}
            <div className="pt-2 border-t border-zinc-100 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-700">
                  {t('panel.room.openings.title')} ({room.openings.length}/20)
                </span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => startNewOpening('door')}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-zinc-100 hover:bg-zinc-200 text-zinc-800 text-[11px] font-medium cursor-pointer"
                  >
                    <DoorOpen className="w-3 h-3" />+ Pintu
                  </button>
                  <button
                    onClick={() => startNewOpening('window')}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-zinc-100 hover:bg-zinc-200 text-zinc-800 text-[11px] font-medium cursor-pointer"
                  >
                    <AppWindow className="w-3 h-3" />+ Jendela
                  </button>
                </div>
              </div>

              {/* Opening List */}
              {room.openings.length === 0 ? (
                <p className="text-[11px] text-zinc-400">Belum ada pintu atau jendela.</p>
              ) : (
                <div className="space-y-1.5">
                  {room.openings.map((o) => (
                    <div
                      key={o.id}
                      className="flex items-center justify-between px-2.5 py-2 rounded-lg border border-zinc-200 bg-zinc-50 text-xs"
                    >
                      <div>
                        <p className="font-medium text-zinc-800">
                          {o.type === 'door' ? 'Pintu' : 'Jendela'} • Dinding {o.wallIndex + 1}
                        </p>
                        <p className="text-[11px] text-zinc-500">
                          {o.widthCm}×{o.heightCm} cm (geser {o.offsetCm} cm)
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => startEditOpening(o)}
                          className="p-1 text-zinc-600 hover:text-zinc-900 cursor-pointer"
                          title={t('panel.room.openings.edit')}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => removeOpening(o.id)}
                          className="p-1 text-red-500 hover:text-red-700 cursor-pointer"
                          title={t('panel.room.openings.delete')}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Opening Form */}
              {openingForm && (
                <div className="p-3 rounded-xl border border-amber-300 bg-amber-50/50 space-y-2.5 text-xs">
                  <p className="font-semibold text-zinc-900">
                    {isEditingOpening ? 'Edit Bukaan' : 'Tambah Bukaan Baru'}
                  </p>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] text-zinc-600 mb-1">Tipe</label>
                      <select
                        value={openingForm.type}
                        onChange={(e) => {
                          const tp = e.target.value as 'door' | 'window';
                          setOpeningForm({
                            ...openingForm,
                            type: tp,
                            elevationCm: tp === 'door' ? 0 : 95,
                            heightCm: tp === 'door' ? 210 : 120,
                          });
                        }}
                        className="w-full px-2 py-1 border border-zinc-200 rounded bg-white"
                      >
                        <option value="door">Pintu</option>
                        <option value="window">Jendela</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] text-zinc-600 mb-1">Dinding</label>
                      <select
                        value={openingForm.wallIndex}
                        onChange={(e) =>
                          setOpeningForm({ ...openingForm, wallIndex: Number(e.target.value) })
                        }
                        className="w-full px-2 py-1 border border-zinc-200 rounded bg-white"
                      >
                        {walls.map((w) => (
                          <option key={w.idx} value={w.idx}>
                            Dinding {w.idx + 1} ({w.lengthCm} cm)
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="block">
                      <span className="text-[11px] text-zinc-600">Jarak Kiri (cm)</span>
                      <input
                        type="number"
                        value={openingForm.offsetCm}
                        min={15}
                        max={750}
                        onChange={(e) =>
                          setOpeningForm({ ...openingForm, offsetCm: Number(e.target.value) })
                        }
                        className="w-full mt-0.5 px-2 py-1 border border-zinc-200 rounded bg-white"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[11px] text-zinc-600">Elevasi (cm)</span>
                      <input
                        type="number"
                        value={openingForm.elevationCm}
                        min={0}
                        max={300}
                        onChange={(e) =>
                          setOpeningForm({ ...openingForm, elevationCm: Number(e.target.value) })
                        }
                        className="w-full mt-0.5 px-2 py-1 border border-zinc-200 rounded bg-white"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[11px] text-zinc-600">Lebar (cm)</span>
                      <input
                        type="number"
                        value={openingForm.widthCm}
                        min={40}
                        max={350}
                        onChange={(e) =>
                          setOpeningForm({ ...openingForm, widthCm: Number(e.target.value) })
                        }
                        className="w-full mt-0.5 px-2 py-1 border border-zinc-200 rounded bg-white"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[11px] text-zinc-600">Tinggi (cm)</span>
                      <input
                        type="number"
                        value={openingForm.heightCm}
                        min={40}
                        max={350}
                        onChange={(e) =>
                          setOpeningForm({ ...openingForm, heightCm: Number(e.target.value) })
                        }
                        className="w-full mt-0.5 px-2 py-1 border border-zinc-200 rounded bg-white"
                      />
                    </label>
                  </div>

                  <div>
                    <label className="block text-[11px] text-zinc-600 mb-1">Material Kusen</label>
                    <select
                      value={openingForm.frameMaterialId}
                      onChange={(e) =>
                        setOpeningForm({ ...openingForm, frameMaterialId: e.target.value })
                      }
                      className="w-full px-2 py-1 border border-zinc-200 rounded bg-white"
                    >
                      {frameMaterials.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {openingError && (
                    <p className="text-[11px] text-red-600 font-medium">{openingError}</p>
                  )}

                  <div className="flex items-center justify-end gap-1.5 pt-1">
                    <button
                      onClick={() => setOpeningForm(null)}
                      className="px-2.5 py-1 rounded border border-zinc-200 bg-white text-zinc-700 cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      onClick={saveOpeningForm}
                      className="px-2.5 py-1 rounded bg-zinc-900 text-white font-medium cursor-pointer"
                    >
                      Simpan
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Confirmation Dialog for L-Shape -> Rectangle preset change */}
      {confirmPresetSwitch && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center gap-2.5 text-amber-600">
              <AlertTriangle className="w-5 h-5" />
              <h3 className="text-sm font-semibold text-zinc-900">
                {t('opening.confirmDeleteOnPresetChange.title')}
              </h3>
            </div>
            <p className="text-xs text-zinc-600 leading-relaxed">
              {t('opening.confirmDeleteOnPresetChange.message')}
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setConfirmPresetSwitch(false)}
                className="px-3 py-1.5 rounded-lg border border-zinc-200 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
              >
                {t('opening.confirmDeleteOnPresetChange.cancel')}
              </button>
              <button
                onClick={applySwitchToRectangle}
                className="px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-medium hover:bg-amber-700 cursor-pointer"
              >
                {t('opening.confirmDeleteOnPresetChange.confirm')}
              </button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}

// ── Reusable numeric slider + input ───────────────────────────────────────────

function DimensionField({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (val: number) => void;
}) {
  return (
    <div>
      <div className="flex items-center justify-between text-xs mb-1">
        <span className="font-medium text-zinc-700">{label}</span>
        <span className="font-mono text-zinc-900">{Math.round(value)} cm</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-amber-600 cursor-pointer"
      />
    </div>
  );
}
