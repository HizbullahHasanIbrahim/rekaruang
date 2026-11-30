'use client';
// src/engine/generators/PcTower.tsx
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { CM_TO_M } from '@/lib/constants';
import { getMaterial } from '@/data/materials';
import { LIGHT_COLORS } from '@/lib/constants';

interface Props {
  params: Record<string, unknown>;
  materialOverrides: Record<string, string>;
  lightOn?: boolean;
}

const SIZE_PRESETS = {
  sff:        { w: 20, h: 25, d: 18 },
  mid_tower:  { w: 22, h: 46, d: 45 },
  full_tower: { w: 23, h: 55, d: 52 },
};

export function PcTower({ params, materialOverrides, lightOn }: Props) {
  const size = String(params.size ?? 'mid_tower') as keyof typeof SIZE_PRESETS;
  const preset = SIZE_PRESETS[size] ?? SIZE_PRESETS.mid_tower;
  const glowOn = Boolean(params.glowOn ?? false);
  const glowIntensity = Number(params.glowIntensity ?? 0.5);

  const W = preset.w * CM_TO_M;
  const H = preset.h * CM_TO_M;
  const D = preset.d * CM_TO_M;

  const bodyMat  = getMaterial(String(materialOverrides.body   ?? 'charcoal'));
  const accentMat = getMaterial(String(materialOverrides.accent ?? 'black_metal'));

  const bodyColor   = useMemo(() => new THREE.Color(bodyMat.colorHex), [bodyMat.colorHex]);
  const accentColor = useMemo(() => new THREE.Color(accentMat.colorHex), [accentMat.colorHex]);

  const frontZ  = D / 2;

  return (
    <group>
      {/* Main body */}
      <mesh position={[0, H / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[W, H, D]} />
        <meshStandardMaterial color={bodyColor} roughness={bodyMat.roughness} />
      </mesh>

      {/* Front accent strip */}
      <mesh position={[0, H / 2, frontZ + 0.002]}>
        <boxGeometry args={[W * 0.25, H * 0.85, 0.005]} />
        <meshStandardMaterial color={accentColor} roughness={accentMat.roughness} />
      </mesh>

      {/* Power button */}
      <mesh position={[W * 0.08, H * 0.92, frontZ + 0.003]}>
        <cylinderGeometry args={[0.008, 0.008, 0.005, 12]} />
        <meshStandardMaterial color="#CCCCCC" roughness={0.5} />
      </mesh>

      {/* Top ventilation strip */}
      <mesh position={[0, H + 0.002, 0]}>
        <boxGeometry args={[W * 0.6, 0.004, D * 0.5]} />
        <meshStandardMaterial color={accentColor} roughness={0.8} />
      </mesh>

      {/* RGB glow strip (emissive) */}
      {glowOn && (
        <mesh position={[0, H * 0.5, frontZ + 0.003]}>
          <boxGeometry args={[0.01, H * 0.6, 0.003]} />
          <meshStandardMaterial
            color="#4080FF"
            emissive={new THREE.Color('#4080FF')}
            emissiveIntensity={glowIntensity * 2}
            roughness={0.3}
          />
        </mesh>
      )}

      {/* Point light when glowOn in night mode */}
      {lightOn && glowOn && (
        <pointLight
          position={[0, H / 2, frontZ + 0.1]}
          color={LIGHT_COLORS.cool}
          intensity={glowIntensity * 0.3}
          distance={1.5}
          decay={2}
        />
      )}
    </group>
  );
}

export default PcTower;
