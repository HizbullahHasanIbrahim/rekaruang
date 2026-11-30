'use client';
// src/components/editor/SceneCanvas.tsx
// Main WebGL2 viewport — renders the room, parametric objects, lighting,
// drag-and-drop with snapping, adaptive DPR, WebGL context recovery,
// thumbnail capture, and high-res clean PNG export.

import React, {
  useRef,
  useEffect,
  useCallback,
  useState,
  useMemo,
} from 'react';
import { Canvas, useThree, useFrame, type ThreeEvent } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { RoomGenerator } from '@/engine/room/RoomGenerator';
import { LightingSystem } from '@/engine/lighting/LightingSystem';
import { GridFloor } from './GridFloor';
import { SelectionGizmo } from './SelectionGizmo';
import { GENERATORS } from '@/engine/generators';
import { useEditorStore } from '@/stores/useEditorStore';
import { CM_TO_M, MAX_NIGHT_LIGHTS } from '@/lib/constants';
import type { SceneObjectData } from '@/schemas/project.schema';

// ── Export bridge (imperative high-res PNG capture) ───────────────────────────

export type PngExporterFn = (
  width: number,
  height: number,
  includeGrid: boolean
) => string | null;

// ── FPS Monitor ───────────────────────────────────────────────────────────────

function FpsTracker({ onFps }: { onFps: (fps: number) => void }) {
  const frameCount = useRef(0);
  const lastTime = useRef(0);

  useFrame(() => {
    const now = performance.now();
    if (lastTime.current === 0) {
      lastTime.current = now;
      return;
    }
    frameCount.current++;
    if (now - lastTime.current >= 1000) {
      onFps(Math.round((frameCount.current * 1000) / (now - lastTime.current)));
      frameCount.current = 0;
      lastTime.current = now;
    }
  });

  return null;
}

// ── Adaptive DPR controller ───────────────────────────────────────────────────
// Max 1.5 while dragging/orbiting, up to 2.0 when idle.

function AdaptiveDprController({ isInteracting }: { isInteracting: boolean }) {
  const { gl } = useThree();

  useEffect(() => {
    const maxDpr = isInteracting ? 1.5 : 2.0;
    gl.setPixelRatio(Math.min(maxDpr, window.devicePixelRatio || 1));
  }, [gl, isInteracting]);

  return null;
}

// ── WebGL context loss recovery ───────────────────────────────────────────────

function ContextLossHandler({
  onLost,
  onRestored,
}: {
  onLost: () => void;
  onRestored: () => void;
}) {
  const { gl } = useThree();
  useEffect(() => {
    const canvas = gl.domElement;
    const handleLost = (e: Event) => {
      e.preventDefault();
      onLost();
    };
    const handleRestored = () => onRestored();
    canvas.addEventListener('webglcontextlost', handleLost);
    canvas.addEventListener('webglcontextrestored', handleRestored);
    return () => {
      canvas.removeEventListener('webglcontextlost', handleLost);
      canvas.removeEventListener('webglcontextrestored', handleRestored);
    };
  }, [gl, onLost, onRestored]);
  return null;
}

// ── Thumbnail & PNG Exporter Bridge ──────────────────────────────────────────

