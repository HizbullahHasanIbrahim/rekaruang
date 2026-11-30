'use client';
// src/engine/lighting/LightingSystem.tsx
// Day/Night lighting system with:
//   Day: max 1 DirectionalLight (shadow 1024x1024, PCFSoftShadowMap) + 1 HemisphereLight
//   Night: dim ambient (#1E2433) + max 4 dynamic PointLights from scene objects

import React, { useMemo } from 'react';
import * as THREE from 'three';
import type { LightingConfigData } from '@/schemas/project.schema';

interface LightingSystemProps {
  config: LightingConfigData;
}

function degToRad(deg: number) {
  return (deg * Math.PI) / 180;
}

function sunPosition(azimuthDeg: number, elevationDeg: number, distance = 12): [number, number, number] {
  const azRad = degToRad(azimuthDeg);
  const elRad = degToRad(elevationDeg);
  const x = distance * Math.sin(azRad) * Math.cos(elRad);
  const y = distance * Math.sin(elRad);
  const z = distance * Math.cos(azRad) * Math.cos(elRad);
  return [x, y, z];
}

export function LightingSystem({ config }: LightingSystemProps) {
  const sunPos = useMemo(
    () => sunPosition(config.sunAzimuthDeg, config.sunElevationDeg),
    [config.sunAzimuthDeg, config.sunElevationDeg]
  );

  const skyColor = useMemo(() => new THREE.Color('#DCEBFF'), []);
  const groundColor = useMemo(() => new THREE.Color('#786B59'), []);
  const nightSky = useMemo(() => new THREE.Color('#1E2433'), []);
  const nightGround = useMemo(() => new THREE.Color('#0E1118'), []);

  if (config.mode === 'day') {
    return (
      <>
        <hemisphereLight
          args={[skyColor, groundColor, Math.max(0.45, config.ambientIntensity)]}
        />
        <directionalLight
          position={sunPos}
          intensity={1.5}
          color="#FFF7EA"
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-camera-near={0.5}
          shadow-camera-far={35}
          shadow-camera-left={-8}
          shadow-camera-right={8}
          shadow-camera-top={8}
          shadow-camera-bottom={-8}
          shadow-bias={-0.0005}
        />
      </>
    );
  }

  // Night mode: dim ambient (#1E2433) — dynamic lights come from up to 4 scene objects
  return (
    <>
      <ambientLight intensity={0.18} color="#1E2433" />
      <hemisphereLight args={[nightSky, nightGround, 0.22]} />
    </>
  );
}
