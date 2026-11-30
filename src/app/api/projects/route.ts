// src/app/api/projects/route.ts
// GET  /api/projects  — list all projects
// POST /api/projects  — create / upsert a project
// DELETE /api/projects — delete all projects (admin)

import type { NextRequest } from "next/server";
import { getDb } from "@/db";
import { projects, rooms, roomOpenings, lightingConfigs, sceneObjects } from "@/db/schema";
import { validateProjectJson } from "@/schemas/project.schema";
import { desc, eq } from "drizzle-orm";

// ── GET /api/projects ─────────────────────────────────────────────────────────
export async function GET() {
  try {
    const db = getDb();
    const rows = await db
      .select({
        id: projects.id,
        name: projects.name,
        schemaVersion: projects.schemaVersion,
        thumbnailBlob: projects.thumbnailBlob,
        createdAt: projects.createdAt,
        updatedAt: projects.updatedAt,
      })
      .from(projects)
      .orderBy(desc(projects.updatedAt));

    return Response.json(rows);
  } catch (err) {
    console.error("[GET /api/projects]", err);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}

// ── POST /api/projects ────────────────────────────────────────────────────────
export async function POST(request: NextRequest) {
  try {
    const contentLength = Number(request.headers.get("content-length") ?? 0);
    if (contentLength > 5 * 1024 * 1024) {
      return Response.json({ error: "File terlalu besar (maks. 5 MB)" }, { status: 413 });
    }

    const body = await request.json();
    const validation = validateProjectJson(body.project, contentLength);
    if (!validation.success) {
      return Response.json({ errors: validation.errors }, { status: 422 });
    }

    const { data: proj } = validation;
    const db = getDb();
    const thumbnailBlob: string | null = body.thumbnailBlob ?? null;

    await db.transaction(async (tx) => {
      // Upsert project
      await tx
        .insert(projects)
        .values({
          id: proj.id,
          schemaVersion: proj.schemaVersion,
          name: proj.name,
          thumbnailBlob,
          cameraState: proj.cameraState,
        })
        .onDuplicateKeyUpdate({
          set: {
            name: proj.name,
            thumbnailBlob,
            cameraState: proj.cameraState,
          },
        });

      // Upsert room
      await tx
        .insert(rooms)
        .values({
          id: proj.room.id,
          projectId: proj.id,
          presetType: proj.room.presetType,
          dimensions: proj.room.dimensions,
          wallHeightCm: proj.room.wallHeightCm,
          wallMaterialId: proj.room.wallMaterialId,
          floorMaterialId: proj.room.floorMaterialId,
        })
        .onDuplicateKeyUpdate({
          set: {
            presetType: proj.room.presetType,
            dimensions: proj.room.dimensions,
            wallHeightCm: proj.room.wallHeightCm,
            wallMaterialId: proj.room.wallMaterialId,
            floorMaterialId: proj.room.floorMaterialId,
          },
        });

      // Replace openings
      await tx.delete(roomOpenings).where(eq(roomOpenings.roomId, proj.room.id));
      if (proj.room.openings.length > 0) {
        await tx.insert(roomOpenings).values(
          proj.room.openings.map((o) => ({
            id: o.id,
            roomId: proj.room.id,
            type: o.type,
            wallIndex: o.wallIndex,
            offsetCm: Math.round(o.offsetCm),
            elevationCm: Math.round(o.elevationCm),
            widthCm: Math.round(o.widthCm),
            heightCm: Math.round(o.heightCm),
            frameMaterialId: o.frameMaterialId,
          }))
        );
      }

      // Upsert lighting
      await tx
        .insert(lightingConfigs)
        .values({
          id: proj.lighting.id,
          projectId: proj.id,
          mode: proj.lighting.mode,
          sunAzimuthDeg: Math.round(proj.lighting.sunAzimuthDeg),
          sunElevationDeg: Math.round(proj.lighting.sunElevationDeg),
          ambientIntensity: Math.round(proj.lighting.ambientIntensity * 100),
          ambientColorHex: proj.lighting.ambientColorHex,
        })
        .onDuplicateKeyUpdate({
          set: {
            mode: proj.lighting.mode,
            sunAzimuthDeg: Math.round(proj.lighting.sunAzimuthDeg),
            sunElevationDeg: Math.round(proj.lighting.sunElevationDeg),
            ambientIntensity: Math.round(proj.lighting.ambientIntensity * 100),
            ambientColorHex: proj.lighting.ambientColorHex,
          },
        });

      // Replace scene objects
      await tx.delete(sceneObjects).where(eq(sceneObjects.projectId, proj.id));
      if (proj.objects.length > 0) {
        await tx.insert(sceneObjects).values(
          proj.objects.map((o) => ({
            id: o.id,
            projectId: proj.id,
            catalogAssetId: o.catalogAssetId,
            parentObjectId: o.parentObjectId ?? null,
            positionX: o.positionX,
            positionY: o.positionY,
            positionZ: o.positionZ,
            rotationYDeg: o.rotationYDeg,
            customParams: o.customParams,
            materialOverrides: o.materialOverrides,
            lightState: o.lightState ?? null,
          }))
        );
      }
    });

    return Response.json({ id: proj.id }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/projects]", err);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}

// ── DELETE /api/projects ──────────────────────────────────────────────────────
export async function DELETE() {
  try {
    const db = getDb();
    await db.delete(projects);
    return Response.json({ ok: true });
  } catch (err) {
    console.error("[DELETE /api/projects]", err);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
