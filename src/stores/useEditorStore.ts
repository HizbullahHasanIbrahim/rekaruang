'use client';
// src/stores/useEditorStore.ts
// Central editor state management using Zustand v5.
// All positions and dimensions are in centimetres (cm); screen diagonals in inches.
// Includes: Undo/Redo (50 steps), auto-save (1000ms debounce + thumbnail),
// parent-child object hierarchy (max 1 level), auto-clamp on room/desk resize,
// drag/snap/rotate/delete/duplicate interactions.

import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import * as storage from '@/lib/storage/adapter';
import { validateProjectJson } from '@/schemas/project.schema';
import { getAsset } from '@/data/catalog';
import { MAX_NIGHT_LIGHTS, LIGHT_COLORS } from '@/lib/constants';
import {
  clampToRoomCm,
  clampLocalToDesk,
  findDeskAtPoint,
  snapToNearestWall,
  snapCm,
} from '@/engine/spatial/placement';
import type {
  ProjectExportSchema,
  SceneObjectData,
  RoomData,
  LightingConfigData,
  RoomOpeningData,
  LightStateData,
} from '@/schemas/project.schema';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface ToastMessage {
  id: string;
  message: string;
  type: 'info' | 'warning' | 'error' | 'success';
}

export interface EditorState {
  // ── Project ────────────────────────────────────────────────────────────────
  project: ProjectExportSchema | null;
  projectId: string | null;

  // ── Selection & interaction ────────────────────────────────────────────────
  selectedObjectId: string | null;
  isDragging: boolean;
  cameraResetNonce: number;

  // ── Undo/Redo ──────────────────────────────────────────────────────────────
  history: ProjectExportSchema[];
  historyIndex: number;

  // ── Auto-save & thumbnail ──────────────────────────────────────────────────
  autoSaveStatus: 'idle' | 'saving' | 'saved' | 'error';
  autoSaveTimer: ReturnType<typeof setTimeout> | null;
  snapshotTimer: ReturnType<typeof setTimeout> | null;
  lastThumbnailTime: number;
  thumbnailCapturer: (() => string | null) | null;

  // ── UI state ───────────────────────────────────────────────────────────────
  toasts: ToastMessage[];
  showExportPng: boolean;
  showImportJson: boolean;
  showShortcuts: boolean;
  showIndexedDbBanner: boolean;
  isNightMode: boolean;

  // ── Actions ────────────────────────────────────────────────────────────────
  loadProject: (project: ProjectExportSchema) => void;
  setThumbnailCapturer: (fn: (() => string | null) | null) => void;
  setIndexedDbBanner: (v: boolean) => void;
  saveSnapshot: () => void;
  scheduleSnapshot: () => void;
  undo: () => void;
  redo: () => void;
  resetCamera: () => void;

  // Room
  updateRoom: (patch: Partial<RoomData>) => void;
  addOpening: (opening: RoomOpeningData) => void;
  updateOpening: (id: string, patch: Partial<RoomOpeningData>) => void;
  removeOpening: (id: string) => void;

  // Lighting
  updateLighting: (patch: Partial<LightingConfigData>) => void;
  setDayNightMode: (mode: 'day' | 'night') => void;

  // Objects
  addObject: (catalogAssetId: string, params?: Record<string, unknown>) => void;
  selectObject: (id: string | null) => void;
  setDragging: (dragging: boolean) => void;
  updateObjectParams: (id: string, params: Record<string, unknown>) => void;
  updateObjectMaterials: (id: string, overrides: Record<string, string>) => void;
  updateObjectLightState: (id: string, patch: Partial<NonNullable<LightStateData>>) => void;
  moveObjectFromWorldDrag: (id: string, worldXCm: number, worldZCm: number, snap?: boolean) => void;
  commitDrag: () => void;
  rotateObject: (id: string, deltaYDeg: number) => void;
  duplicateObject: (id: string) => void;
  deleteObject: (id: string) => void;

  // Project meta
  renameProject: (name: string) => void;

  // Light quota
  onLightCountExceeded: () => void;

