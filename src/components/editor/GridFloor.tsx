'use client';
// src/components/editor/GridFloor.tsx
// Optional floor grid overlay for the scene.

import React, { useMemo } from 'react';
import * as THREE from 'three';

interface GridFloorProps {
  sizeM?: number;
  divisons?: number;
  visible?: boolean;
}

export function GridFloor({ sizeM = 20, divisons = 40, visible = true }: GridFloorProps) {
  const gridHelper = useMemo(() => {
    const grid = new THREE.GridHelper(sizeM, divisons, '#888888', '#CCCCCC');
    return grid;
  }, [sizeM, divisons]);

  if (!visible) return null;

  return <primitive object={gridHelper} position={[0, 0.001, 0]} />;
}
