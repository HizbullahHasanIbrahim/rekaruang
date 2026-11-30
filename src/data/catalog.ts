// src/data/catalog.ts
// Asset catalog metadata for the 12 parametric generators.
// This file is the single source of truth for catalog IDs, categories,
// placement surfaces, parameter ranges, and slot definitions.

export type Category = "desk" | "chair" | "tech" | "storage" | "lighting";
export type PlacementSurface = "floor" | "wall" | "tabletop";

export interface ParamDef {
  key: string;
  label: string;
  type: "number" | "select" | "boolean";
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  options?: { value: string; label: string }[];
  default: number | string | boolean;
}

export interface CatalogAsset {
  id: string;
  name: string;
  category: Category;
  generatorKey: string;
  placementSurface: PlacementSurface;
  slots: string[];
  supportsLightSource: boolean;
  params: ParamDef[];
}

export const CATALOG: CatalogAsset[] = [
  // ── 1. Meja Kerja Persegi Panjang ──────────────────────────────────────────
  {
    id: "desk_rect",
    name: "Meja Kerja Persegi",
    category: "desk",
    generatorKey: "desk_rect",
    placementSurface: "floor",
    slots: ["top", "legs"],
    supportsLightSource: false,
    params: [
      { key: "widthCm",  label: "Lebar",   type: "number", min: 80,  max: 240, step: 1, unit: "cm", default: 140 },
      { key: "depthCm",  label: "Kedalaman", type: "number", min: 50, max: 100, step: 1, unit: "cm", default: 70  },
      { key: "heightCm", label: "Tinggi",  type: "number", min: 65,  max: 125, step: 1, unit: "cm", default: 75  },
      { key: "topMaterial",  label: "Material Permukaan", type: "select", options: [], default: "walnut" },
      { key: "legsMaterial", label: "Material Kaki",      type: "select", options: [], default: "black_metal" },
    ],
  },

  // ── 2. Meja Kerja Bentuk L ─────────────────────────────────────────────────
  {
    id: "desk_lshape",
    name: "Meja Kerja Bentuk L",
    category: "desk",
    generatorKey: "desk_lshape",
    placementSurface: "floor",
    slots: ["top", "legs"],
    supportsLightSource: false,
    params: [
      { key: "mainWidthCm",  label: "Lebar Utama",   type: "number", min: 120, max: 240, step: 1, unit: "cm", default: 160 },
      { key: "wingWidthCm",  label: "Lebar Sayap",   type: "number", min: 100, max: 200, step: 1, unit: "cm", default: 120 },
      { key: "depthCm",      label: "Kedalaman",     type: "number", min: 50,  max: 80,  step: 1, unit: "cm", default: 70  },
      { key: "heightCm",     label: "Tinggi",        type: "number", min: 65,  max: 125, step: 1, unit: "cm", default: 75  },
      { key: "wingDirection", label: "Arah Sayap",   type: "select", options: [
        { value: "left",  label: "Kiri"  },
        { value: "right", label: "Kanan" },
      ], default: "right" },
      { key: "topMaterial",  label: "Material Permukaan", type: "select", options: [], default: "walnut" },
      { key: "legsMaterial", label: "Material Kaki",      type: "select", options: [], default: "black_metal" },
    ],
  },

  // ── 3. Kursi Ergonomis ─────────────────────────────────────────────────────
  {
    id: "chair_ergo",
    name: "Kursi Ergonomis",
    category: "chair",
    generatorKey: "chair_ergo",
    placementSurface: "floor",
    slots: ["seat", "backrest", "frame"],
    supportsLightSource: false,
    params: [
      { key: "seatWidthCm", label: "Lebar Dudukan", type: "number", min: 45, max: 60, step: 1, unit: "cm", default: 50 },
      { key: "totalHeightCm", label: "Tinggi Total", type: "number", min: 95, max: 130, step: 1, unit: "cm", default: 115 },
      { key: "seatMaterial",     label: "Material Dudukan",  type: "select", options: [], default: "fabric_gray" },
      { key: "backrestMaterial", label: "Material Sandaran", type: "select", options: [], default: "fabric_gray" },
      { key: "frameMaterial",    label: "Material Rangka",   type: "select", options: [], default: "black_metal" },
    ],
  },

  // ── 4. Monitor Datar 16:9 ─────────────────────────────────────────────────
  {
    id: "monitor_flat",
    name: "Monitor Datar 16:9",
    category: "tech",
    generatorKey: "monitor_flat",
    placementSurface: "tabletop",
    slots: ["bezel", "stand"],
    supportsLightSource: false,
    params: [
      { key: "diagonalInch", label: "Diagonal Layar", type: "number", min: 22, max: 32, step: 1, unit: "\"", default: 27 },
      { key: "standHeightCm", label: "Tinggi Stand",  type: "number", min: 10, max: 25, step: 1, unit: "cm", default: 15 },
      { key: "screenOn",   label: "Layar Menyala", type: "boolean", default: true },
      { key: "screenBrightness", label: "Kecerahan Layar", type: "number", min: 0.1, max: 1.0, step: 0.05, default: 0.5 },
      { key: "bezelMaterial", label: "Material Bezel", type: "select", options: [], default: "charcoal" },
      { key: "standMaterial", label: "Material Stand", type: "select", options: [], default: "black_metal" },
    ],
  },

  // ── 5. Monitor Ultrawide 21:9 ─────────────────────────────────────────────
  {
    id: "monitor_ultra",
    name: "Monitor Ultrawide 21:9",
    category: "tech",
    generatorKey: "monitor_ultra",
    placementSurface: "tabletop",
    slots: ["bezel", "stand"],
    supportsLightSource: false,
    params: [
      { key: "diagonalInch", label: "Diagonal Layar", type: "number", min: 29, max: 49, step: 1, unit: "\"", default: 34 },
      { key: "standHeightCm", label: "Tinggi Stand",  type: "number", min: 10, max: 25, step: 1, unit: "cm", default: 15 },
      { key: "screenOn",   label: "Layar Menyala", type: "boolean", default: true },
      { key: "screenBrightness", label: "Kecerahan Layar", type: "number", min: 0.1, max: 1.0, step: 0.05, default: 0.5 },
      { key: "bezelMaterial", label: "Material Bezel", type: "select", options: [], default: "charcoal" },
      { key: "standMaterial", label: "Material Stand", type: "select", options: [], default: "black_metal" },
    ],
  },

  // ── 6. Laptop + Stand ─────────────────────────────────────────────────────
  {
    id: "laptop_stand",
    name: "Laptop + Stand",
    category: "tech",
    generatorKey: "laptop_stand",
    placementSurface: "tabletop",
    slots: ["chassis", "stand"],
    supportsLightSource: false,
    params: [
      { key: "diagonalInch", label: "Ukuran Layar",  type: "number", min: 13, max: 17, step: 1, unit: "\"", default: 15 },
      { key: "standAngle",   label: "Sudut Stand",   type: "select", options: [
        { value: "flat",    label: "Datar"  },
        { value: "tilted",  label: "Miring" },
      ], default: "tilted" },
      { key: "screenOn",   label: "Layar Menyala", type: "boolean", default: true },
      { key: "screenBrightness", label: "Kecerahan", type: "number", min: 0.1, max: 1.0, step: 0.05, default: 0.5 },
      { key: "chassisMaterial", label: "Material Casing", type: "select", options: [], default: "aluminum" },
      { key: "standMaterial",   label: "Material Stand",  type: "select", options: [], default: "steel_matte" },
    ],
  },

  // ── 7. PC Tower ───────────────────────────────────────────────────────────
  {
    id: "pc_tower",
    name: "PC Tower",
    category: "tech",
    generatorKey: "pc_tower",
    placementSurface: "floor",
    slots: ["body", "accent"],
    supportsLightSource: true,
    params: [
      { key: "size", label: "Ukuran", type: "select", options: [
        { value: "sff",        label: "SFF"       },
        { value: "mid_tower",  label: "Mid-Tower"  },
        { value: "full_tower", label: "Full-Tower" },
      ], default: "mid_tower" },
      { key: "glowOn",        label: "LED Menyala",    type: "boolean", default: false },
      { key: "glowIntensity", label: "Intensitas LED", type: "number", min: 0.1, max: 1.0, step: 0.05, default: 0.5 },
      { key: "bodyMaterial",   label: "Material Bodi",   type: "select", options: [], default: "charcoal" },
      { key: "accentMaterial", label: "Material Aksen",  type: "select", options: [], default: "black_metal" },
    ],
  },

  // ── 8. Laci Bawah Meja ────────────────────────────────────────────────────
  {
    id: "drawer_unit",
    name: "Laci Bawah Meja",
    category: "storage",
    generatorKey: "drawer_unit",
    placementSurface: "floor",
    slots: ["body", "front"],
    supportsLightSource: false,
    params: [
      { key: "widthCm",  label: "Lebar",      type: "number", min: 35, max: 60, step: 1, unit: "cm", default: 42 },
      { key: "depthCm",  label: "Kedalaman",  type: "number", min: 45, max: 65, step: 1, unit: "cm", default: 55 },
      { key: "heightCm", label: "Tinggi",     type: "number", min: 55, max: 72, step: 1, unit: "cm", default: 60 },
      { key: "drawerCount", label: "Jumlah Laci", type: "number", min: 2, max: 4, step: 1, default: 3 },
      { key: "bodyMaterial",  label: "Material Bodi",  type: "select", options: [], default: "white_matte" },
      { key: "frontMaterial", label: "Material Muka",  type: "select", options: [], default: "walnut" },
    ],
  },

  // ── 9. Rak Buku ───────────────────────────────────────────────────────────
  {
    id: "bookshelf",
    name: "Rak Buku",
    category: "storage",
    generatorKey: "bookshelf",
    placementSurface: "floor",
    slots: ["frame", "shelves"],
    supportsLightSource: false,
    params: [
      { key: "widthCm",   label: "Lebar",    type: "number", min: 50,  max: 180, step: 1, unit: "cm", default: 80  },
      { key: "depthCm",   label: "Kedalaman",type: "number", min: 25,  max: 45,  step: 1, unit: "cm", default: 30  },
      { key: "heightCm",  label: "Tinggi",   type: "number", min: 80,  max: 220, step: 1, unit: "cm", default: 180 },
      { key: "shelfCount",label: "Tingkat",  type: "number", min: 2,   max: 6,   step: 1,            default: 4   },
      { key: "frameMaterial",   label: "Material Rangka", type: "select", options: [], default: "walnut" },
      { key: "shelvesMaterial", label: "Material Rak",    type: "select", options: [], default: "walnut" },
    ],
  },

  // ── 10. Rak Dinding ───────────────────────────────────────────────────────
  {
    id: "wall_shelf",
    name: "Rak Dinding",
    category: "storage",
    generatorKey: "wall_shelf",
    placementSurface: "wall",
    slots: ["board"],
    supportsLightSource: false,
    params: [
      { key: "widthCm",     label: "Lebar",           type: "number", min: 40,  max: 180, step: 1, unit: "cm", default: 80  },
      { key: "depthCm",     label: "Kedalaman",       type: "number", min: 15,  max: 30,  step: 1, unit: "cm", default: 20  },
      { key: "elevationCm", label: "Ketinggian",      type: "number", min: 80,  max: 200, step: 1, unit: "cm", default: 150 },
      { key: "boardMaterial", label: "Material Papan", type: "select", options: [], default: "walnut" },
    ],
  },

  // ── 11. Lampu Meja ────────────────────────────────────────────────────────
  {
    id: "lamp_desk",
    name: "Lampu Meja",
    category: "lighting",
    generatorKey: "lamp_desk",
    placementSurface: "tabletop",
    slots: ["shade", "base"],
    supportsLightSource: true,
    params: [
      { key: "heightCm",    label: "Tinggi",         type: "number", min: 30,  max: 60,  step: 1, unit: "cm", default: 45  },
      { key: "lightOn",     label: "Lampu Menyala",  type: "boolean", default: false },
      { key: "intensity",   label: "Intensitas",     type: "number", min: 0.1, max: 1.0, step: 0.05, default: 0.6 },
      { key: "colorPreset", label: "Warna",          type: "select", options: [
        { value: "warm",    label: "Hangat"  },
        { value: "neutral", label: "Netral"  },
        { value: "cool",    label: "Dingin"  },
      ], default: "warm" },
      { key: "shadeMaterial", label: "Material Kap",  type: "select", options: [], default: "white_matte" },
      { key: "baseMaterial",  label: "Material Alas", type: "select", options: [], default: "black_metal" },
    ],
  },

  // ── 12. Lampu Berdiri ─────────────────────────────────────────────────────
  {
    id: "lamp_floor",
    name: "Lampu Berdiri",
    category: "lighting",
    generatorKey: "lamp_floor",
    placementSurface: "floor",
    slots: ["shade", "pole"],
    supportsLightSource: true,
    params: [
      { key: "heightCm",    label: "Tinggi",         type: "number", min: 120, max: 190, step: 1, unit: "cm", default: 160 },
      { key: "lightOn",     label: "Lampu Menyala",  type: "boolean", default: false },
      { key: "intensity",   label: "Intensitas",     type: "number", min: 0.1, max: 1.0, step: 0.05, default: 0.6 },
      { key: "colorPreset", label: "Warna",          type: "select", options: [
        { value: "warm",    label: "Hangat" },
        { value: "neutral", label: "Netral" },
        { value: "cool",    label: "Dingin" },
      ], default: "warm" },
      { key: "shadeMaterial", label: "Material Kap",  type: "select", options: [], default: "white_matte" },
      { key: "poleMaterial",  label: "Material Tiang", type: "select", options: [], default: "steel_matte" },
    ],
  },
];

export const CATALOG_BY_ID: Record<string, CatalogAsset> = Object.fromEntries(
  CATALOG.map((a) => [a.id, a])
);

export function getAsset(id: string): CatalogAsset | undefined {
  return CATALOG_BY_ID[id];
}
