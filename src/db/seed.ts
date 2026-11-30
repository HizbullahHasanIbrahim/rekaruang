// src/db/seed.ts
// Run with: npx tsx src/db/seed.ts
// Seeds asset_catalog and materials tables.

import { config } from "dotenv";
config({ path: ".env.local" });

import { getDb } from "./index";
import { assetCatalog, materials } from "./schema";
import { CATALOG } from "@/data/catalog";
import { MATERIALS } from "@/data/materials";

async function main() {
  const db = getDb();

  console.log("Seeding materials...");
  await db
    .insert(materials)
    .values(
      MATERIALS.map((m) => ({
        id: m.id,
        name: m.name,
        category: m.category,
        colorHex: m.colorHex,
        roughness: Math.round(m.roughness * 100),
        textureKey: m.textureKey ?? null,
      }))
    )
    .onDuplicateKeyUpdate({
      set: { name: sql`VALUES(name)`, colorHex: sql`VALUES(color_hex)`, roughness: sql`VALUES(roughness)` },
    });

  console.log("Seeding asset catalog...");
  await db
    .insert(assetCatalog)
    .values(
      CATALOG.map((a) => ({
        id: a.id,
        name: a.name,
        category: a.category,
        generatorKey: a.generatorKey,
        placementSurface: a.placementSurface,
        paramSchema: a.params,
        supportsLightSource: a.supportsLightSource,
      }))
    )
    .onDuplicateKeyUpdate({
      set: { name: sql`VALUES(name)` },
    });

  console.log("Seed selesai!");
  process.exit(0);
}

import { sql } from "drizzle-orm";

main().catch((err) => {
  console.error("Seed gagal:", err);
  process.exit(1);
});
