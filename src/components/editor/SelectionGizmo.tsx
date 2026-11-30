'use client';
// src/components/editor/SelectionGizmo.tsx
// A clean selection outline — renders a yellow wireframe box around the selected object.

import React, { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

interface SelectionGizmoProps {
  boundingBox: THREE.Box3 | null;
}

export function SelectionGizmo({ boundingBox }: SelectionGizmoProps) {
  const matRef = useRef<THREE.MeshBasicMaterial>(null);

  useFrame(({ clock }) => {
    if (matRef.current) {
      matRef.current.opacity = 0.5 + 0.3 * Math.sin(clock.elapsedTime * 3);
    }
  });

  if (!boundingBox || boundingBox.isEmpty()) return null;

  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  boundingBox.getSize(size);
  boundingBox.getCenter(center);

  const pad = 0.02;

  return (
    <mesh
      userData={{ isGizmo: true }}
      position={[center.x, center.y, center.z]}
    >
      <boxGeometry args={[size.x + pad, size.y + pad, size.z + pad]} />
      <meshBasicMaterial
        ref={matRef}
        color="#F59E0B"
        wireframe
        transparent
        opacity={0.8}
        depthTest={false}
      />
    </mesh>
  );
}
