'use client';
// src/engine/generators/LampFloor.tsx
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { CM_TO_M } from '@/lib/constants';
import { getMaterial } from '@/data/materials';
import { LIGHT_COLORS } from '@/lib/constants';

interface Props {
  params: Record<string, unknown>;
  materialOverrides: Record<string, string>;
  lightOn?: boolean;
  onLightCountExceeded?: () => void;
}

export function LampFloor({ params, materialOverrides, lightOn }: Props) {
  const H = Number(params.heightCm ?? 160) * CM_TO_M;
  const isOn = Boolean(params.lightOn ?? false) && lightOn !== false;
  const intensity = Number(params.intensity ?? 0.6);
  const colorPreset = String(params.colorPreset ?? 'warm') as keyof typeof LIGHT_COLORS;
  const lightColor = LIGHT_COLORS[colorPreset] ?? LIGHT_COLORS.warm;

  const shadeMat = getMaterial(String(materialOverrides.shade ?? 'white_matte'));
  const poleMat  = getMaterial(String(materialOverrides.pole  ?? 'steel_matte'));

  const shadeColor = useMemo(() => new THREE.Color(shadeMat.colorHex), [shadeMat.colorHex]);
  const poleColor  = useMemo(() => new THREE.Color(poleMat.colorHex),  [poleMat.colorHex]);

  const baseR  = 0.18;
  const baseH  = 0.04;
  const poleR  = 0.018;
  const shadeR = 0.22;
  const shadeH = 0.28;
  const shadeY = H - shadeH / 2;

  return (
    <group>
      {/* Heavy base */}
      <mesh position={[0, baseH / 2, 0]} receiveShadow>
        <cylinderGeometry args={[baseR, baseR * 1.1, baseH, 20]} />
        <meshStandardMaterial color={poleColor} roughness={poleMat.roughness} metalness={0.3} />
      </mesh>

      {/* Pole */}
      <mesh position={[0, (H - shadeH) / 2 + baseH, 0]} castShadow>
        <cylinderGeometry args={[poleR, poleR, H - shadeH - baseH, 10]} />
        <meshStandardMaterial color={poleColor} roughness={poleMat.roughness} metalness={0.3} />
      </mesh>

      {/* Shade (drum cylinder) */}
      <mesh position={[0, shadeY, 0]}>
        <cylinderGeometry args={[shadeR, shadeR * 0.85, shadeH, 20, 1, true]} />
        <meshStandardMaterial
          color={shadeColor}
          roughness={shadeMat.roughness}
          side={THREE.DoubleSide}
          emissive={isOn ? new THREE.Color(lightColor) : new THREE.Color('#000000')}
          emissiveIntensity={isOn ? 0.4 : 0}
        />
      </mesh>

      {/* Shade top cap */}
      <mesh position={[0, shadeY + shadeH / 2, 0]}>
        <cylinderGeometry args={[shadeR, shadeR, 0.01, 20]} />
        <meshStandardMaterial color={shadeColor} roughness={shadeMat.roughness} />
      </mesh>

      {/* Light source */}
      {isOn && (
        <pointLight
          position={[0, shadeY, 0]}
          color={lightColor}
          intensity={intensity * 2.0}
          distance={5}
          decay={2}
          castShadow={false}
        />
      )}
    </group>
  );
}

export default LampFloor;