  // Toast
  addToast: (message: string, type?: ToastMessage['type']) => void;
  removeToast: (id: string) => void;

  // Modal toggles
  setShowExportPng: (v: boolean) => void;
  setShowImportJson: (v: boolean) => void;
  setShowShortcuts: (v: boolean) => void;

  // Auto-save trigger
  triggerAutoSave: () => void;
}

// ── Default project factory ───────────────────────────────────────────────────

function makeDefaultProject(id: string, name: string): ProjectExportSchema {
  const now = new Date().toISOString();
  return {
    schemaVersion: '1.0.0',
    id,
    name,
    createdAt: now,
    updatedAt: now,
    cameraState: { position: [3.8, 3.2, 3.8], target: [0, 0.75, 0] },
    room: {
      id: crypto.randomUUID(),
      presetType: 'rectangle',
      dimensions: { widthCm: 320, depthCm: 300 },
      wallHeightCm: 280,
      wallMaterialId: 'wall_white',
      floorMaterialId: 'floor_oak',
      openings: [],
    },
    lighting: {
      id: crypto.randomUUID(),
      mode: 'day',
      sunAzimuthDeg: 180,
      sunElevationDeg: 45,
      ambientIntensity: 0.45,
      ambientColorHex: '#B8D4F0',
    },
    objects: [],
  };
}

// ── Store ─────────────────────────────────────────────────────────────────────

