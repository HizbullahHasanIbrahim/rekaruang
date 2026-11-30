'use client';

import React, { useMemo } from 'react';
import { CM_TO_M } from '@/lib/constants';
import { getMaterial } from '@/data/materials';

export interface LaptopStandParams {
  diagonalInch: number;
  standAngle: 'flat' | 'tilted';
  screenOn: boolean;
  screenBrightness: number;
}

export interface LaptopStandProps {
  params: LaptopStandParams;
  materialOverrides: { chassis: string; stand: string };
  castShadow?: boolean;
}

export function LaptopStand({ params, materialOverrides, castShadow = true }: LaptopStandProps) {
  const { diagonalInch, standAngle, screenOn, screenBrightness } = params;

  const chassisMat = getMaterial(materialOverrides.chassis ?? 'aluminum');
  const standMat   = getMaterial(materialOverrides.stand   ?? 'steel_matte');

  const d = useMemo(() => {
    // Laptop body proportional to diagonal
    const diagCm = diagonalInch * 2.54;
    const aspect = 16 / 10;
    const bodyH  = diagCm / Math.sqrt(1 + aspect * aspect);
    const bodyW  = bodyH * aspect;

    const bw = bodyW * CM_TO_M;
    const bd = bodyH * CM_TO_M; // depth of base (open dim)
    const bt = 0.018;           // body thickness 1.8cm

    const lidThick = 0.008;
    const lidH     = bd;

    // When tilted: base at ~25° (0.436 rad)
    // When flat: base flat, lid open at 110° (1.92 rad)
    const tiltAngle = standAngle === 'tilted' ? -0.436 : 0;
    const lidAngle  = standAngle === 'tilted' ? -Math.PI / 2 + 0.1 : -1.92;

    // Base Y: when tilted it sits on a bracket at some height
    // When flat it's on the desk
    const baseY = standAngle === 'tilted' ? bt / 2 + 0.005 : bt / 2;

    // Stand bracket for tilted: inverted V under laptop body
    const bracketH = 0.06;
    const bracketW = bw * 0.6;

    return { bw, bd, bt, lidThick, lidH, tiltAngle, lidAngle, baseY, bracketH, bracketW };
  }, [diagonalInch, standAngle]);

  return (
    <group>
      {/* Laptop body group */}
      <group rotation={[d.tiltAngle, 0, 0]}>
        {/* Base/keyboard section */}
        <mesh position={[0, d.baseY, 0]} castShadow={castShadow} receiveShadow>
          <boxGeometry args={[d.bw, d.bt, d.bd]} />
          <meshStandardMaterial color={chassisMat.colorHex} roughness={chassisMat.roughness} />
        </mesh>

        {/* Screen lid — hinged at the back edge of base */}
        <group position={[0, d.baseY + d.bt / 2, -d.bd / 2]}>
          <group rotation={[d.lidAngle, 0, 0]}>
            <mesh position={[0, d.lidH / 2, 0]} castShadow={castShadow}>
              <boxGeometry args={[d.bw, d.lidH, d.lidThick]} />
              <meshStandardMaterial color={chassisMat.colorHex} roughness={chassisMat.roughness} />
            </mesh>
            {/* Screen emissive inner face */}
            <mesh position={[0, d.lidH / 2, d.lidThick / 2 + 0.001]}>
              <boxGeometry args={[d.bw * 0.9, d.lidH * 0.88, 0.003]} />
              <meshStandardMaterial
                color="#0D1B2A"
                roughness={0.10}
                emissive={screenOn ? '#1A2A4A' : '#000000'}
                emissiveIntensity={screenOn ? screenBrightness : 0}
              />
            </mesh>
          </group>
        </group>
      </group>

      {/* Stand bracket (only when tilted) */}
      {standAngle === 'tilted' && (
        <group position={[0, 0, 0]}>
          {/* Left leg of inverted V */}
          <mesh
            position={[-d.bracketW / 2, d.bracketH / 2, d.bd * 0.1]}
            rotation={[0.3, 0, 0.3]}
            castShadow={castShadow}
          >
            <boxGeometry args={[0.008, d.bracketH, 0.008]} />
            <meshStandardMaterial color={standMat.colorHex} roughness={standMat.roughness} />
          </mesh>
          {/* Right leg */}
          <mesh
            position={[d.bracketW / 2, d.bracketH / 2, d.bd * 0.1]}
            rotation={[0.3, 0, -0.3]}
            castShadow={castShadow}
          >
            <boxGeometry args={[0.008, d.bracketH, 0.008]} />
            <meshStandardMaterial color={standMat.colorHex} roughness={standMat.roughness} />
          </mesh>
          {/* Horizontal cross bar */}
          <mesh position={[0, d.bracketH, d.bd * 0.1]}>
            <boxGeometry args={[d.bracketW + 0.02, 0.008, 0.008]} />
            <meshStandardMaterial color={standMat.colorHex} roughness={standMat.roughness} />
          </mesh>
        </group>
      )}
    </group>
  );
}

export default LaptopStand;