function CaptureBridge({
  gizmoGroupRef,
  gridGroupRef,
  onRegisterExporter,
}: {
  gizmoGroupRef: React.RefObject<THREE.Group | null>;
  gridGroupRef: React.RefObject<THREE.Group | null>;
  onRegisterExporter?: (fn: PngExporterFn | null) => void;
}) {
  const { gl, scene, camera } = useThree();
  const setThumbnailCapturer = useEditorStore((s) => s.setThumbnailCapturer);

  // Register compressed thumbnail capturer (320x180 WebP/JPEG <= 30 KB)
  useEffect(() => {
    const captureThumbnail = (): string | null => {
      try {
        const hiddenGizmos: THREE.Object3D[] = [];
        scene.traverse((obj) => {
          if (obj.userData?.isGizmo && obj.visible) {
            obj.visible = false;
            hiddenGizmos.push(obj);
          }
        });
        gl.render(scene, camera);
        for (const g of hiddenGizmos) g.visible = true;

        const offscreen = document.createElement('canvas');
        offscreen.width = 320;
        offscreen.height = 180;
        const ctx = offscreen.getContext('2d');
        if (!ctx) return null;
        ctx.drawImage(gl.domElement, 0, 0, 320, 180);

        let dataUrl = offscreen.toDataURL('image/webp', 0.6);
        if (!dataUrl.startsWith('data:image/webp') || dataUrl.length > 30000) {
          dataUrl = offscreen.toDataURL('image/jpeg', 0.55);
        }
        return dataUrl.length <= 30000 ? dataUrl : offscreen.toDataURL('image/jpeg', 0.35);
      } catch {
        return null;
      }
    };

    setThumbnailCapturer(captureThumbnail);
    return () => setThumbnailCapturer(null);
  }, [gl, scene, camera, setThumbnailCapturer]);

  // Register clean high-res PNG exporter
  useEffect(() => {
    if (!onRegisterExporter) return;
    const exportPng: PngExporterFn = (width, height, includeGrid) => {
      try {
        const prevSize = new THREE.Vector2();
        gl.getSize(prevSize);
        const prevPixelRatio = gl.getPixelRatio();
        const prevAspect =
          camera instanceof THREE.PerspectiveCamera ? camera.aspect : 16 / 9;

        const hiddenGizmos: THREE.Object3D[] = [];
        scene.traverse((obj) => {
          if (obj.userData?.isGizmo && obj.visible) {
            obj.visible = false;
            hiddenGizmos.push(obj);
          }
        });
        const prevGridVis = gridGroupRef.current?.visible ?? true;
        if (gridGroupRef.current) gridGroupRef.current.visible = includeGrid;

        gl.setPixelRatio(1);
        gl.setSize(width, height, false);
        if (camera instanceof THREE.PerspectiveCamera) {
          camera.aspect = width / height;
          camera.updateProjectionMatrix();
        }

        gl.render(scene, camera);
        const dataUrl = gl.domElement.toDataURL('image/png');

        // Restore viewport
        gl.setPixelRatio(prevPixelRatio);
        gl.setSize(prevSize.x, prevSize.y, false);
        if (camera instanceof THREE.PerspectiveCamera) {
          camera.aspect = prevAspect;
          camera.updateProjectionMatrix();
        }
        for (const g of hiddenGizmos) g.visible = true;
        if (gridGroupRef.current) gridGroupRef.current.visible = prevGridVis;
        gl.render(scene, camera);

        return dataUrl;
      } catch {
        return null;
      }
    };

    onRegisterExporter(exportPng);
    return () => onRegisterExporter(null);
  }, [gl, scene, camera, gizmoGroupRef, gridGroupRef, onRegisterExporter]);

  return null;
}

// ── Single scene object (generator wrapper) ───────────────────────────────────

interface SceneObjectMeshProps {
  object: SceneObjectData;
  yOffsetM?: number;
  isSelected: boolean;
  isNightMode: boolean;
  canEmitLight: boolean;
  onSelect: (id: string) => void;
  onStartDrag: (id: string) => void;
  gizmoGroupRef: React.RefObject<THREE.Group | null>;
}

function SceneObjectMesh({
  object,
  yOffsetM = 0,
  isSelected,
  isNightMode,
  canEmitLight,
  onSelect,
  onStartDrag,
}: SceneObjectMeshProps) {
  const groupRef = useRef<THREE.Group>(null);
  const Generator = GENERATORS[object.catalogAssetId];

  const posM: [number, number, number] = [
    object.positionX * CM_TO_M,
    object.positionY * CM_TO_M + yOffsetM,
    object.positionZ * CM_TO_M,
  ];

  const [bbox, setBbox] = useState<THREE.Box3 | null>(null);

  useEffect(() => {
    if (isSelected && groupRef.current) {
      groupRef.current.updateWorldMatrix(true, true);
      const box = new THREE.Box3().setFromObject(groupRef.current);
      setBbox(box);
    } else {
      setBbox(null);
    }
  }, [
    isSelected,
    object.positionX,
    object.positionY,
    object.positionZ,
    object.rotationYDeg,
    object.customParams,
  ]);

  const handleClick = useCallback(
    (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation();
      onSelect(object.id);
    },
    [object.id, onSelect]
  );

  const handlePointerDown = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      if (e.button !== 0) return;
      e.stopPropagation();
      onSelect(object.id);
      onStartDrag(object.id);
    },
    [object.id, onSelect, onStartDrag]
  );

  const mergedParams = useMemo(() => {
    if (!object.lightState) return object.customParams as Record<string, unknown>;
    return {
      ...(object.customParams as Record<string, unknown>),
      lightOn: object.lightState.on,
      intensity: object.lightState.intensity,
    };
  }, [object.customParams, object.lightState]);

  if (!Generator) return null;

  const lightOn = Boolean(object.lightState?.on) && isNightMode && canEmitLight;

  return (
    <group
      ref={groupRef}
      position={posM}
      rotation={[0, (object.rotationYDeg * Math.PI) / 180, 0]}
    >
      <group onClick={handleClick} onPointerDown={handlePointerDown}>
        <Generator
          params={mergedParams}
          materialOverrides={object.materialOverrides as Record<string, string>}
          lightOn={lightOn}
        />
      </group>
      {isSelected && bbox && <SelectionGizmo boundingBox={bbox} />}
    </group>
  );
}

