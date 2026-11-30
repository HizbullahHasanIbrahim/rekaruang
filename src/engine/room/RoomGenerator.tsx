'use client';
// src/engine/room/RoomGenerator.tsx
// Procedural room geometry with real wall openings (segmented panels).
// Supports 'rectangle' and 'l_shape' presets.

import React, { useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { CM_TO_M, BOARD_THICKNESS_CM } from '@/lib/constants';
import { getMaterial } from '@/data/materials';
import type { RoomData, RoomOpeningData, RectDimensions, LShapeDimensions } from '@/schemas/project.schema';

// ── Types ─────────────────────────────────────────────────────────────────────

interface WallSegment {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  rotY: number;
}

export interface WallDef {
  idx: number;
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  lengthM: number;
  lengthCm: number;
  /** Unit tangent from (x0,z0) to (x1,z1) */
  ux: number;
  uz: number;
  /** Inward normal pointing into the room */
  nx: number;
  nz: number;
  rotY: number;
}

// ── Pure room geometry helpers (usable outside Three.js) ─────────────────────

export function getRoomWalls(room: RoomData): WallDef[] {
  const raw: { x0: number; z0: number; x1: number; z1: number; idx: number }[] = [];

  if (room.presetType === 'rectangle') {
    const dims = room.dimensions as RectDimensions;
    const W = (dims.widthCm ?? 300) * CM_TO_M;
    const D = (dims.depthCm ?? 300) * CM_TO_M;
    // Clockwise from front-left when looking from +Y down (+X right, +Z front/down)
    raw.push(
      { x0: -W / 2, z0:  D / 2, x1:  W / 2, z1:  D / 2, idx: 0 }, // front (+Z)
      { x0:  W / 2, z0:  D / 2, x1:  W / 2, z1: -D / 2, idx: 1 }, // right (+X)
      { x0:  W / 2, z0: -D / 2, x1: -W / 2, z1: -D / 2, idx: 2 }, // back  (-Z)
      { x0: -W / 2, z0: -D / 2, x1: -W / 2, z1:  D / 2, idx: 3 }, // left  (-X)
    );
  } else {
    const dims = room.dimensions as LShapeDimensions;
    const OW = (dims.outerWidthCm ?? 500) * CM_TO_M;
    const OD = (dims.outerDepthCm ?? 500) * CM_TO_M;
    const CW = Math.min((dims.cutoutWidthCm ?? 250) * CM_TO_M, OW - 0.9);
    const CD = Math.min((dims.cutoutDepthCm ?? 250) * CM_TO_M, OD - 0.9);

    switch (dims.cutoutCorner) {
      case 'top-right':
        raw.push(
          { x0: -OW / 2,      z0:  OD / 2,      x1: OW / 2 - CW, z1:  OD / 2,      idx: 0 },
          { x0:  OW / 2 - CW, z0:  OD / 2,      x1: OW / 2 - CW, z1:  OD / 2 - CD, idx: 1 },
          { x0:  OW / 2 - CW, z0:  OD / 2 - CD, x1: OW / 2,      z1:  OD / 2 - CD, idx: 2 },
          { x0:  OW / 2,      z0:  OD / 2 - CD, x1: OW / 2,      z1: -OD / 2,      idx: 3 },
          { x0:  OW / 2,      z0: -OD / 2,      x1: -OW / 2,     z1: -OD / 2,      idx: 4 },
          { x0: -OW / 2,      z0: -OD / 2,      x1: -OW / 2,     z1:  OD / 2,      idx: 5 },
        );
        break;
      case 'top-left':
        raw.push(
          { x0: -OW / 2 + CW, z0:  OD / 2,      x1:  OW / 2,      z1:  OD / 2,      idx: 0 },
          { x0:  OW / 2,      z0:  OD / 2,      x1:  OW / 2,      z1: -OD / 2,      idx: 1 },
          { x0:  OW / 2,      z0: -OD / 2,      x1: -OW / 2,      z1: -OD / 2,      idx: 2 },
          { x0: -OW / 2,      z0: -OD / 2,      x1: -OW / 2,      z1:  OD / 2 - CD, idx: 3 },
          { x0: -OW / 2,      z0:  OD / 2 - CD, x1: -OW / 2 + CW, z1:  OD / 2 - CD, idx: 4 },
          { x0: -OW / 2 + CW, z0:  OD / 2 - CD, x1: -OW / 2 + CW, z1:  OD / 2,      idx: 5 },
        );
        break;
      case 'bottom-right':
        raw.push(
          { x0: -OW / 2,      z0:  OD / 2,      x1:  OW / 2,      z1:  OD / 2,      idx: 0 },
          { x0:  OW / 2,      z0:  OD / 2,      x1:  OW / 2,      z1: -OD / 2 + CD, idx: 1 },
          { x0:  OW / 2,      z0: -OD / 2 + CD, x1:  OW / 2 - CW, z1: -OD / 2 + CD, idx: 2 },
          { x0:  OW / 2 - CW, z0: -OD / 2 + CD, x1:  OW / 2 - CW, z1: -OD / 2,      idx: 3 },
          { x0:  OW / 2 - CW, z0: -OD / 2,      x1: -OW / 2,      z1: -OD / 2,      idx: 4 },
          { x0: -OW / 2,      z0: -OD / 2,      x1: -OW / 2,      z1:  OD / 2,      idx: 5 },
        );
        break;
      default: // bottom-left
        raw.push(
          { x0: -OW / 2,      z0:  OD / 2,      x1:  OW / 2,      z1:  OD / 2,      idx: 0 },
          { x0:  OW / 2,      z0:  OD / 2,      x1:  OW / 2,      z1: -OD / 2,      idx: 1 },
          { x0:  OW / 2,      z0: -OD / 2,      x1: -OW / 2 + CW, z1: -OD / 2,      idx: 2 },
          { x0: -OW / 2 + CW, z0: -OD / 2,      x1: -OW / 2 + CW, z1: -OD / 2 + CD, idx: 3 },
          { x0: -OW / 2 + CW, z0: -OD / 2 + CD, x1: -OW / 2,      z1: -OD / 2 + CD, idx: 4 },
          { x0: -OW / 2,      z0: -OD / 2 + CD, x1: -OW / 2,      z1:  OD / 2,      idx: 5 },
        );
        break;
    }
  }

  return raw.map((w) => {
    const dx = w.x1 - w.x0;
    const dz = w.z1 - w.z0;
    const lengthM = Math.sqrt(dx * dx + dz * dz);
    const ux = lengthM > 0 ? dx / lengthM : 1;
    const uz = lengthM > 0 ? dz / lengthM : 0;
    // Left-hand inward normal for counter-clockwise vs clockwise:
    // Front wall goes (-W/2, +D/2) -> (+W/2, +D/2): ux=1, uz=0 -> inward normal is (0, -1) => (uz, -ux)
    const nx = uz;
    const nz = -ux;
    const rotY = Math.atan2(-uz, ux);
    return {
      ...w,
      lengthM,
      lengthCm: Math.round(lengthM / CM_TO_M),
      ux,
      uz,
      nx,
      nz,
      rotY,
    };
  });
}

// ── Material helpers (with dispose) ───────────────────────────────────────────

function useMeshMaterial(matId: string) {
  const mat = useMemo(() => {
    const def = getMaterial(matId);
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color(def.colorHex),
      roughness: def.roughness,
      metalness: 0.0,
    });
  }, [matId]);

  useEffect(() => {
    return () => {
      mat.dispose();
    };
  }, [mat]);

  return mat;
}

