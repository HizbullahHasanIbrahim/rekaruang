'use client';
// src/engine/generators/LampDesk.tsx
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

export function LampDesk({ params, materialOverrides, lightOn }: Props) {
  const H = Number(params.heightCm ?? 45) * CM_TO_M;
  const isOn = Boolean(params.lightOn ?? false) && lightOn !== false;
  const intensity = Number(params.intensity ?? 0.6);
  const colorPreset = String(params.colorPreset ?? 'warm') as keyof typeof LIGHT_COLORS;
  const lightColor = LIGHT_COLORS[colorPreset] ?? LIGHT_COLORS.warm;

  const shadeMat = getMaterial(String(materialOverrides.shade ?? 'white_matte'));
  const baseMat  = getMaterial(String(materialOverrides.base  ?? 'black_metal'));

  const shadeColor = useMemo(() => new THREE.Color(shadeMat.colorHex), [shadeMat.colorHex]);
  const baseColor  = useMemo(() => new THREE.Color(baseMat.colorHex),  [baseMat.colorHex]);

  // Proportional sizes
  const baseR  = H * 0.14;
  const baseH  = H * 0.06;
  const arm1H  = H * 0.45;
  const arm2H  = H * 0.35;
  const shadeR = H * 0.18;
  const shadeH = H * 0.14;

  // Arm angle
  const arm1Tilt = -0.35; // radians
  const arm2Tilt = 0.5;

  const arm1EndY = baseH + arm1H * Math.cos(arm1Tilt);
  const arm1EndZ = arm1H * Math.sin(arm1Tilt);
  const arm2EndY = arm1EndY + arm2H * Math.cos(arm2Tilt);
  const arm2EndZ = arm1EndZ + arm2H * Math.sin(arm2Tilt);

  return (
    <group>
      {/* Base */}
      <mesh position={[0, baseH / 2, 0]} receiveShadow>
        <cylinderGeometry args={[baseR, baseR * 1.2, baseH, 16]} />
        <meshStandardMaterial color={baseColor} roughness={baseMat.roughness} metalness={0.2} />
      </mesh>

      {/* Arm segment 1 */}
      <mesh
        position={[0, baseH + arm1H / 2 * Math.cos(arm1Tilt), arm1H / 2 * Math.sin(arm1Tilt)]}
        rotation={[arm1Tilt, 0, 0]}
      >
        <cylinderGeometry args={[0.008, 0.008, arm1H, 8]} />
        <meshStandardMaterial color={baseColor} roughness={baseMat.roughness} metalness={0.3} />
      </mesh>

      {/* Arm segment 2 */}
      <mesh
        position={[0, arm1EndY + arm2H / 2 * Math.cos(arm2Tilt), arm1EndZ + arm2H / 2 * Math.sin(arm2Tilt)]}
        rotation={[arm2Tilt, 0, 0]}
      >
        <cylinderGeometry args={[0.007, 0.007, arm2H, 8]} />
        <meshStandardMaterial color={baseColor} roughness={baseMat.roughness} metalness={0.3} />
      </mesh>

      {/* Shade (cone, pointing down) */}
      <mesh
        position={[0, arm2EndY - shadeH / 2, arm2EndZ]}
        rotation={[Math.PI, 0, 0]}
      >
        <coneGeometry args={[shadeR, shadeH, 16]} />
        <meshStandardMaterial
          color={shadeColor}
          roughness={shadeMat.roughness}
          emissive={isOn ? new THREE.Color(lightColor) : new THREE.Color('#000000')}
          emissiveIntensity={isOn ? 0.3 : 0}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Light source */}
      {isOn && (
        <pointLight
          position={[0, arm2EndY - shadeH * 0.8, arm2EndZ]}
          color={lightColor}
          intensity={intensity * 1.5}
          distance={3}
          decay={2}
          castShadow={false}
        />
      )}
    </group>
  );
}

export default LampDesk;
