'use client';
// src/engine/generators/DrawerUnit.tsx
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { CM_TO_M, BOARD_THICKNESS_CM } from '@/lib/constants';
import { getMaterial } from '@/data/materials';

interface Props {
  params: Record<string, unknown>;
  materialOverrides: Record<string, string>;
}

export function DrawerUnit({ params, materialOverrides }: Props) {
  const W = Number(params.widthCm ?? 42) * CM_TO_M;
  const D = Number(params.depthCm ?? 55) * CM_TO_M;
  const H = Number(params.heightCm ?? 60) * CM_TO_M;
  const count = Math.round(Number(params.drawerCount ?? 3));
  const T = BOARD_THICKNESS_CM * CM_TO_M;

  const bodyMat  = getMaterial(String(materialOverrides.body  ?? 'white_matte'));
  const frontMat = getMaterial(String(materialOverrides.front ?? 'walnut'));

  const bodyColor  = useMemo(() => new THREE.Color(bodyMat.colorHex),  [bodyMat.colorHex]);
  const frontColor = useMemo(() => new THREE.Color(frontMat.colorHex), [frontMat.colorHex]);

  // Drawer face dimensions
  const gap = 0.006; // 6mm gap between drawers
  const drawerH = (H - T * 2 - gap * (count + 1)) / count;

  return (
    <group>
      {/* Cabinet body */}
      <mesh position={[0, H / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[W, H, D]} />
        <meshStandardMaterial color={bodyColor} roughness={bodyMat.roughness} />
      </mesh>

      {/* Drawer faces */}
      {Array.from({ length: count }).map((_, i) => {
        const y = T + gap + drawerH / 2 + i * (drawerH + gap);
        return (
          <group key={i}>
            {/* Drawer face panel */}
            <mesh position={[0, y, D / 2 + 0.001]}>
              <boxGeometry args={[W - 0.012, drawerH - 0.004, T]} />
              <meshStandardMaterial color={frontColor} roughness={frontMat.roughness} />
            </mesh>
            {/* Handle */}
            <mesh position={[0, y, D / 2 + T + 0.006]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.005, 0.005, W * 0.3, 8]} />
              <meshStandardMaterial color="#888888" roughness={0.5} metalness={0.4} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

export default DrawerUnit;
