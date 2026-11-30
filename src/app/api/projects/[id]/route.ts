// src/app/api/projects/[id]/route.ts
// GET    /api/projects/[id] — load a single project
// PUT    /api/projects/[id] — update project (same logic as POST)
// DELETE /api/projects/[id] — delete project

import type { NextRequest } from "next/server";
import { getDb } from "@/db";
import {
  projects,
  rooms,
  roomOpenings,
  lightingConfigs,
  sceneObjects,
} from "@/db/schema";
import { validateProjectJson } from "@/schemas/project.schema";
import { eq } from "drizzle-orm";

type RouteContext = { params: Promise<{ id: string }> };

// ── GET /api/projects/[id] ────────────────────────────────────────────────────
export async function GET(_req: NextRequest, { params }: RouteContext) {
  try {
    const { id } = await params;
    const db = getDb();

    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, id));
    if (!project) {
      return Response.json({ error: "Not found" }, { status: 404 });
    }

    const [room] = await db.select().from(rooms).where(eq(rooms.projectId, id));
    const openings = room
      ? await db.select().from(roomOpenings).where(eq(roomOpenings.roomId, room.id))
      : [];
    const [lighting] = await db
      .select()
      .from(lightingConfigs)
      .where(eq(lightingConfigs.projectId, id));
    const objects = await db
      .select()
      .from(sceneObjects)
      .where(eq(sceneObjects.projectId, id));

    const data = {
      schemaVersion: project.schemaVersion,
      id: project.id,
      name: project.name,
      createdAt: project.createdAt.toISOString(),
      updatedAt: project.updatedAt.toISOString(),
      cameraState: project.cameraState ?? { position: [4, 3.5, 4] as [number,number,number], target: [0, 0.8, 0] as [number,number,number] },
      room: {
        id: room?.id ?? id,
        presetType: (room?.presetType ?? "rectangle") as "rectangle" | "l_shape",
        dimensions: room?.dimensions ?? { widthCm: 300, depthCm: 300 },
        wallHeightCm: room?.wallHeightCm ?? 280,
        wallMaterialId: room?.wallMaterialId ?? "wall_white",
        floorMaterialId: room?.floorMaterialId ?? "floor_oak",
        openings: openings.map((o) => ({
          id: o.id,
          type: o.type as "door" | "window",
          wallIndex: o.wallIndex,
          offsetCm: o.offsetCm,
          elevationCm: o.elevationCm,
          widthCm: o.widthCm,
          heightCm: o.heightCm,
          frameMaterialId: o.frameMaterialId,
        })),
      },
      lighting: {
        id: lighting?.id ?? id,
        mode: (lighting?.mode ?? "day") as "day" | "night",
        sunAzimuthDeg: lighting?.sunAzimuthDeg ?? 180,
        sunElevationDeg: lighting?.sunElevationDeg ?? 45,
        ambientIntensity: (lighting?.ambientIntensity ?? 40) / 100,
        ambientColorHex: lighting?.ambientColorHex ?? "#B8D4F0",
      },
      objects: objects.map((o) => ({
        id: o.id,
        catalogAssetId: o.catalogAssetId,
        parentObjectId: o.parentObjectId ?? null,
        positionX: o.positionX,
        positionY: o.positionY,
        positionZ: o.positionZ,
        rotationYDeg: o.rotationYDeg,
        customParams: o.customParams as Record<string, unknown>,
        materialOverrides: o.materialOverrides as Record<string, unknown>,
        lightState: o.lightState as { on: boolean; intensity: number; colorHex: string } | null,
      })),
    };

    return Response.json({ data });
  } catch (err) {
    console.error("[GET /api/projects/[id]]", err);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}

// ── PUT /api/projects/[id] ────────────────────────────────────────────────────
export async function PUT(request: NextRequest, { params }: RouteContext) {
  try {
    const { id } = await params;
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
    if (proj.id !== id) {
      return Response.json({ error: "ID mismatch" }, { status: 400 });
    }

    const db = getDb();
    const thumbnailBlob: string | null = body.thumbnailBlob ?? null;

    await db.transaction(async (tx) => {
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
          set: { name: proj.name, thumbnailBlob, cameraState: proj.cameraState },
        });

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

    return Response.json({ ok: true });
  } catch (err) {
    console.error("[PUT /api/projects/[id]]", err);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}

// ── DELETE /api/projects/[id] ─────────────────────────────────────────────────
export async function DELETE(_req: NextRequest, { params }: RouteContext) {
  try {
    const { id } = await params;
    const db = getDb();
    await db.delete(projects).where(eq(projects.id, id));
    return Response.json({ ok: true });
  } catch (err) {
    console.error("[DELETE /api/projects/[id]]", err);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
