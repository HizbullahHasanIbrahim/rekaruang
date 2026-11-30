// src/schemas/project.schema.ts
// Runtime validation schema using Zod v4
// All dimensions in centimetres (cm). Diagonal screens in inches.

import { z } from "zod";
import { getAsset } from "@/data/catalog";

// ── Security helpers ──────────────────────────────────────────────────────────
const DANGEROUS_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function hasDangerousKeysDeep(val: unknown): boolean {
  if (Array.isArray(val)) {
    return val.some(hasDangerousKeysDeep);
  }
  if (val !== null && typeof val === "object") {
    for (const key of Object.keys(val as Record<string, unknown>)) {
      if (DANGEROUS_KEYS.has(key)) return true;
      if (hasDangerousKeysDeep((val as Record<string, unknown>)[key])) return true;
    }
    // Also check own property names in case __proto__ is non-enumerable
    for (const key of Object.getOwnPropertyNames(val)) {
      if (DANGEROUS_KEYS.has(key)) return true;
    }
  }
  return false;
}

const safeJsonObject = z
  .record(z.string(), z.unknown())
  .refine((obj) => !hasDangerousKeysDeep(obj), {
    message: "Properti berbahaya terdeteksi",
  });

// ── Sub-schemas ───────────────────────────────────────────────────────────────

export const CameraStateSchema = z.object({
  position: z.tuple([z.number().finite(), z.number().finite(), z.number().finite()]),
  target: z.tuple([z.number().finite(), z.number().finite(), z.number().finite()]),
});

export const RoomOpeningSchema = z.object({
  id: z.string().min(1).max(128),
  type: z.enum(["door", "window"]),
  wallIndex: z.number().int().min(0).max(10),
  offsetCm: z.number().finite().min(15).max(800),
  elevationCm: z.number().finite().min(0).max(385),
  widthCm: z.number().finite().min(20).max(400),
  heightCm: z.number().finite().min(40).max(385),
  frameMaterialId: z.string().min(1).max(64),
});

export const RectangleDimensionsSchema = z.object({
  widthCm: z.number().finite().min(180).max(800),
  depthCm: z.number().finite().min(180).max(800),
});

export const LShapeDimensionsSchema = z.object({
  outerWidthCm: z.number().finite().min(180).max(800),
  outerDepthCm: z.number().finite().min(180).max(800),
  cutoutWidthCm: z.number().finite().min(90).max(600),
  cutoutDepthCm: z.number().finite().min(90).max(600),
  cutoutCorner: z.enum(["top-left", "top-right", "bottom-left", "bottom-right"]),
});

export const RoomSchema = z.object({
  id: z.string().min(1).max(128),
  presetType: z.enum(["rectangle", "l_shape"]),
  dimensions: z.union([RectangleDimensionsSchema, LShapeDimensionsSchema]),
  wallHeightCm: z.number().int().min(220).max(400).default(280),
  wallMaterialId: z.string().min(1).max(64),
  floorMaterialId: z.string().min(1).max(64),
  openings: z.array(RoomOpeningSchema).max(20, "Maks. 20 bukaan"),
});

export const LightingConfigSchema = z.object({
  id: z.string().min(1).max(128),
  mode: z.enum(["day", "night"]),
  sunAzimuthDeg: z.number().finite().min(0).max(360),
  sunElevationDeg: z.number().finite().min(15).max(75),
  ambientIntensity: z.number().finite().min(0).max(2),
  ambientColorHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
});

export const LightStateSchema = z
  .object({
    on: z.boolean(),
    intensity: z.number().finite().min(0).max(1),
    colorHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  })
  .nullable();

export const SceneObjectSchema = z.object({
  id: z.string().min(1).max(128),
  catalogAssetId: z.string().min(1).max(64),
  parentObjectId: z.string().nullable(),
  positionX: z.number().finite(),
  positionY: z.number().finite(),
  positionZ: z.number().finite(),
  rotationYDeg: z.number().finite(),
  customParams: safeJsonObject,
  materialOverrides: safeJsonObject,
  lightState: LightStateSchema,
});

// ── Root project export schema ────────────────────────────────────────────────
export const ProjectExportSchemaValidator = z.object({
  schemaVersion: z.literal("1.0.0"),
  id: z.string().min(1).max(128),
  name: z.string().min(1).max(120),
  createdAt: z.string(),
  updatedAt: z.string(),
  cameraState: CameraStateSchema,
  room: RoomSchema,
  lighting: LightingConfigSchema,
  objects: z.array(SceneObjectSchema).max(150, "Maks. 150 objek"),
});

