'use client';
// src/engine/generators/WallShelf.tsx
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { CM_TO_M, BOARD_THICKNESS_CM } from '@/lib/constants';
import { getMaterial } from '@/data/materials';

interface Props {
  params: Record<string, unknown>;
  materialOverrides: Record<string, string>;
}

export function WallShelf({ params, materialOverrides }: Props) {
  const W   = Number(params.widthCm     ?? 80)  * CM_TO_M;
  const D   = Number(params.depthCm     ?? 20)  * CM_TO_M;
  const ELV = Number(params.elevationCm ?? 150) * CM_TO_M;
  const T   = BOARD_THICKNESS_CM * CM_TO_M;

  const boardMat   = getMaterial(String(materialOverrides.board ?? 'walnut'));
  const boardColor = useMemo(() => new THREE.Color(boardMat.colorHex), [boardMat.colorHex]);

  const bracketW = 0.015;
  const bracketH = D * 0.8;

  return (
    <group position={[0, ELV, 0]}>
      {/* Shelf board */}
      <mesh position={[0, T / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[W, T, D]} />
        <meshStandardMaterial color={boardColor} roughness={boardMat.roughness} />
      </mesh>

      {/* Left bracket */}
      <mesh position={[-W / 2 + 0.04, -bracketH / 2, D / 2 - bracketW / 2]}>
        <boxGeometry args={[bracketW, bracketH, bracketW]} />
        <meshStandardMaterial color="#888888" roughness={0.65} metalness={0.3} />
      </mesh>
      <mesh position={[-W / 2 + 0.04, -bracketH, bracketH / 2 - D / 2]}>
        <boxGeometry args={[bracketW, bracketW, bracketH]} />
        <meshStandardMaterial color="#888888" roughness={0.65} metalness={0.3} />
      </mesh>

      {/* Right bracket */}
      <mesh position={[W / 2 - 0.04, -bracketH / 2, D / 2 - bracketW / 2]}>
        <boxGeometry args={[bracketW, bracketH, bracketW]} />
        <meshStandardMaterial color="#888888" roughness={0.65} metalness={0.3} />
      </mesh>
      <mesh position={[W / 2 - 0.04, -bracketH, bracketH / 2 - D / 2]}>
        <boxGeometry args={[bracketW, bracketW, bracketH]} />
        <meshStandardMaterial color="#888888" roughness={0.65} metalness={0.3} />
      </mesh>
    </group>
  );
}

export default WallShelf;
