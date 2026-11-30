// src/engine/spatial/placement.ts
// Pure spatial math (in centimetres) for:
// - Room boundary clamping (rectangle & l_shape)
// - Desk tabletop hit-testing & parent-child local coordinate conversion
// - Child clamping when desk dimensions change
// - Wall snapping for wall_shelf

import type {
  RoomData,
  RectDimensions,
  LShapeDimensions,
  SceneObjectData,
} from "@/schemas/project.schema";
import { getRoomWalls } from "@/engine/room/RoomGenerator";
import { CM_TO_M } from "@/lib/constants";

/** Snap value to step (default 5 cm) */
export function snapCm(val: number, step = 5): number {
  return Math.round(val / step) * step;
}

/** Clamp (xCm, zCm) inside the room boundary with an inner margin */
export function clampToRoomCm(
  room: RoomData,
  xCm: number,
  zCm: number,
  marginCm = 20
): { xCm: number; zCm: number; clamped: boolean } {
  if (room.presetType === "rectangle") {
    const dims = room.dimensions as RectDimensions;
    const halfW = (dims.widthCm ?? 300) / 2 - marginCm;
    const halfD = (dims.depthCm ?? 300) / 2 - marginCm;
    const nx = Math.max(-halfW, Math.min(halfW, xCm));
    const nz = Math.max(-halfD, Math.min(halfD, zCm));
    return { xCm: nx, zCm: nz, clamped: nx !== xCm || nz !== zCm };
  }

  // L-Shape room clamping
  const dims = room.dimensions as LShapeDimensions;
  const ow = dims.outerWidthCm ?? 500;
  const od = dims.outerDepthCm ?? 500;
  const cw = Math.min(dims.cutoutWidthCm ?? 250, ow - 90);
  const cd = Math.min(dims.cutoutDepthCm ?? 250, od - 90);

  const halfOW = ow / 2 - marginCm;
  const halfOD = od / 2 - marginCm;
  let nx = Math.max(-halfOW, Math.min(halfOW, xCm));
  let nz = Math.max(-halfOD, Math.min(halfOD, zCm));

  // Push out of cutout quadrant if inside cutout
  const cutXMin = ow / 2 - cw - marginCm;
  const cutXMax = -(ow / 2 - cw - marginCm);
  const cutZMin = od / 2 - cd - marginCm;
  const cutZMax = -(od / 2 - cd - marginCm);

  if (dims.cutoutCorner === "top-right" && nx > cutXMin && nz > cutZMin) {
    const dx = nx - cutXMin;
    const dz = nz - cutZMin;
    if (dx < dz) nx = cutXMin;
    else nz = cutZMin;
  } else if (dims.cutoutCorner === "top-left" && nx < cutXMax && nz > cutZMin) {
    const dx = cutXMax - nx;
    const dz = nz - cutZMin;
    if (dx < dz) nx = cutXMax;
    else nz = cutZMin;
  } else if (dims.cutoutCorner === "bottom-right" && nx > cutXMin && nz < cutZMax) {
    const dx = nx - cutXMin;
    const dz = cutZMax - nz;
    if (dx < dz) nx = cutXMin;
    else nz = cutZMax;
  } else if (dims.cutoutCorner === "bottom-left" && nx < cutXMax && nz < cutZMax) {
    const dx = cutXMax - nx;
    const dz = cutZMax - nz;
    if (dx < dz) nx = cutXMax;
    else nz = cutZMax;
  }

  return { xCm: nx, zCm: nz, clamped: nx !== xCm || nz !== zCm };
}

/** Check if a local (lx, lz) cm coordinate lies on a desk's surface */
export function isPointOnDeskLocal(
  desk: SceneObjectData,
  localXCm: number,
  localZCm: number,
  padCm = 5
): boolean {
  if (desk.catalogAssetId === "desk_rect") {
    const hw = Number(desk.customParams.widthCm ?? 140) / 2 + padCm;
    const hd = Number(desk.customParams.depthCm ?? 70) / 2 + padCm;
    return Math.abs(localXCm) <= hw && Math.abs(localZCm) <= hd;
  }
  if (desk.catalogAssetId === "desk_lshape") {
    const mw = Number(desk.customParams.mainWidthCm ?? 160);
    const ww = Number(desk.customParams.wingWidthCm ?? 120);
    const d = Number(desk.customParams.depthCm ?? 70);
    const dir = String(desk.customParams.wingDirection ?? "right") === "right" ? 1 : -1;

    // Main segment
    if (Math.abs(localXCm) <= mw / 2 + padCm && Math.abs(localZCm) <= d / 2 + padCm) {
      return true;
    }
    // Wing segment
    const wingExt = Math.max(20, ww - d);
    const wingCx = dir * (mw / 2 - d / 2);
    const wingCz = d / 2 + wingExt / 2;
    if (
      Math.abs(localXCm - wingCx) <= d / 2 + padCm &&
      Math.abs(localZCm - wingCz) <= wingExt / 2 + padCm
    ) {
      return true;
    }
  }
  return false;
}