export const useEditorStore = create<EditorState>()(
  subscribeWithSelector((set, get) => ({
    project: null,
    projectId: null,
    selectedObjectId: null,
    isDragging: false,
    cameraResetNonce: 0,
    history: [],
    historyIndex: -1,
    autoSaveStatus: 'idle',
    autoSaveTimer: null,
    snapshotTimer: null,
    lastThumbnailTime: 0,
    thumbnailCapturer: null,
    toasts: [],
    showExportPng: false,
    showImportJson: false,
    showShortcuts: false,
    showIndexedDbBanner: false,
    isNightMode: false,

    loadProject: (project) => {
      set({
        project,
        projectId: project.id,
        isNightMode: project.lighting.mode === 'night',
        history: [project],
        historyIndex: 0,
        selectedObjectId: null,
        isDragging: false,
        autoSaveStatus: 'saved',
      });
    },

    setThumbnailCapturer: (fn) => set({ thumbnailCapturer: fn }),
    setIndexedDbBanner: (v) => set({ showIndexedDbBanner: v }),
    resetCamera: () => set((s) => ({ cameraResetNonce: s.cameraResetNonce + 1 })),

    saveSnapshot: () => {
      const { project, history, historyIndex, snapshotTimer } = get();
      if (snapshotTimer) clearTimeout(snapshotTimer);
      if (!project) return;

      const updated = { ...project, updatedAt: new Date().toISOString() };
      const newHistory = history.slice(0, historyIndex + 1);
      newHistory.push(updated);
      if (newHistory.length > 50) newHistory.shift();

      set({
        project: updated,
        history: newHistory,
        historyIndex: newHistory.length - 1,
        snapshotTimer: null,
      });
      get().triggerAutoSave();
    },

    scheduleSnapshot: () => {
      const { snapshotTimer } = get();
      if (snapshotTimer) clearTimeout(snapshotTimer);
      const timer = setTimeout(() => {
        get().saveSnapshot();
      }, 300);
      set({ snapshotTimer: timer });
    },

    undo: () => {
      const { history, historyIndex } = get();
      if (historyIndex <= 0) return;
      const newIndex = historyIndex - 1;
      const restored = history[newIndex];
      set({
        project: restored,
        historyIndex: newIndex,
        isNightMode: restored.lighting.mode === 'night',
        selectedObjectId: null,
      });
      get().triggerAutoSave();
    },

    redo: () => {
      const { history, historyIndex } = get();
      if (historyIndex >= history.length - 1) return;
      const newIndex = historyIndex + 1;
      const restored = history[newIndex];
      set({
        project: restored,
        historyIndex: newIndex,
        isNightMode: restored.lighting.mode === 'night',
        selectedObjectId: null,
      });
      get().triggerAutoSave();
    },

    updateRoom: (patch) => {
      const { project } = get();
      if (!project) return;

      const newRoom = { ...project.room, ...patch };
      let objects = project.objects;

      if (patch.dimensions || patch.presetType) {
        let clampedAny = false;
        objects = objects.map((obj) => {
          // Only clamp standalone floor/wall objects; children stay bound to desk
          if (obj.parentObjectId !== null) return obj;
          if (obj.catalogAssetId === 'wall_shelf') {
            const snapped = snapToNearestWall(
              newRoom,
              obj.positionX,
              obj.positionZ,
              Number(obj.customParams.widthCm ?? 80),
              Number(obj.customParams.depthCm ?? 20)
            );
            if (snapped.xCm !== obj.positionX || snapped.zCm !== obj.positionZ) {
              clampedAny = true;
              return { ...obj, positionX: snapped.xCm, positionZ: snapped.zCm, rotationYDeg: snapped.rotationYDeg };
            }
            return obj;
          }
          const res = clampToRoomCm(newRoom, obj.positionX, obj.positionZ, 20);
          if (res.clamped) {
            clampedAny = true;
            return { ...obj, positionX: res.xCm, positionZ: res.zCm };
          }
          return obj;
        });
        if (clampedAny) {
          get().addToast('Beberapa objek disesuaikan posisinya karena ukuran ruangan berubah.', 'warning');
        }
      }

      set({ project: { ...project, room: newRoom, objects } });
      get().scheduleSnapshot();
    },

    addOpening: (opening) => {
      const { project } = get();
      if (!project) return;
      if (project.room.openings.length >= 20) {
        get().addToast('Maks. 20 bukaan per ruangan.', 'warning');
        return;
      }
      const newRoom = {
        ...project.room,
        openings: [...project.room.openings, opening],
      };
      set({ project: { ...project, room: newRoom } });
      get().saveSnapshot();
    },

    updateOpening: (id, patch) => {
      const { project } = get();
      if (!project) return;
      const newRoom = {
        ...project.room,
        openings: project.room.openings.map((o) =>
          o.id === id ? { ...o, ...patch } : o
        ),
      };
      set({ project: { ...project, room: newRoom } });
      get().saveSnapshot();
    },

    removeOpening: (id) => {
      const { project } = get();
      if (!project) return;
      const newRoom = {
        ...project.room,
        openings: project.room.openings.filter((o) => o.id !== id),
      };
      set({ project: { ...project, room: newRoom } });
      get().saveSnapshot();
    },

    updateLighting: (patch) => {
      const { project } = get();
      if (!project) return;
      const newLighting = { ...project.lighting, ...patch };
      set({ project: { ...project, lighting: newLighting } });
      get().scheduleSnapshot();
    },

    setDayNightMode: (mode) => {
      const { project } = get();
      if (!project) return;
      const ambientColorHex = mode === 'night' ? '#1E2433' : '#B8D4F0';
      const ambientIntensity = mode === 'night' ? 0.12 : 0.45;
      const newLighting = {
        ...project.lighting,
        mode,
        ambientColorHex,
        ambientIntensity,
      };
      set({
        project: { ...project, lighting: newLighting },
        isNightMode: mode === 'night',
      });
      get().saveSnapshot();
    },

    addObject: (catalogAssetId, customParams) => {
      const { project } = get();
      if (!project) return;
      if (project.objects.length >= 150) {
        get().addToast('Maks. 150 objek per proyek.', 'warning');
        return;
      }

      const asset = getAsset(catalogAssetId);
      if (!asset) return;

      const defaultParams: Record<string, unknown> = {};
      for (const param of asset.params) {
        if (!param.key.endsWith('Material')) {
          defaultParams[param.key] = customParams?.[param.key] ?? param.default;
        }
      }

      const defaultMaterials: Record<string, string> = {};
      for (const slot of asset.slots) {
        const paramKey = `${slot}Material`;
        const paramDef = asset.params.find((p) => p.key === paramKey);
        if (paramDef && typeof paramDef.default === 'string') {
          defaultMaterials[slot] = paramDef.default as string;
        }
      }

      let parentObjectId: string | null = null;
      let posX = 0;
      const posY = 0;
      let posZ = 0;
      let rotY = 0;

      // Auto-attach tabletop items to the first desk if one exists
      if (asset.placementSurface === 'tabletop') {
        const desk = project.objects.find(
          (o) => o.catalogAssetId === 'desk_rect' || o.catalogAssetId === 'desk_lshape'
        );
        if (desk) {
          parentObjectId = desk.id;
          // Offset slightly so multiple items don't overlap identically
          const siblingCount = project.objects.filter((o) => o.parentObjectId === desk.id).length;
          const clamped = clampLocalToDesk(desk, (siblingCount % 3 - 1) * 35, 0);
          posX = clamped.xCm;
          posZ = clamped.zCm;
        }
      } else if (asset.placementSurface === 'wall') {
        const snapped = snapToNearestWall(
          project.room,
          0,
          -100,
          Number(defaultParams.widthCm ?? 80),
          Number(defaultParams.depthCm ?? 20)
        );
        posX = snapped.xCm;
        posZ = snapped.zCm;
        rotY = snapped.rotationYDeg;
      }

      const newObj: SceneObjectData = {
        id: crypto.randomUUID(),
        catalogAssetId,
        parentObjectId,
        positionX: posX,
        positionY: posY,
        positionZ: posZ,
        rotationYDeg: rotY,
        customParams: { ...defaultParams, ...customParams },
        materialOverrides: defaultMaterials,
        lightState: asset.supportsLightSource
          ? { on: false, intensity: 0.6, colorHex: LIGHT_COLORS.warm }
          : null,
      };

      set({
        project: { ...project, objects: [...project.objects, newObj] },
        selectedObjectId: newObj.id,
      });
      get().saveSnapshot();
    },

    selectObject: (id) => set({ selectedObjectId: id }),

    setDragging: (dragging) => set({ isDragging: dragging }),

    updateObjectParams: (id, params) => {
      const { project } = get();
      if (!project) return;

      const updatedTarget = project.objects.find((o) => o.id === id);
      if (!updatedTarget) return;

      const nextTarget: SceneObjectData = {
        ...updatedTarget,
        customParams: { ...updatedTarget.customParams, ...params },
      };

      const isDesk =
        nextTarget.catalogAssetId === 'desk_rect' ||
        nextTarget.catalogAssetId === 'desk_lshape';

      const objects = project.objects.map((obj) => {
        if (obj.id === id) {
          // If wall shelf width/depth changed, re-snap against wall
          if (obj.catalogAssetId === 'wall_shelf') {
            const snapped = snapToNearestWall(
              project.room,
              obj.positionX,
              obj.positionZ,
              Number(nextTarget.customParams.widthCm ?? 80),
              Number(nextTarget.customParams.depthCm ?? 20)
            );
            return {
              ...nextTarget,
              positionX: snapped.xCm,
              positionZ: snapped.zCm,
              rotationYDeg: snapped.rotationYDeg,
            };
          }
          return nextTarget;
        }
        // Clamp children if parent desk size changed
        if (isDesk && obj.parentObjectId === id) {
          const clamped = clampLocalToDesk(nextTarget, obj.positionX, obj.positionZ);
          return {
            ...obj,
            positionX: clamped.xCm,
            positionZ: clamped.zCm,
          };
        }
        return obj;
      });

      set({ project: { ...project, objects } });
      get().scheduleSnapshot();
    },

    updateObjectMaterials: (id, overrides) => {
      const { project } = get();
      if (!project) return;
      const objects = project.objects.map((obj) =>
        obj.id === id
          ? { ...obj, materialOverrides: { ...obj.materialOverrides, ...overrides } }
          : obj
      );
      set({ project: { ...project, objects } });
      get().saveSnapshot();
    },

    updateObjectLightState: (id, patch) => {
      const { project, isNightMode } = get();
      if (!project) return;

      if (patch.on && isNightMode) {
        const activeLights = project.objects.filter(
          (o) => o.id !== id && o.lightState?.on
        ).length;
        if (activeLights >= MAX_NIGHT_LIGHTS) {
          get().addToast(
            'Kuota lampu malam hari penuh! Maksimal 4 lampu aktif bersamaan.',
            'warning'
          );
          return;
        }
      }

      const objects = project.objects.map((obj) => {
        if (obj.id !== id || !obj.lightState) return obj;
        return { ...obj, lightState: { ...obj.lightState, ...patch } };
      });
      set({ project: { ...project, objects } });
      get().scheduleSnapshot();
    },

    moveObjectFromWorldDrag: (id, rawWorldXCm, rawWorldZCm, snap = true) => {
      const { project } = get();
      if (!project) return;

      const target = project.objects.find((o) => o.id === id);
      if (!target) return;

      const asset = getAsset(target.catalogAssetId);
      const xCm = snap ? snapCm(rawWorldXCm, 5) : Math.round(rawWorldXCm);
      const zCm = snap ? snapCm(rawWorldZCm, 5) : Math.round(rawWorldZCm);

      let nextX = xCm;
      let nextY = 0;
      let nextZ = zCm;
      let nextRotY = target.rotationYDeg;
      let nextParentId: string | null = null;

      if (asset?.placementSurface === 'wall') {
        const snapped = snapToNearestWall(
          project.room,
          xCm,
          zCm,
          Number(target.customParams.widthCm ?? 80),
          Number(target.customParams.depthCm ?? 20)
        );
        nextX = snapped.xCm;
        nextZ = snapped.zCm;
        nextRotY = snapped.rotationYDeg;
      } else if (asset?.placementSurface === 'tabletop' || target.catalogAssetId === 'pc_tower') {
        // Check if dragged over a desk
        const hit = findDeskAtPoint(project.objects, xCm, zCm);
        if (hit) {
          nextParentId = hit.desk.id;
          const clampedLocal = clampLocalToDesk(hit.desk, hit.localXCm, hit.localZCm, 5);
          nextX = Math.round(clampedLocal.xCm);
          nextZ = Math.round(clampedLocal.zCm);
          nextY = 0;
        } else {
          // On floor, clamp to room
          const res = clampToRoomCm(project.room, xCm, zCm, 15);
          nextX = res.xCm;
          nextZ = res.zCm;
        }
      } else {
        // Floor object — clamp inside room
        const res = clampToRoomCm(project.room, xCm, zCm, 20);
        nextX = res.xCm;
        nextZ = res.zCm;
      }

      const objects = project.objects.map((obj) =>
        obj.id === id
          ? {
              ...obj,
              parentObjectId: nextParentId,
              positionX: nextX,
              positionY: nextY,
              positionZ: nextZ,
              rotationYDeg: nextRotY,
            }
          : obj
      );
      set({ project: { ...project, objects } });
    },

    commitDrag: () => {
      set({ isDragging: false });
      get().saveSnapshot();
    },

    rotateObject: (id, deltaYDeg) => {
      const { project } = get();
      if (!project) return;
      const objects = project.objects.map((obj) =>
        obj.id === id
          ? { ...obj, rotationYDeg: ((obj.rotationYDeg + deltaYDeg) % 360 + 360) % 360 }
          : obj
      );
      set({ project: { ...project, objects } });
      get().saveSnapshot();
    },

    duplicateObject: (id) => {
      const { project } = get();
      if (!project) return;
      if (project.objects.length >= 150) {
        get().addToast('Maks. 150 objek per proyek.', 'warning');
        return;
      }

      const original = project.objects.find((o) => o.id === id);
      if (!original) return;

      const newId = crypto.randomUUID();
      const offsetCm = 30;
      let cloneX = original.positionX + offsetCm;
      let cloneZ = original.positionZ + offsetCm;

      if (!original.parentObjectId) {
        const clamped = clampToRoomCm(project.room, cloneX, cloneZ, 20);
        cloneX = clamped.xCm;
        cloneZ = clamped.zCm;
      } else {
        const parent = project.objects.find((o) => o.id === original.parentObjectId);
        if (parent) {
          const clamped = clampLocalToDesk(parent, original.positionX + 20, original.positionZ + 10);
          cloneX = clamped.xCm;
          cloneZ = clamped.zCm;
        }
      }

      const clone: SceneObjectData = {
        ...original,
        id: newId,
        positionX: cloneX,
        positionZ: cloneZ,
      };

      const childClones = project.objects
        .filter((o) => o.parentObjectId === id)
        .map((child) => ({
          ...child,
          id: crypto.randomUUID(),
          parentObjectId: newId,
        }));

      const newObjects = [...project.objects, clone, ...childClones];
      set({ project: { ...project, objects: newObjects }, selectedObjectId: newId });
      get().saveSnapshot();
    },

    deleteObject: (id) => {
      const { project } = get();
      if (!project) return;

      // Cascade delete children (1 level)
      const idsToDelete = new Set<string>([id]);
      for (const obj of project.objects) {
        if (obj.parentObjectId && idsToDelete.has(obj.parentObjectId)) {
          idsToDelete.add(obj.id);
        }
      }

      const objects = project.objects.filter((o) => !idsToDelete.has(o.id));
      set({
        project: { ...project, objects },
        selectedObjectId: null,
      });
      get().saveSnapshot();
    },

    renameProject: (name) => {
      const { project } = get();
      if (!project) return;
      const trimmed = name.trim().slice(0, 120) || 'Tanpa Judul';
      set({ project: { ...project, name: trimmed } });
      get().saveSnapshot();
    },

    onLightCountExceeded: () => {
      get().addToast(
        'Kuota lampu malam hari penuh! Maksimal 4 lampu aktif bersamaan.',
        'warning'
      );
    },

    addToast: (message, type = 'info') => {
      const id = crypto.randomUUID();
      set((state) => ({ toasts: [...state.toasts, { id, message, type }] }));
      setTimeout(() => get().removeToast(id), 4000);
    },

    removeToast: (id) => {
      set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
    },

    setShowExportPng: (v) => set({ showExportPng: v }),
    setShowImportJson: (v) => set({ showImportJson: v }),
    setShowShortcuts: (v) => set({ showShortcuts: v }),

    triggerAutoSave: () => {
      const state = get();
      if (state.autoSaveTimer) clearTimeout(state.autoSaveTimer);

      set({ autoSaveStatus: 'saving' });

      const timer = setTimeout(async () => {
        const { project, thumbnailCapturer, lastThumbnailTime } = get();
        if (!project) return;
        try {
          let thumb: string | null | undefined = undefined;
          const now = Date.now();
          if (thumbnailCapturer && now - lastThumbnailTime > 10000) {
            thumb = thumbnailCapturer();
            if (thumb) set({ lastThumbnailTime: now });
          }

          // Preserve existing thumbnail if we didn't capture a new one
          await storage.saveProject(project, thumb);
          set({
            autoSaveStatus: 'saved',
            showIndexedDbBanner: storage.isIndexedDbBlocked(),
          });
        } catch {
          set({ autoSaveStatus: 'error' });
        }
      }, 1000);

      set({ autoSaveTimer: timer });
    },
  }))
);

// ── Create new project helper ─────────────────────────────────────────────────

export async function createNewProject(name = 'Ruang Baru'): Promise<string> {
  const id = crypto.randomUUID();
  const project = makeDefaultProject(id, name);
  await storage.saveProject(project);
  return id;
}

// ── Import from JSON helper ────────────────────────────────────────────────────

export async function importFromJson(
  raw: unknown,
  fileSizeBytes?: number
): Promise<{ success: true; project: ProjectExportSchema } | { success: false; errors: string[] }> {
  const result = validateProjectJson(raw, fileSizeBytes);
  if (!result.success) return result;

  const newId = crypto.randomUUID();
  const now = new Date().toISOString();
  const project: ProjectExportSchema = {
    ...result.data,
    id: newId,
    createdAt: result.data.createdAt ?? now,
    updatedAt: now,
  };

  await storage.saveProject(project);
  return { success: true, project };
}
