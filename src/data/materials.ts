// src/data/materials.ts
// Material palette — Clean Stylized / Architectural Matte
// All materials use MeshStandardMaterial roughness 0.65–0.95, no PBR textures.

export interface MaterialDef {
  id: string;
  name: string;
  category: "wood" | "solid" | "metal" | "fabric" | "floor" | "wall";
  colorHex: string;
  roughness: number;
  /** Optional subtle texture key (future-use, local only) */
  textureKey?: string;
}

export const MATERIALS: MaterialDef[] = [
  // ── Wood ───────────────────────────────────────────────────────────────────
  { id: "walnut",       name: "Kayu Walnut",  category: "wood",   colorHex: "#5C4033", roughness: 0.80 },
  { id: "oak",          name: "Kayu Oak",     category: "wood",   colorHex: "#A07850", roughness: 0.75 },
  { id: "pine",         name: "Kayu Pinus",   category: "wood",   colorHex: "#C8A87A", roughness: 0.72 },

  // ── Solid ──────────────────────────────────────────────────────────────────
  { id: "white_matte",  name: "Putih Matte",  category: "solid",  colorHex: "#F0EDE8", roughness: 0.90 },
  { id: "charcoal",     name: "Charcoal",     category: "solid",  colorHex: "#2E2E2E", roughness: 0.88 },
  { id: "slate_gray",   name: "Slate Gray",   category: "solid",  colorHex: "#6B7280", roughness: 0.85 },
  { id: "sand_beige",   name: "Sand Beige",   category: "solid",  colorHex: "#D6C9B0", roughness: 0.88 },

  // ── Metal ──────────────────────────────────────────────────────────────────
  { id: "steel_matte",  name: "Baja Matte",   category: "metal",  colorHex: "#8A9BA8", roughness: 0.65 },
  { id: "aluminum",     name: "Aluminium",    category: "metal",  colorHex: "#B8C4CC", roughness: 0.68 },
  { id: "black_metal",  name: "Metal Hitam",  category: "metal",  colorHex: "#1C1C1E", roughness: 0.70 },

  // ── Fabric ─────────────────────────────────────────────────────────────────
  { id: "fabric_gray",  name: "Kain Abu-abu", category: "fabric", colorHex: "#9CA3AF", roughness: 0.95 },
  { id: "fabric_navy",  name: "Kain Navy",    category: "fabric", colorHex: "#1E3A5F", roughness: 0.95 },
  { id: "fabric_olive", name: "Kain Olive",   category: "fabric", colorHex: "#6B7045", roughness: 0.95 },

  // ── Floor ──────────────────────────────────────────────────────────────────
  { id: "floor_oak",      name: "Lantai Oak",      category: "floor", colorHex: "#A07850", roughness: 0.78 },
  { id: "floor_concrete", name: "Lantai Beton",    category: "floor", colorHex: "#B0AFA8", roughness: 0.90 },
  { id: "floor_dark",     name: "Lantai Gelap",    category: "floor", colorHex: "#2A2420", roughness: 0.82 },

  // ── Wall ───────────────────────────────────────────────────────────────────
  { id: "wall_white", name: "Dinding Putih", category: "wall", colorHex: "#F5F3EE", roughness: 0.92 },
  { id: "wall_warm",  name: "Dinding Krem",  category: "wall", colorHex: "#E8DFD0", roughness: 0.90 },
  { id: "wall_dark",  name: "Dinding Gelap", category: "wall", colorHex: "#1E2433", roughness: 0.90 },

  // ── Frame (door/window) ────────────────────────────────────────────────────
  { id: "frame_white", name: "Kusen Putih", category: "solid", colorHex: "#F0EDE8", roughness: 0.88 },
  { id: "frame_wood",  name: "Kusen Kayu",  category: "wood",  colorHex: "#8B6340", roughness: 0.78 },
];

export const MATERIAL_BY_ID: Record<string, MaterialDef> = Object.fromEntries(
  MATERIALS.map((m) => [m.id, m])
);

export function getMaterial(id: string): MaterialDef {
  return MATERIAL_BY_ID[id] ?? MATERIALS[0];
}

// Default material IDs used by the room generator
export const DEFAULT_WALL_MATERIAL_ID = "wall_white";
export const DEFAULT_FLOOR_MATERIAL_ID = "floor_oak";
export const DEFAULT_FRAME_MATERIAL_ID = "frame_white";