/** Clamp a child object's local coordinates (cm) to stay inside its parent desk */
export function clampLocalToDesk(
  desk: SceneObjectData,
  localXCm: number,
  localZCm: number,
  marginCm = 8
): { xCm: number; zCm: number } {
  if (desk.catalogAssetId === "desk_rect") {
    const hw = Math.max(10, Number(desk.customParams.widthCm ?? 140) / 2 - marginCm);
    const hd = Math.max(10, Number(desk.customParams.depthCm ?? 70) / 2 - marginCm);
    return {
      xCm: Math.max(-hw, Math.min(hw, localXCm)),
      zCm: Math.max(-hd, Math.min(hd, localZCm)),
    };
  }
  if (desk.catalogAssetId === "desk_lshape") {
    const mw = Number(desk.customParams.mainWidthCm ?? 160);
    const ww = Number(desk.customParams.wingWidthCm ?? 120);
    const d = Number(desk.customParams.depthCm ?? 70);
    const dir = String(desk.customParams.wingDirection ?? "right") === "right" ? 1 : -1;

    // Check which segment is closer: main vs wing
    const wingExt = Math.max(20, ww - d);
    const wingCx = dir * (mw / 2 - d / 2);
    const wingCz = d / 2 + wingExt / 2;

    const mainClampedX = Math.max(-(mw / 2 - marginCm), Math.min(mw / 2 - marginCm, localXCm));
    const mainClampedZ = Math.max(-(d / 2 - marginCm), Math.min(d / 2 - marginCm, localZCm));
    const mainDist = (localXCm - mainClampedX) ** 2 + (localZCm - mainClampedZ) ** 2;

    const wingClampedX = Math.max(
      wingCx - (d / 2 - marginCm),
      Math.min(wingCx + (d / 2 - marginCm), localXCm)
    );
    const wingClampedZ = Math.max(
      wingCz - (wingExt / 2 - marginCm),
      Math.min(wingCz + (wingExt / 2 - marginCm), localZCm)
    );
    const wingDist = (localXCm - wingClampedX) ** 2 + (localZCm - wingClampedZ) ** 2;

    if (wingDist < mainDist) {
      return { xCm: wingClampedX, zCm: wingClampedZ };
    }
    return { xCm: mainClampedX, zCm: mainClampedZ };
  }
  return { xCm: localXCm, zCm: localZCm };
}

/** Convert world (xCm, zCm) to desk local (lx, lz) given desk.rotationYDeg */
export function worldToDeskLocal(
  desk: SceneObjectData,
  worldXCm: number,
  worldZCm: number
): { localXCm: number; localZCm: number } {
  const dx = worldXCm - desk.positionX;
  const dz = worldZCm - desk.positionZ;
  const rad = (-desk.rotationYDeg * Math.PI) / 180;
  // Three.js rotation Y: x' = x cos + z sin, z' = -x sin + z cos
  return {
    localXCm: dx * Math.cos(rad) + dz * Math.sin(rad),
    localZCm: -dx * Math.sin(rad) + dz * Math.cos(rad),
  };
}

/** Convert desk local (lx, lz) to world (wx, wz) given desk.rotationYDeg */
export function deskLocalToWorld(
  desk: SceneObjectData,
  localXCm: number,
  localZCm: number
): { worldXCm: number; worldZCm: number } {
  const rad = (desk.rotationYDeg * Math.PI) / 180;
  return {
    worldXCm: desk.positionX + localXCm * Math.cos(rad) + localZCm * Math.sin(rad),
    worldZCm: desk.positionZ - localXCm * Math.sin(rad) + localZCm * Math.cos(rad),
  };
}

/** Find a desk under world (xCm, zCm), returning the desk and local coords */
export function findDeskAtPoint(
  objects: SceneObjectData[],
  worldXCm: number,
  worldZCm: number
): { desk: SceneObjectData; localXCm: number; localZCm: number } | null {
  for (const obj of objects) {
    if (obj.catalogAssetId !== "desk_rect" && obj.catalogAssetId !== "desk_lshape") {
      continue;
    }
    const { localXCm, localZCm } = worldToDeskLocal(obj, worldXCm, worldZCm);
    if (isPointOnDeskLocal(obj, localXCm, localZCm)) {
      return { desk: obj, localXCm, localZCm };
    }
  }
  return null;
}

/** Snap a wall_shelf to the nearest wall segment in the room */
export function snapToNearestWall(
  room: RoomData,
  worldXCm: number,
  worldZCm: number,
  shelfWidthCm: number,
  shelfDepthCm: number
): { xCm: number; zCm: number; rotationYDeg: number } {
  const walls = getRoomWalls(room);
  const wx = worldXCm * CM_TO_M;
  const wz = worldZCm * CM_TO_M;

  let bestDist = Infinity;
  let bestRes = { xCm: worldXCm, zCm: worldZCm, rotationYDeg: 0 };

  for (const w of walls) {
    const dx = wx - w.x0;
    const dz = wz - w.z0;
    const proj = dx * w.ux + dz * w.uz;
    const marginM = (shelfWidthCm / 2 + 5) * CM_TO_M;
    const clampedProj = Math.max(marginM, Math.min(w.lengthM - marginM, proj));
    const px = w.x0 + clampedProj * w.ux;
    const pz = w.z0 + clampedProj * w.uz;
    const dist = Math.hypot(wx - px, wz - pz);

    if (dist < bestDist) {
      bestDist = dist;
      const offsetM = (shelfDepthCm / 2 + 3) * CM_TO_M;
      const finalX = px + w.nx * offsetM;
      const finalZ = pz + w.nz * offsetM;
      const rotYDeg = Math.round((Math.atan2(w.nx, w.nz) * 180) / Math.PI);
      bestRes = {
        xCm: Math.round(finalX / CM_TO_M),
        zCm: Math.round(finalZ / CM_TO_M),
        rotationYDeg: rotYDeg,
      };
    }
  }

  return bestRes;
}