// ── Drag Controller (Raycasting against floor plane) ──────────────────────────

function DragController({
  draggingId,
  onEndDrag,
}: {
  draggingId: string | null;
  onEndDrag: () => void;
}) {
  const { camera, gl } = useThree();
  const moveObjectFromWorldDrag = useEditorStore((s) => s.moveObjectFromWorldDrag);
  const commitDrag = useEditorStore((s) => s.commitDrag);

  useEffect(() => {
    if (!draggingId) return;

    const raycaster = new THREE.Raycaster();
    const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hitPoint = new THREE.Vector3();
    const ndc = new THREE.Vector2();

    const handlePointerMove = (ev: PointerEvent) => {
      const rect = gl.domElement.getBoundingClientRect();
      ndc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      if (raycaster.ray.intersectPlane(floorPlane, hitPoint)) {
        const worldXCm = hitPoint.x / CM_TO_M;
        const worldZCm = hitPoint.z / CM_TO_M;
        moveObjectFromWorldDrag(draggingId, worldXCm, worldZCm, !ev.shiftKey);
      }
    };

    const handlePointerUp = () => {
      commitDrag();
      onEndDrag();
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [draggingId, camera, gl, moveObjectFromWorldDrag, commitDrag, onEndDrag]);

  return null;
}

// ── Scene content ─────────────────────────────────────────────────────────────

interface SceneContentProps {
  showGrid: boolean;
  onFps: (fps: number) => void;
  onRegisterExporter?: (fn: PngExporterFn | null) => void;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
}

function SceneContent({
  showGrid,
  onFps,
  onRegisterExporter,
  controlsRef,
}: SceneContentProps) {
  const project = useEditorStore((s) => s.project);
  const selectedObjectId = useEditorStore((s) => s.selectedObjectId);
  const isDragging = useEditorStore((s) => s.isDragging);
  const cameraResetNonce = useEditorStore((s) => s.cameraResetNonce);
  const selectObject = useEditorStore((s) => s.selectObject);
  const setDragging = useEditorStore((s) => s.setDragging);

  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [isOrbiting, setIsOrbiting] = useState(false);

  const gizmoGroupRef = useRef<THREE.Group>(null);
  const gridGroupRef = useRef<THREE.Group>(null);
  const { camera } = useThree();

  // Reset camera when requested
  useEffect(() => {
    if (cameraResetNonce === 0 || !project) return;
    const [px, py, pz] = project.cameraState.position;
    const [tx, ty, tz] = project.cameraState.target;
    camera.position.set(px, py, pz);
    if (controlsRef.current) {
      controlsRef.current.target.set(tx, ty, tz);
      controlsRef.current.update();
    }
  }, [cameraResetNonce, camera, controlsRef, project]);

  // Listen to OrbitControls start/end for adaptive DPR
  useEffect(() => {
    const ctrl = controlsRef.current;
    if (!ctrl) return;
    const onStart = () => setIsOrbiting(true);
    const onEnd = () => setIsOrbiting(false);
    ctrl.addEventListener('start', onStart);
    ctrl.addEventListener('end', onEnd);
    return () => {
      ctrl.removeEventListener('start', onStart);
      ctrl.removeEventListener('end', onEnd);
    };
  }, [controlsRef]);

  const isNightMode = project?.lighting.mode === 'night';

  // Enforce max 4 dynamic lights in night mode
  const allowedLightIds = useMemo(() => {
    const set = new Set<string>();
    if (!project || !isNightMode) return set;
    for (const obj of project.objects) {
      if (obj.lightState?.on) {
        if (set.size < MAX_NIGHT_LIGHTS) {
          set.add(obj.id);
        }
      }
    }
    return set;
  }, [project, isNightMode]);

  const handleStartDrag = useCallback(
    (id: string) => {
      setDraggingId(id);
      setDragging(true);
    },
    [setDragging]
  );

  const handleEndDrag = useCallback(() => {
    setDraggingId(null);
    setDragging(false);
  }, [setDragging]);

  if (!project) return null;

  const rootObjects = project.objects.filter((o) => !o.parentObjectId);
  const childObjects = project.objects.filter((o) => o.parentObjectId !== null);

  return (
    <>
      <color
        attach="background"
        args={[isNightMode ? '#111520' : '#E8EEF5']}
      />

      <AdaptiveDprController isInteracting={isDragging || isOrbiting} />
      <ContextLossHandler
        onLost={() => console.warn('WebGL context lost')}
        onRestored={() => console.info('WebGL context restored')}
      />
      <FpsTracker onFps={onFps} />
      <CaptureBridge
        gizmoGroupRef={gizmoGroupRef}
        gridGroupRef={gridGroupRef}
        onRegisterExporter={onRegisterExporter}
      />
      <DragController draggingId={draggingId} onEndDrag={handleEndDrag} />

      <LightingSystem config={project.lighting} />

      {/* Room + invisible floor click plane for deselection */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          selectObject(null);
        }}
      >
        <RoomGenerator room={project.room} />
      </group>

      <group ref={gridGroupRef}>
        <GridFloor visible={showGrid} />
      </group>

      {/* Root objects */}
      <group>
        {rootObjects.map((obj) => (
          <SceneObjectMesh
            key={obj.id}
            object={obj}
            isSelected={selectedObjectId === obj.id}
            isNightMode={isNightMode}
            canEmitLight={allowedLightIds.has(obj.id)}
            onSelect={selectObject}
            onStartDrag={handleStartDrag}
            gizmoGroupRef={gizmoGroupRef}
          />
        ))}

        {/* Child objects (tabletop items bound to desk) */}
        {childObjects.map((child) => {
          const parent = project.objects.find((p) => p.id === child.parentObjectId);
          if (!parent) return null;
          const deskHeightCm = Number(parent.customParams.heightCm ?? 75);
          return (
            <group
              key={child.id}
              position={[
                parent.positionX * CM_TO_M,
                parent.positionY * CM_TO_M,
                parent.positionZ * CM_TO_M,
              ]}
              rotation={[0, (parent.rotationYDeg * Math.PI) / 180, 0]}
            >
              <SceneObjectMesh
                object={child}
                yOffsetM={deskHeightCm * CM_TO_M}
                isSelected={selectedObjectId === child.id}
                isNightMode={isNightMode}
                canEmitLight={allowedLightIds.has(child.id)}
                onSelect={selectObject}
                onStartDrag={handleStartDrag}
                gizmoGroupRef={gizmoGroupRef}
              />
            </group>
          );
        })}
      </group>

      {/* Gizmo visibility wrapper used during PNG export */}
      <group ref={gizmoGroupRef} />
    </>
  );
}

// ── Main SceneCanvas ──────────────────────────────────────────────────────────

export interface SceneCanvasProps {
  showGrid?: boolean;
  onFpsChange?: (fps: number) => void;
  onRegisterExporter?: (fn: PngExporterFn | null) => void;
}

export function SceneCanvas({
  showGrid = true,
  onFpsChange,
  onRegisterExporter,
}: SceneCanvasProps) {
  const project = useEditorStore((s) => s.project);
  const isDragging = useEditorStore((s) => s.isDragging);
  const cameraState = project?.cameraState;
  const [contextLost, setContextLost] = useState(false);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  const handleFps = useCallback(
    (fps: number) => {
      onFpsChange?.(fps);
    },
    [onFpsChange]
  );

  if (contextLost) {
    return (
      <div className="flex items-center justify-center w-full h-full bg-zinc-900 text-zinc-300">
        <div className="text-center space-y-3">
          <p className="text-lg font-medium">Koneksi WebGL terputus</p>
          <button
            className="px-4 py-2 bg-amber-600 hover:bg-amber-500 rounded-lg text-white text-sm font-medium"
            onClick={() => setContextLost(false)}
          >
            Pulihkan Kanvas 3D
          </button>
        </div>
      </div>
    );
  }

  return (
    <Canvas
      style={{ width: '100%', height: '100%' }}
      shadows={{ type: THREE.PCFSoftShadowMap }}
      camera={{
        position: cameraState?.position ?? [3.8, 3.2, 3.8],
        fov: 48,
        near: 0.1,
        far: 100,
      }}
      gl={{
        antialias: true,
        preserveDrawingBuffer: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.0,
      }}
      dpr={[1, 2]}
    >
      <OrbitControls
        ref={controlsRef}
        enabled={!isDragging}
        enablePan
        enableZoom
        enableRotate
        minPolarAngle={0.05}
        maxPolarAngle={Math.PI / 2.08}
        minDistance={1.2}
        maxDistance={18}
        target={cameraState?.target ?? [0, 0.75, 0]}
        makeDefault
      />
      <SceneContent
        showGrid={showGrid}
        onFps={handleFps}
        onRegisterExporter={onRegisterExporter}
        controlsRef={controlsRef}
      />
    </Canvas>
  );
}

export default SceneCanvas;
