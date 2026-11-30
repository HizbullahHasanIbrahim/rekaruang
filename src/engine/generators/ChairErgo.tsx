'use client';

import React, { useMemo } from 'react';
import { CM_TO_M } from '@/lib/constants';
import { getMaterial } from '@/data/materials';

export interface ChairErgoParams {
  seatWidthCm: number;
  totalHeightCm: number;
}

export interface ChairErgoProps {
  params: ChairErgoParams;
  materialOverrides: { seat: string; backrest: string; frame: string };
  castShadow?: boolean;
}

export function ChairErgo({ params, materialOverrides, castShadow = true }: ChairErgoProps) {
  const { seatWidthCm, totalHeightCm } = params;

  const seatMat      = getMaterial(materialOverrides.seat      ?? 'fabric_gray');
  const backrestMat  = getMaterial(materialOverrides.backrest   ?? 'fabric_gray');
  const frameMat     = getMaterial(materialOverrides.frame      ?? 'black_metal');

  const d = useMemo(() => {
    const sw   = seatWidthCm * CM_TO_M;
    const totH = totalHeightCm * CM_TO_M;

    // Proportional sizing
    const seatDepth    = sw * 0.9;
    const seatThick    = 0.08;
    const seatH        = totH * 0.42; // seat bottom height from floor
    const seatY        = seatH + seatThick / 2;

    // Backrest
    const backW        = sw * 0.9;
    const backH        = totH * 0.45;
    const backThick    = 0.07;
    // Backrest sits behind seat, tilted 15° back
    // Its bottom is at seatY + seatThick/2, hinged at seat back
    const backBottomY  = seatY + seatThick / 2;
    const backCenterY  = backBottomY + backH / 2;
    const backZ        = -(seatDepth / 2) + backThick / 2;

    // Column (cylinder going from base to seat)
    const colR   = 0.025;
    const colH   = seatH;
    const colY   = colH / 2;

    // 5-star base arms (5 thin boxes at 72° increments)
    const armLen = sw * 0.65;
    const armThick = 0.015;
    const armH   = 0.015;
    const armY   = armH / 2;

    // Caster wheels at arm tips (small spheres)
    const casterR = 0.02;

    // Armrests: L-shape from two boxes
    const armRestW     = 0.05;
    const armRestLen   = seatDepth * 0.6;
    const armRestH     = 0.04;
    const armRestY     = seatY + seatThick / 2 + 0.1;
    const armRestSideX = sw / 2 + armRestW / 2;

    return {
      sw, seatDepth, seatThick, seatY,
      backW, backH, backThick, backCenterY, backZ,
      colR, colH, colY,
      armLen, armThick, armH, armY,
      casterR,
      armRestW, armRestLen, armRestH, armRestY, armRestSideX,
    };
  }, [seatWidthCm, totalHeightCm]);

  // 5-star base arms at 72° intervals
  const starAngles = useMemo(() =>
    Array.from({ length: 5 }, (_, i) => (i * 72 * Math.PI) / 180),
    []
  );

  return (
    <group>
      {/* Seat cushion */}
      <mesh position={[0, d.seatY, 0]} castShadow={castShadow} receiveShadow>
        <boxGeometry args={[d.sw, d.seatThick, d.seatDepth]} />
        <meshStandardMaterial color={seatMat.colorHex} roughness={seatMat.roughness} />
      </mesh>

      {/* Backrest – tilted ~15° backward */}
      <group position={[0, d.backCenterY, d.backZ]} rotation={[-0.26, 0, 0]}>
        <mesh castShadow={castShadow}>
          <boxGeometry args={[d.backW, d.backH, d.backThick]} />
          <meshStandardMaterial color={backrestMat.colorHex} roughness={backrestMat.roughness} />
        </mesh>
      </group>

      {/* Central column */}
      <mesh position={[0, d.colY, 0]} castShadow={castShadow}>
        <cylinderGeometry args={[d.colR, d.colR * 1.3, d.colH, 12]} />
        <meshStandardMaterial color={frameMat.colorHex} roughness={frameMat.roughness} />
      </mesh>

      {/* 5-star base arms */}
      {starAngles.map((angle, i) => {
        const ax = Math.sin(angle) * d.armLen / 2;
        const az = Math.cos(angle) * d.armLen / 2;
        return (
          <group key={i} position={[ax, d.armY, az]} rotation={[0, angle, 0]}>
            <mesh>
              <boxGeometry args={[d.armThick, d.armH, d.armLen]} />
              <meshStandardMaterial color={frameMat.colorHex} roughness={frameMat.roughness} />
            </mesh>
            {/* Caster wheel at tip */}
            <mesh position={[0, -d.casterR, d.armLen / 2]}>
              <sphereGeometry args={[d.casterR, 8, 8]} />
              <meshStandardMaterial color="#111111" roughness={0.70} />
            </mesh>
          </group>
        );
      })}

      {/* Armrests */}
      {[-1, 1].map((side) => (
        <group key={side}>
          {/* Vertical post */}
          <mesh position={[side * d.armRestSideX, d.armRestY / 2, 0]} castShadow={castShadow}>
            <boxGeometry args={[d.armRestW, d.armRestY, d.armRestW]} />
            <meshStandardMaterial color={frameMat.colorHex} roughness={frameMat.roughness} />
          </mesh>
          {/* Horizontal pad */}
          <mesh position={[side * d.armRestSideX, d.armRestY + d.armRestH / 2, 0]}>
            <boxGeometry args={[d.armRestW, d.armRestH, d.armRestLen]} />
            <meshStandardMaterial color={seatMat.colorHex} roughness={seatMat.roughness} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export default ChairErgo;
