'use client';

import React, { useMemo } from 'react';
import { CM_TO_M, BOARD_THICKNESS_CM, LEG_SIZE_CM } from '@/lib/constants';
import { getMaterial } from '@/data/materials';

export interface DeskLshapeParams {
  mainWidthCm: number;
  wingWidthCm: number;
  depthCm: number;
  heightCm: number;
  wingDirection: 'left' | 'right';
}

export interface DeskLshapeProps {
  params: DeskLshapeParams;
  materialOverrides: { top: string; legs: string };
  castShadow?: boolean;
}

export function DeskLshape({ params, materialOverrides, castShadow = true }: DeskLshapeProps) {
  const { mainWidthCm, wingWidthCm, depthCm, heightCm, wingDirection } = params;

  const topMat = getMaterial(materialOverrides.top ?? 'walnut');
  const legMat = getMaterial(materialOverrides.legs ?? 'black_metal');

  const dims = useMemo(() => {
    const mw = mainWidthCm * CM_TO_M;
    const ww = wingWidthCm * CM_TO_M;
    const d  = depthCm * CM_TO_M;
    const h  = heightCm * CM_TO_M;
    const thick = BOARD_THICKNESS_CM * CM_TO_M;
    const legR  = (LEG_SIZE_CM / 2) * CM_TO_M;
    const inset = 0.05;

    const topY = h - thick / 2;
    const dir = wingDirection === 'right' ? 1 : -1;

    // Main segment spans X: [-mw/2, +mw/2], Z: [-d/2, +d/2]
    // Wing segment extends forward (+Z) from the front edge (+d/2) on the left or right side.
    // Wing length protruding beyond main desk is max(0.2, ww - d) so total side length = ww.
    const wingExtLen = Math.max(0.2, ww - d);
    const wingX = dir * (mw / 2 - d / 2);
    const wingZ = d / 2 + wingExtLen / 2;

    const legH = h - thick;
    const legY = legH / 2;

    const legs: [number, number, number][] = [
      // Back-left and back-right of main top
      [-mw / 2 + inset, legY, -d / 2 + inset],
      [ mw / 2 - inset, legY, -d / 2 + inset],
      // Front corner opposite to wing
      [-dir * (mw / 2 - inset), legY, d / 2 - inset],
      // Wing far front corners (outer and inner)
      [wingX + dir * (d / 2 - inset), legY, d / 2 + wingExtLen - inset],
      [wingX - dir * (d / 2 - inset), legY, d / 2 + wingExtLen - inset],
    ];

    return {
      mw, d, thick, topY,
      wingX, wingZ, wingExtLen,
      legR, legH, legs,
    };
  }, [mainWidthCm, wingWidthCm, depthCm, heightCm, wingDirection]);

  return (
    <group>
      {/* Main tabletop segment */}
      <mesh position={[0, dims.topY, 0]} castShadow={castShadow} receiveShadow>
        <boxGeometry args={[dims.mw, dims.thick, dims.d]} />
        <meshStandardMaterial color={topMat.colorHex} roughness={topMat.roughness} />
      </mesh>

      {/* Perpendicular wing tabletop segment */}
      <mesh position={[dims.wingX, dims.topY, dims.wingZ]} castShadow={castShadow} receiveShadow>
        <boxGeometry args={[dims.d, dims.thick, dims.wingExtLen]} />
        <meshStandardMaterial color={topMat.colorHex} roughness={topMat.roughness} />
      </mesh>

      {/* Legs */}
      {dims.legs.map((pos, i) => (
        <mesh key={i} position={pos} castShadow={castShadow}>
          <cylinderGeometry args={[dims.legR, dims.legR, dims.legH, 12]} />
          <meshStandardMaterial color={legMat.colorHex} roughness={legMat.roughness} />
        </mesh>
      ))}
    </group>
  );
}

export default DeskLshape;
