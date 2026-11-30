'use client';

import React, { useMemo } from 'react';
import { CM_TO_M } from '@/lib/constants';
import { getMaterial } from '@/data/materials';

export interface MonitorUltraParams {
  diagonalInch: number;
  standHeightCm: number;
  screenOn: boolean;
  screenBrightness: number;
}

export interface MonitorUltraProps {
  params: MonitorUltraParams;
  materialOverrides: { bezel: string; stand: string };
  castShadow?: boolean;
}

/** 21:9 ultrawide monitor */
export function MonitorUltra({ params, materialOverrides, castShadow = true }: MonitorUltraProps) {
  const { diagonalInch, standHeightCm, screenOn, screenBrightness } = params;

  const bezelMat = getMaterial(materialOverrides.bezel ?? 'charcoal');
  const standMat = getMaterial(materialOverrides.stand ?? 'black_metal');

  const d = useMemo(() => {
    // 21:9 screen dimensions from diagonal
    const diagCm  = diagonalInch * 2.54;
    const aspect  = 21 / 9;
    const screenH = diagCm / Math.sqrt(1 + aspect * aspect);
    const screenW = screenH * aspect;

    const sw  = screenW * CM_TO_M;
    const sh  = screenH * CM_TO_M;
    const spD = 0.008;

    const bezelThick = 0.015; // thinner bezel for ultra
    const panelW = sw + bezelThick * 2;
    const panelH = sh + bezelThick * 2;
    const panelD = 0.035;

    const standH = standHeightCm * CM_TO_M;
    const standR = 0.014;
    const panelY = standH + panelH / 2;

    // Wider stand base for stability
    const baseW = panelW * 0.4;
    const baseD = 0.18;
    const baseH = 0.015;

    return { sw, sh, spD, bezelThick, panelW, panelH, panelD, standH, standR, panelY, baseW, baseD, baseH };
  }, [diagonalInch, standHeightCm]);

  return (
    <group>
      {/* Monitor panel */}
      <group position={[0, d.panelY, 0]}>
        {/* Back body */}
        <mesh castShadow={castShadow}>
          <boxGeometry args={[d.panelW, d.panelH, d.panelD]} />
          <meshStandardMaterial color={bezelMat.colorHex} roughness={bezelMat.roughness} />
        </mesh>

        {/* Screen */}
        <mesh position={[0, 0, d.panelD / 2 + d.spD / 2]}>
          <boxGeometry args={[d.sw, d.sh, d.spD]} />
          <meshStandardMaterial
            color="#0D1B2A"
            roughness={0.10}
            emissive={screenOn ? '#1A2A4A' : '#000000'}
            emissiveIntensity={screenOn ? screenBrightness : 0}
          />
        </mesh>

        {/* Bezel strips */}
        {/* Top */}
        <mesh position={[0, d.sh / 2 + d.bezelThick / 2, d.panelD / 2 + 0.001]}>
          <boxGeometry args={[d.panelW, d.bezelThick, 0.005]} />
          <meshStandardMaterial color={bezelMat.colorHex} roughness={bezelMat.roughness} />
        </mesh>
        {/* Bottom */}
        <mesh position={[0, -(d.sh / 2 + d.bezelThick / 2), d.panelD / 2 + 0.001]}>
          <boxGeometry args={[d.panelW, d.bezelThick, 0.005]} />
          <meshStandardMaterial color={bezelMat.colorHex} roughness={bezelMat.roughness} />
        </mesh>
        {/* Left */}
        <mesh position={[-(d.sw / 2 + d.bezelThick / 2), 0, d.panelD / 2 + 0.001]}>
          <boxGeometry args={[d.bezelThick, d.sh, 0.005]} />
          <meshStandardMaterial color={bezelMat.colorHex} roughness={bezelMat.roughness} />
        </mesh>
        {/* Right */}
        <mesh position={[d.sw / 2 + d.bezelThick / 2, 0, d.panelD / 2 + 0.001]}>
          <boxGeometry args={[d.bezelThick, d.sh, 0.005]} />
          <meshStandardMaterial color={bezelMat.colorHex} roughness={bezelMat.roughness} />
        </mesh>
      </group>

      {/* Stand pole */}
      <mesh position={[0, d.standH / 2, -d.panelD / 2]}>
        <cylinderGeometry args={[d.standR, d.standR * 1.5, d.standH, 10]} />
        <meshStandardMaterial color={standMat.colorHex} roughness={standMat.roughness} />
      </mesh>

      {/* Stand base */}
      <mesh position={[0, d.baseH / 2, 0]} receiveShadow>
        <boxGeometry args={[d.baseW, d.baseH, d.baseD]} />
        <meshStandardMaterial color={standMat.colorHex} roughness={standMat.roughness} />
      </mesh>
    </group>
  );
}

export default MonitorUltra;