// ── Single wall panel mesh (with dispose) ─────────────────────────────────────

function WallPanel({
  x, y, z, w, h, d, rotY, material,
}: WallSegment & { material: THREE.Material }) {
  const geo = useMemo(() => new THREE.BoxGeometry(w, h, d), [w, h, d]);

  useEffect(() => {
    return () => {
      geo.dispose();
    };
  }, [geo]);

  return (
    <mesh
      geometry={geo}
      material={material}
      position={[x, y, z]}
      rotation={[0, rotY, 0]}
      castShadow
      receiveShadow
    />
  );
}

// ── Wall with openings ────────────────────────────────────────────────────────

interface WallWithOpeningsProps {
  wall: WallDef;
  wallHeightM: number;
  openings: RoomOpeningData[];
  material: THREE.Material;
  frameMaterials: Record<string, THREE.Material>;
}

function WallWithOpenings({
  wall, wallHeightM, openings, material, frameMaterials,
}: WallWithOpeningsProps) {
  const wallThicknessM = BOARD_THICKNESS_CM * CM_TO_M * 2; // 5 cm thick walls
  const { x0, z0, lengthM: wallLen, ux, uz, rotY, idx: wallIndex } = wall;

  const wallOpenings = useMemo(
    () =>
      openings
        .filter((o) => o.wallIndex === wallIndex)
        .sort((a, b) => a.offsetCm - b.offsetCm),
    [openings, wallIndex]
  );

  const panels = useMemo(() => {
    const result: WallSegment[] = [];
    let cursor = 0;

    for (const opening of wallOpenings) {
      const oLeft = Math.max(cursor, Math.min(wallLen, opening.offsetCm * CM_TO_M));
      const oW = Math.min(opening.widthCm * CM_TO_M, wallLen - oLeft);
      if (oW <= 0.01) continue;
      const oRight = oLeft + oW;
      const oBot = Math.max(0, Math.min(wallHeightM, opening.elevationCm * CM_TO_M));
      const oTop = Math.min(wallHeightM, oBot + opening.heightCm * CM_TO_M);

      // Panel left of opening (full height)
      if (oLeft - cursor > 0.005) {
        const panW = oLeft - cursor;
        const s = cursor + panW / 2;
        result.push({
          x: x0 + s * ux,
          y: wallHeightM / 2,
          z: z0 + s * uz,
          w: panW,
          h: wallHeightM,
          d: wallThicknessM,
          rotY,
        });
      }

      // Below opening
      if (oBot > 0.005) {
        const s = oLeft + oW / 2;
        result.push({
          x: x0 + s * ux,
          y: oBot / 2,
          z: z0 + s * uz,
          w: oW,
          h: oBot,
          d: wallThicknessM,
          rotY,
        });
      }

      // Above opening
      if (wallHeightM - oTop > 0.005) {
        const panH = wallHeightM - oTop;
        const s = oLeft + oW / 2;
        result.push({
          x: x0 + s * ux,
          y: oTop + panH / 2,
          z: z0 + s * uz,
          w: oW,
          h: panH,
          d: wallThicknessM,
          rotY,
        });
      }

      cursor = oRight;
    }

    // Remaining wall after last opening
    if (wallLen - cursor > 0.005) {
      const panW = wallLen - cursor;
      const s = cursor + panW / 2;
      result.push({
        x: x0 + s * ux,
        y: wallHeightM / 2,
        z: z0 + s * uz,
        w: panW,
        h: wallHeightM,
        d: wallThicknessM,
        rotY,
      });
    }

    return result;
  }, [wallOpenings, wallHeightM, wallLen, x0, z0, ux, uz, rotY, wallThicknessM]);

  return (
    <group>
      {panels.map((seg, i) => (
        <WallPanel key={i} {...seg} material={material} />
      ))}

      {/* Frame outlines for openings */}
      {wallOpenings.map((opening) => {
        const frameMat = frameMaterials[opening.frameMaterialId] ?? material;
        const frameThick = 0.04;
        const oLeft = opening.offsetCm * CM_TO_M;
        const oW = opening.widthCm * CM_TO_M;
        const oBot = opening.elevationCm * CM_TO_M;
        const oH = opening.heightCm * CM_TO_M;
        const oTop = oBot + oH;
        const sCenter = oLeft + oW / 2;
        const panCx = x0 + sCenter * ux;
        const panCz = z0 + sCenter * uz;

        return (
          <group key={opening.id}>
            {/* Left jamb */}
            <mesh
              position={[
                panCx - (oW / 2 - frameThick / 2) * ux,
                (oBot + oTop) / 2,
                panCz - (oW / 2 - frameThick / 2) * uz,
              ]}
              rotation={[0, rotY, 0]}
              material={frameMat}
              castShadow
            >
              <boxGeometry args={[frameThick, oH, wallThicknessM + 0.012]} />
            </mesh>
            {/* Right jamb */}
            <mesh
              position={[
                panCx + (oW / 2 - frameThick / 2) * ux,
                (oBot + oTop) / 2,
                panCz + (oW / 2 - frameThick / 2) * uz,
              ]}
              rotation={[0, rotY, 0]}
              material={frameMat}
              castShadow
            >
              <boxGeometry args={[frameThick, oH, wallThicknessM + 0.012]} />
            </mesh>
            {/* Top lintel */}
            <mesh
              position={[panCx, oTop - frameThick / 2, panCz]}
              rotation={[0, rotY, 0]}
              material={frameMat}
              castShadow
            >
              <boxGeometry args={[oW, frameThick, wallThicknessM + 0.012]} />
            </mesh>
            {/* Bottom sill (windows only) */}
            {opening.type === 'window' && (
              <mesh
                position={[panCx, oBot + frameThick / 2, panCz]}
                rotation={[0, rotY, 0]}
                material={frameMat}
                castShadow
              >
                <boxGeometry args={[oW, frameThick, wallThicknessM + 0.015]} />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
}

// ── Floor plane (with dispose) ────────────────────────────────────────────────

function FloorPane({ x, z, w, d, material }: { x: number; z: number; w: number; d: number; material: THREE.Material }) {
  const geo = useMemo(() => new THREE.PlaneGeometry(w, d), [w, d]);

  useEffect(() => {
    return () => {
      geo.dispose();
    };
  }, [geo]);

  return (
    <mesh
      geometry={geo}
      material={material}
      position={[x, 0, z]}
      rotation={[-Math.PI / 2, 0, 0]}
      receiveShadow
    />
  );
}

// ── Main RoomGenerator component ──────────────────────────────────────────────

export interface RoomGeneratorProps {
  room: RoomData;
}

export function RoomGenerator({ room }: RoomGeneratorProps) {
  const wallMat = useMeshMaterial(room.wallMaterialId);
  const floorMat = useMeshMaterial(room.floorMaterialId);

  const frameMaterials = useMemo(() => {
    const map: Record<string, THREE.Material> = {};
    for (const opening of room.openings) {
      if (!map[opening.frameMaterialId]) {
        const def = getMaterial(opening.frameMaterialId);
        map[opening.frameMaterialId] = new THREE.MeshStandardMaterial({
          color: new THREE.Color(def.colorHex),
          roughness: def.roughness,
          metalness: 0.0,
        });
      }
    }
    return map;
  }, [room.openings]);

  useEffect(() => {
    return () => {
      Object.values(frameMaterials).forEach((m) => m.dispose());
    };
  }, [frameMaterials]);

  const walls = useMemo(() => getRoomWalls(room), [room]);
  const H = room.wallHeightCm * CM_TO_M;

  const floors = useMemo(() => {
    if (room.presetType === 'rectangle') {
      const dims = room.dimensions as RectDimensions;
      const W = (dims.widthCm ?? 300) * CM_TO_M;
      const D = (dims.depthCm ?? 300) * CM_TO_M;
      return [{ x: 0, z: 0, w: W, d: D }];
    }
    const dims = room.dimensions as LShapeDimensions;
    const OW = (dims.outerWidthCm ?? 500) * CM_TO_M;
    const OD = (dims.outerDepthCm ?? 500) * CM_TO_M;
    const CW = Math.min((dims.cutoutWidthCm ?? 250) * CM_TO_M, OW - 0.9);
    const CD = Math.min((dims.cutoutDepthCm ?? 250) * CM_TO_M, OD - 0.9);

    switch (dims.cutoutCorner) {
      case 'top-right':
        return [
          { x: -CW / 2, z: 0, w: OW - CW, d: OD },
          { x: OW / 2 - CW / 2, z: -CD / 2, w: CW, d: OD - CD },
        ];
      case 'top-left':
        return [
          { x: CW / 2, z: 0, w: OW - CW, d: OD },
          { x: -(OW / 2 - CW / 2), z: -CD / 2, w: CW, d: OD - CD },
        ];
      case 'bottom-right':
        return [
          { x: -CW / 2, z: 0, w: OW - CW, d: OD },
          { x: OW / 2 - CW / 2, z: CD / 2, w: CW, d: OD - CD },
        ];
      default: // bottom-left
        return [
          { x: CW / 2, z: 0, w: OW - CW, d: OD },
          { x: -(OW / 2 - CW / 2), z: CD / 2, w: CW, d: OD - CD },
        ];
    }
  }, [room]);

  return (
    <group>
      {floors.map((f, idx) => (
        <React.Fragment key={idx}>
          <FloorPane x={f.x} z={f.z} w={f.w} d={f.d} material={floorMat} />
          {/* Ceiling (one-sided facing downward so top view stays open) */}
          <mesh position={[f.x, H, f.z]} rotation={[Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[f.w, f.d]} />
            <meshStandardMaterial color="#F5F3EE" roughness={0.95} />
          </mesh>
        </React.Fragment>
      ))}
      {walls.map((wall) => (
        <WallWithOpenings
          key={wall.idx}
          wall={wall}
          wallHeightM={H}
          openings={room.openings}
          material={wallMat}
          frameMaterials={frameMaterials}
        />
      ))}
    </group>
  );
}

// ── Opening validation helpers (pure, exported for use in stores) ─────────────

export function validateOpeningPosition(
  opening: RoomOpeningData,
  wallLengthCm: number,
  wallHeightCm: number,
  existingOpenings: RoomOpeningData[]
): string | null {
  const MIN_MARGIN = 15;
  const { offsetCm, widthCm, heightCm, elevationCm } = opening;

  if (offsetCm < MIN_MARGIN) return `Jarak dari sudut kiri minimal ${MIN_MARGIN} cm`;
  if (offsetCm + widthCm > wallLengthCm - MIN_MARGIN) return `Jarak dari sudut kanan minimal ${MIN_MARGIN} cm`;
  if (elevationCm + heightCm > wallHeightCm - MIN_MARGIN) return `Bukaan melebihi tinggi dinding`;

  for (const other of existingOpenings) {
    if (other.id === opening.id || other.wallIndex !== opening.wallIndex) continue;
    const otherRight = other.offsetCm + other.widthCm;
    const thisRight = offsetCm + widthCm;
    if (!(offsetCm >= otherRight + MIN_MARGIN || thisRight <= other.offsetCm - MIN_MARGIN)) {
      return `Jarak minimal ${MIN_MARGIN} cm antar bukaan`;
    }
  }

  return null;
}

export function getWallLengthCm(room: RoomData, wallIndex: number): number {
  const walls = getRoomWalls(room);
  return walls[wallIndex]?.lengthCm ?? 300;
}
