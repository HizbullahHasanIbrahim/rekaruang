'use client';
// src/engine/generators/Bookshelf.tsx
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { CM_TO_M, BOARD_THICKNESS_CM } from '@/lib/constants';
import { getMaterial } from '@/data/materials';

interface Props {
  params: Record<string, unknown>;
  materialOverrides: Record<string, string>;
}

export function Bookshelf({ params, materialOverrides }: Props) {
  const W = Number(params.widthCm   ?? 80)  * CM_TO_M;
  const D = Number(params.depthCm   ?? 30)  * CM_TO_M;
  const H = Number(params.heightCm  ?? 180) * CM_TO_M;
  const shelfCount = Math.round(Number(params.shelfCount ?? 4));
  const T = BOARD_THICKNESS_CM * CM_TO_M;

  const frameMat   = getMaterial(String(materialOverrides.frame   ?? 'walnut'));
  const shelvesMat = getMaterial(String(materialOverrides.shelves ?? 'walnut'));

  const frameColor   = useMemo(() => new THREE.Color(frameMat.colorHex),   [frameMat.colorHex]);
  const shelvesColor = useMemo(() => new THREE.Color(shelvesMat.colorHex), [shelvesMat.colorHex]);

  // Shelf positions (evenly distributed inside)
  const innerH = H - T * 2; // subtract top and bottom boards
  const shelfSpacing = innerH / (shelfCount + 1);
  const shelfPositions = Array.from({ length: shelfCount }).map(
    (_, i) => T + shelfSpacing * (i + 1)
  );

  return (
    <group>
      {/* Left panel */}
      <mesh position={[-W / 2 + T / 2, H / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[T, H, D]} />
        <meshStandardMaterial color={frameColor} roughness={frameMat.roughness} />
      </mesh>

      {/* Right panel */}
      <mesh position={[W / 2 - T / 2, H / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[T, H, D]} />
        <meshStandardMaterial color={frameColor} roughness={frameMat.roughness} />
      </mesh>

      {/* Back panel (thinner) */}
      <mesh position={[0, H / 2, -D / 2 + T / 4]}>
        <boxGeometry args={[W - T * 2, H, T / 2]} />
        <meshStandardMaterial color={frameColor} roughness={frameMat.roughness} />
      </mesh>

      {/* Top board */}
      <mesh position={[0, H - T / 2, 0]} castShadow>
        <boxGeometry args={[W, T, D]} />
        <meshStandardMaterial color={frameColor} roughness={frameMat.roughness} />
      </mesh>

      {/* Bottom board */}
      <mesh position={[0, T / 2, 0]} receiveShadow>
        <boxGeometry args={[W, T, D]} />
        <meshStandardMaterial color={frameColor} roughness={frameMat.roughness} />
      </mesh>

      {/* Shelf boards */}
      {shelfPositions.map((y, i) => (
        <mesh key={i} position={[0, y + T / 2, 0]} receiveShadow>
          <boxGeometry args={[W - T * 2, T, D - T / 2]} />
          <meshStandardMaterial color={shelvesColor} roughness={shelvesMat.roughness} />
        </mesh>
      ))}
    </group>
  );
}

export default Bookshelf;
