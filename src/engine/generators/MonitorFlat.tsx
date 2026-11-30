'use client';

import React, { useMemo } from 'react';
import { CM_TO_M } from '@/lib/constants';
import { getMaterial } from '@/data/materials';

export interface MonitorFlatParams {
  diagonalInch: number;
  standHeightCm: number;
  screenOn: boolean;
  screenBrightness: number;
}

export interface MonitorFlatProps {
  params: MonitorFlatParams;
  materialOverrides: { bezel: string; stand: string };
  castShadow?: boolean;
}

/** 16:9 flat monitor */
export function MonitorFlat({ params, materialOverrides, castShadow = true }: MonitorFlatProps) {
  const { diagonalInch, standHeightCm, screenOn, screenBrightness } = params;

  const bezelMat = getMaterial(materialOverrides.bezel ?? 'charcoal');
  const standMat = getMaterial(materialOverrides.stand ?? 'black_metal');

  const d = useMemo(() => {
    // 16:9 screen dimensions from diagonal
    const diagCm   = diagonalInch * 2.54;
    const aspect   = 16 / 9;
    const screenH  = diagCm / Math.sqrt(1 + aspect * aspect);
    const screenW  = screenH * aspect;

    const sw  = screenW * CM_TO_M;
    const sh  = screenH * CM_TO_M;
    const spD = 0.008; // screen panel depth 8mm

    const bezelThick = 0.02; // 2cm bezel
    const panelW = sw + bezelThick * 2;
    const panelH = sh + bezelThick * 2;
    const panelD = 0.03; // monitor body depth 3cm

    const standH   = standHeightCm * CM_TO_M;
    const standR   = 0.012;
    // Monitor sits on standH above table surface; center of panel is at standH + panelH/2
    const panelY   = standH + panelH / 2;

    // Stand base
    const baseW = panelW * 0.5;
    const baseD = 0.15;
    const baseH = 0.015;

    return {
      sw, sh, spD,
      bezelThick, panelW, panelH, panelD,
      standH, standR, panelY,
      baseW, baseD, baseH,
    };
  }, [diagonalInch, standHeightCm]);

  return (
    <group>
      {/* Monitor panel body */}
      <group position={[0, d.panelY, 0]}>
        {/* Bezel back body */}
        <mesh castShadow={castShadow}>
          <boxGeometry args={[d.panelW, d.panelH, d.panelD]} />
          <meshStandardMaterial color={bezelMat.colorHex} roughness={bezelMat.roughness} />
        </mesh>

        {/* Screen surface (emissive when on) */}
        <mesh position={[0, 0, d.panelD / 2 + d.spD / 2]}>
          <boxGeometry args={[d.sw, d.sh, d.spD]} />
          <meshStandardMaterial
            color="#0D1B2A"
            roughness={0.10}
            emissive={screenOn ? '#1A2A4A' : '#000000'}
            emissiveIntensity={screenOn ? screenBrightness : 0}
          />
        </mesh>

        {/* Top bezel strip */}
        <mesh position={[0, (d.sh / 2 + d.bezelThick / 2), d.panelD / 2 + 0.001]}>
          <boxGeometry args={[d.panelW, d.bezelThick, 0.005]} />
          <meshStandardMaterial color={bezelMat.colorHex} roughness={bezelMat.roughness} />
        </mesh>
        {/* Bottom bezel strip */}
        <mesh position={[0, -(d.sh / 2 + d.bezelThick / 2), d.panelD / 2 + 0.001]}>
          <boxGeometry args={[d.panelW, d.bezelThick, 0.005]} />
          <meshStandardMaterial color={bezelMat.colorHex} roughness={bezelMat.roughness} />
        </mesh>
        {/* Left bezel strip */}
        <mesh position={[-(d.sw / 2 + d.bezelThick / 2), 0, d.panelD / 2 + 0.001]}>
          <boxGeometry args={[d.bezelThick, d.sh, 0.005]} />
          <meshStandardMaterial color={bezelMat.colorHex} roughness={bezelMat.roughness} />
        </mesh>
        {/* Right bezel strip */}
        <mesh position={[(d.sw / 2 + d.bezelThick / 2), 0, d.panelD / 2 + 0.001]}>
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

export default MonitorFlat;
