'use client';

import React, { useMemo } from 'react';
import { CM_TO_M, BOARD_THICKNESS_CM, LEG_SIZE_CM } from '@/lib/constants';
import { getMaterial } from '@/data/materials';

export interface DeskRectParams {
  widthCm: number;
  depthCm: number;
  heightCm: number;
}

export interface DeskRectProps {
  params: DeskRectParams;
  materialOverrides: { top: string; legs: string };
  castShadow?: boolean;
}

export function DeskRect({ params, materialOverrides, castShadow = true }: DeskRectProps) {
  const { widthCm, depthCm, heightCm } = params;

  const topMat = getMaterial(materialOverrides.top ?? 'walnut');
  const legMat = getMaterial(materialOverrides.legs ?? 'black_metal');

  const dims = useMemo(() => {
    const w = widthCm * CM_TO_M;
    const d = depthCm * CM_TO_M;
    const h = heightCm * CM_TO_M;
    const thick = BOARD_THICKNESS_CM * CM_TO_M;
    const legR = (LEG_SIZE_CM / 2) * CM_TO_M;
    const inset = 0.05; // 5 cm inset in metres

    // top y: sits so bottom of top is at h - thick, center at h - thick/2
    const topY = h - thick / 2;

    // Leg height goes from 0 up to bottom of tabletop
    const legHeight = h - thick;
    const legY = legHeight / 2;

    // Corner positions (inset from edges)
    const halfW = w / 2 - inset;
    const halfD = d / 2 - inset;

    const corners: [number, number, number][] = [
      [ halfW,  legY,  halfD],
      [-halfW,  legY,  halfD],
      [ halfW,  legY, -halfD],
      [-halfW,  legY, -halfD],
    ];

    return { w, d, thick, topY, legR, legHeight, corners };
  }, [widthCm, depthCm, heightCm]);

  return (
    <group>
      {/* Tabletop */}
      <mesh position={[0, dims.topY, 0]} castShadow={castShadow} receiveShadow>
        <boxGeometry args={[dims.w, dims.thick, dims.d]} />
        <meshStandardMaterial color={topMat.colorHex} roughness={topMat.roughness} />
      </mesh>

      {/* Legs */}
      {dims.corners.map((pos, i) => (
        <mesh key={i} position={pos} castShadow={castShadow}>
          <cylinderGeometry args={[dims.legR, dims.legR, dims.legHeight, 12]} />
          <meshStandardMaterial color={legMat.colorHex} roughness={legMat.roughness} />
        </mesh>
      ))}
    </group>
  );
}

export default DeskRect;