export type ProjectExportSchema = z.infer<typeof ProjectExportSchemaValidator>;
export type RoomOpeningData = z.infer<typeof RoomOpeningSchema>;
export type RoomData = z.infer<typeof RoomSchema>;
export type LightingConfigData = z.infer<typeof LightingConfigSchema>;
export type SceneObjectData = z.infer<typeof SceneObjectSchema>;
export type LightStateData = z.infer<typeof LightStateSchema>;
export type CameraStateData = z.infer<typeof CameraStateSchema>;
export type RectDimensions = z.infer<typeof RectangleDimensionsSchema>;
export type LShapeDimensions = z.infer<typeof LShapeDimensionsSchema>;

// ── Clamp & strip helper ──────────────────────────────────────────────────────

function clampNum(val: number, min?: number, max?: number): number {
  let v = val;
  if (min !== undefined) v = Math.max(min, v);
  if (max !== undefined) v = Math.min(max, v);
  return v;
}

function sanitizeAndClampProject(project: ProjectExportSchema): ProjectExportSchema {
  const validObjectIds = new Set(project.objects.map((o) => o.id));

  const clampedObjects = project.objects
    .filter((obj) => Boolean(getAsset(obj.catalogAssetId)))
    .map((obj) => {
      const asset = getAsset(obj.catalogAssetId)!;
      const cleanParams: Record<string, unknown> = {};
      for (const pDef of asset.params) {
        if (pDef.key.endsWith("Material")) continue;
        const rawVal = obj.customParams[pDef.key];
        if (pDef.type === "number") {
          const num = typeof rawVal === "number" && Number.isFinite(rawVal) ? rawVal : Number(pDef.default);
          cleanParams[pDef.key] = clampNum(num, pDef.min, pDef.max);
        } else if (pDef.type === "boolean") {
          cleanParams[pDef.key] = typeof rawVal === "boolean" ? rawVal : Boolean(pDef.default);
        } else if (pDef.type === "select" && pDef.options && pDef.options.length > 0) {
          const validVals = new Set(pDef.options.map((o) => o.value));
          cleanParams[pDef.key] =
            typeof rawVal === "string" && validVals.has(rawVal) ? rawVal : pDef.default;
        }
      }

      const cleanMaterials: Record<string, string> = {};
      for (const slot of asset.slots) {
        const rawMat = obj.materialOverrides[slot];
        if (typeof rawMat === "string" && rawMat.length > 0 && rawMat.length <= 64) {
          cleanMaterials[slot] = rawMat;
        }
      }

      // Enforce max 1 level parent-child relation
      const parentId =
        obj.parentObjectId && validObjectIds.has(obj.parentObjectId) && obj.parentObjectId !== obj.id
          ? obj.parentObjectId
          : null;

      return {
        ...obj,
        parentObjectId: parentId,
        customParams: cleanParams,
        materialOverrides: cleanMaterials,
      };
    });

  return {
    ...project,
    objects: clampedObjects,
  };
}

// ── File validation guard ─────────────────────────────────────────────────────
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export type ValidationResult =
  | { success: true; data: ProjectExportSchema }
  | { success: false; errors: string[] };

export function validateProjectJson(
  raw: unknown,
  fileSizeBytes?: number
): ValidationResult {
  if (fileSizeBytes !== undefined && fileSizeBytes > MAX_FILE_SIZE_BYTES) {
    return { success: false, errors: ["File terlalu besar (maks. 5 MB)"] };
  }

  if (hasDangerousKeysDeep(raw)) {
    return { success: false, errors: ["Properti berbahaya terdeteksi"] };
  }

  const result = ProjectExportSchemaValidator.safeParse(raw);

  if (!result.success) {
    const errors = result.error.issues.map(
      (e) => `${e.path.map(String).join(".") || "root"} — ${e.message}`
    );
    return { success: false, errors };
  }

  if (result.data.objects.length > 150) {
    return { success: false, errors: ["Terlalu banyak objek (maks. 150)"] };
  }
  if (result.data.room.openings.length > 20) {
    return { success: false, errors: ["Terlalu banyak bukaan (maks. 20)"] };
  }

  return { success: true, data: sanitizeAndClampProject(result.data) };
}
