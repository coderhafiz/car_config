"use client";

import { Suspense, useEffect, useRef, useMemo, useState } from "react";
import { Canvas, useThree, useFrame, RootState } from "@react-three/fiber";
import {
  Environment,
  PerspectiveCamera,
  PerformanceMonitor,
  OrbitControls,
  Html,
} from "@react-three/drei";
import * as THREE from "three";
import { easing } from "maath";

import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";
import { motion } from "framer-motion";
import {
  Model,
  Showroom,
  ConfigState,
  PreloadModels,
  PreloadTextures,
  MODELS,
} from "./Model";
import { MultiAngleSnapshots } from "./SpecificationSheet";

if (typeof window !== "undefined") {
  RectAreaLightUniformsLib.init();

  const originalWarn = console.warn;
  console.warn = (...args) => {
    if (args[0] && typeof args[0] === "string") {
      if (args[0].includes("THREE.Clock")) return;
      if (args[0].includes("THREE.KTX2Loader")) return;
    }
    originalWarn(...args);
  };
}

// Studio HDRI as a gain-map set: [SDR base, gain map, metadata] (order required by GainMapLoader).
// Stable module-level reference so useLoader's cache key never changes between renders.
const HDRI_GAINMAP_FILES = [
  "/hdri/story_studio_05_1k.jpg",
  "/hdri/story_studio_05_1k-gainmap.jpg",
  "/hdri/story_studio_05_1k.json",
];

interface ConfiguratorCanvasProps {
  onLoaded: () => void;
  config: ConfigState;
  isInitialLoading?: boolean;
  isCollapsed: boolean;
  setConfig?: React.Dispatch<React.SetStateAction<ConfigState>>;
  captureRef?: React.MutableRefObject<(() => Promise<MultiAngleSnapshots>) | null>;
}

function CanvasLoader({ hidden }: { hidden?: boolean }) {
  if (hidden) return null;
  return (
    <Html center style={{ zIndex: 0 }}>
      <div className="flex flex-col items-center justify-center min-w-50 pointer-events-none select-none">
        <div className="relative w-16 h-16">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
            className="absolute inset-0 border-4 border-brand-primary/20 border-t-brand-primary rounded-full"
          />
          <motion.div
            animate={{ rotate: -360 }}
            transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
            className="absolute inset-2 border-4 border-brand-secondary/20 border-t-brand-secondary rounded-full"
          />
        </div>
        <p className="mt-4 text-[10px] font-bold text-text-muted uppercase tracking-[0.3em] whitespace-nowrap">
          Loading Vehicle
        </p>
      </div>
    </Html>
  );
}

function SceneContent({
  config,
  onLoaded,
  isInitialLoading,
  isCollapsed,
  carRotationRef,
  isDraggingCarRef,
  onPlacementHit,
  captureRef,
}: {
  captureRef?: React.MutableRefObject<(() => Promise<MultiAngleSnapshots>) | null>;
  config: ConfigState;
  onLoaded: () => void;
  isInitialLoading: boolean;
  isCollapsed: boolean;
  carRotationRef: React.MutableRefObject<number>;
  isDraggingCarRef: React.MutableRefObject<boolean>;
  onPlacementHit?: (position: [number, number, number], rotation: [number, number, number], meshName?: string) => void;
}) {
  const { size } = useThree();
  const isMobile = size.width < 640;
  const isLandscape = size.width > size.height;
  const isMobileDevice = useMemo(
    () =>
      isMobile ||
      size.width < 768 ||
      (typeof navigator !== "undefined" &&
        (/Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i.test(
          navigator.userAgent,
        ) ||
          navigator.maxTouchPoints > 1)),
    [isMobile, size.width],
  );

  const modelInfo =
    MODELS.find((m) => m.id === config.selectedModel) || MODELS[0];

  // Camera preset based on view mode
  const activeCamera =
    config.viewMode === "interior"
      ? modelInfo.interiorCamera
      : modelInfo.exteriorCamera;

  const { xTarget, yTarget } = useMemo(() => {
    let y = 35;
    let x = 0;

    if (config.viewMode === "interior") {
      // Interior view: look at dashboard level
      x = 0;
      y = 55;
    } else if (isLandscape && size.height < 700) {
      x = -150;
      y = 35;
    } else if (isMobile) {
      x = 0;
      y = 32;
    } else {
      x = 0;
      y = 35;
    }
    return { xTarget: x, yTarget: y };
  }, [isMobile, isLandscape, size.height, config.viewMode]);

  const targetPos = useRef(new THREE.Vector3(...activeCamera.position));
  const targetFoc = useRef(new THREE.Vector3(xTarget, yTarget, 0));
  const targetLookDir = useRef(new THREE.Vector3(0, 0, 1));
  const panOffsetYRef = useRef(0);
  const isUserInteracting = useRef(false);
  const isAutoFraming = useRef(true);
  const prevViewKey = useRef("");

  // Re-enable auto-framing on model/view/layout changes (and exterior zoom changes)
  useEffect(() => {
    if (config.viewMode === "exterior") {
      isAutoFraming.current = true;
    }
  }, [config.zoom, config.viewMode]);

  useEffect(() => {
    isAutoFraming.current = true;
  }, [
    isMobile,
    isLandscape,
    size.height,
    config.selectedModel,
    config.viewMode,
  ]);

  // Update camera targets for both exterior and interior views
  useEffect(() => {
    const viewKey = `${config.selectedModel}-${config.viewMode}-${isMobile}-${isLandscape}-${size.height < 700}`;
    const viewChanged = prevViewKey.current !== viewKey;
    prevViewKey.current = viewKey;

    if (config.viewMode === "interior") {
      if (viewChanged) {
        const basePos = new THREE.Vector3(...activeCamera.position);
        const baseFoc = new THREE.Vector3(...activeCamera.target);
        const lookDir = baseFoc.clone().sub(basePos).normalize();

        const isPortrait = isMobile && !isLandscape;
        const mobileBackOffset = isPortrait ? 4 : 0;
        targetPos.current
          .copy(basePos)
          .addScaledVector(lookDir, -mobileBackOffset);
        targetLookDir.current.copy(lookDir);
        // Look directly at the dashboard/steering wheel target during transition
        targetFoc.current.copy(baseFoc);
        isAutoFraming.current = true;
      }
    } else {
      // Scale camera outward based on zoom slider (700 default = ~comfortable exterior distance)
      // On mobile portrait, pull back further so the entire car body fits horizontally.
      const mobileFit = isMobile && !isLandscape ? 1.48 : 1;
      const zoomFactor = ((1100 - config.zoom) / 400) * mobileFit; // 0.25 (close) → 2.5 (far)
      const basePos = new THREE.Vector3(...activeCamera.position);
      const baseFoc = new THREE.Vector3(xTarget, yTarget, 0);
      const baseDist = basePos.distanceTo(baseFoc);

      if (viewChanged) {
        targetFoc.current.copy(baseFoc);
        targetPos.current.set(
          basePos.x * zoomFactor,
          Math.min(110, basePos.y * zoomFactor),
          basePos.z * zoomFactor,
        );
      } else {
        const dir = targetPos.current.clone().sub(targetFoc.current);
        if (dir.lengthSq() > 0.0001) {
          dir.normalize();
          targetPos.current
            .copy(targetFoc.current)
            .addScaledVector(dir, baseDist * zoomFactor);
          targetPos.current.y = Math.min(115, targetPos.current.y);
        } else {
          targetPos.current.set(
            basePos.x * zoomFactor,
            Math.min(110, basePos.y * zoomFactor),
            basePos.z * zoomFactor,
          );
        }
      }
    }
  }, [
    config.zoom,
    config.viewMode,
    config.selectedModel,
    isMobile,
    isLandscape,
    size.height,
    xTarget,
    yTarget,
    activeCamera,
  ]);

  const superloopSpotRef = useRef<THREE.SpotLight>(null!);
  const superloopCenterRef = useRef<THREE.PointLight>(null!);
  const superloopFrontRef = useRef<THREE.SpotLight>(null!);
  const ambientLightRef = useRef<THREE.AmbientLight>(null!);
  const interiorFillRef = useRef<THREE.PointLight>(null!);

  const { gl, scene, camera } = useThree();

  // Expose multi-angle snapshot capture to Specification Sheet
  useEffect(() => {
    if (!captureRef) return;
    captureRef.current = async (): Promise<MultiAngleSnapshots> => {
      const renderer = gl as THREE.WebGLRenderer;
      const currentCamera = camera as THREE.PerspectiveCamera;

      const savedPos = currentCamera.position.clone();
      const savedRot = currentCamera.rotation.clone();
      const savedFov = currentCamera.fov;

      const originalSize = new THREE.Vector2();
      renderer.getSize(originalSize);
      const originalPixelRatio = renderer.getPixelRatio();

      // Enforce a fixed 16:10 studio snapshot buffer so mobile portrait viewports NEVER stretch or deform
      const snapWidth = 960;
      const snapHeight = 600;

      renderer.setPixelRatio(1);
      renderer.setSize(snapWidth, snapHeight, false);

      const snapCamera = new THREE.PerspectiveCamera(
        32,
        snapWidth / snapHeight,
        1,
        2000,
      );
      snapCamera.updateProjectionMatrix();

      const theta = carRotationRef.current || 0;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      const getPos = (x: number, y: number, z: number): [number, number, number] => {
        const nx = x * cosT + z * sinT;
        const nz = -x * sinT + z * cosT;
        return [nx, y, nz];
      };

      const views = [
        { key: "front" as const, pos: getPos(0, 34, 305), target: [0, 20, 0] },
        { key: "back" as const, pos: getPos(0, 34, -305), target: [0, 20, 0] },
        { key: "left" as const, pos: getPos(-315, 26, 0), target: [0, 20, 0] },
        { key: "right" as const, pos: getPos(315, 26, 0), target: [0, 20, 0] },
      ];

      // Temporarily hide studio props (plants, vases) during snapshots so the vehicle profile is unobstructed
      const hiddenProps: THREE.Object3D[] = [];
      scene.traverse((obj) => {
        const name = (obj.name || "").toLowerCase();
        if (name.includes("plant") || name.includes("vase") || name.includes("pot") || name.includes("leaf")) {
          if (obj.visible) {
            obj.visible = false;
            hiddenProps.push(obj);
          }
        }
      });

      const snaps: MultiAngleSnapshots = { front: "", back: "", left: "", right: "" };

      for (const v of views) {
        snapCamera.position.set(v.pos[0], v.pos[1], v.pos[2]);
        snapCamera.lookAt(v.target[0], v.target[1], v.target[2]);
        snapCamera.updateMatrixWorld();
        renderer.render(scene, snapCamera);
        snaps[v.key] = renderer.domElement.toDataURL("image/jpeg", 0.92);
      }

      // Restore studio props
      hiddenProps.forEach((obj) => (obj.visible = true));

      // Restore original renderer buffer dimensions, pixel ratio, and current camera
      renderer.setPixelRatio(originalPixelRatio);
      renderer.setSize(originalSize.x, originalSize.y, false);

      currentCamera.position.copy(savedPos);
      currentCamera.rotation.copy(savedRot);
      currentCamera.fov = savedFov;
      currentCamera.updateProjectionMatrix();
      currentCamera.updateMatrixWorld();
      renderer.render(scene, currentCamera);

      return snaps;
    };

    return () => {
      if (captureRef) captureRef.current = null;
    };
  }, [gl, scene, camera, captureRef, carRotationRef]);



  useEffect(() => {
    const renderer = gl as THREE.WebGLRenderer;
    renderer.toneMapping = THREE.AgXToneMapping;
    renderer.toneMappingExposure = 1.35;
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    return () => {
      gl.shadowMap.autoUpdate = true;
    };
  }, [gl]);

  useEffect(() => {
    if (superloopSpotRef.current) superloopSpotRef.current.intensity = 0;
    if (superloopCenterRef.current) superloopCenterRef.current.intensity = 0;
    if (superloopFrontRef.current) superloopFrontRef.current.intensity = 0;
    if (ambientLightRef.current) ambientLightRef.current.intensity = 0;
    if (interiorFillRef.current) interiorFillRef.current.intensity = 0;
    gl.shadowMap.needsUpdate = true;
  }, [config.selectedModel, gl]);

  useFrame((state, delta) => {
    const isInterior = config.viewMode === "interior";
    // Boost studio illumination in interior mode so the cockpit details,
    // dashboard instrumentation, and leather cabin textures are clearly and brightly visible
    const studioMultiplier = isInterior ? 1.85 : 1.0;
    const ambientMultiplier = isInterior ? 4.2 : 1.0;

    // Powerful downward illumination from Superloop Light 200 ring directly onto vehicle
    const targetSpot = config.lightIntensity * 7.5 * studioMultiplier;
    if (superloopSpotRef.current && Math.abs(superloopSpotRef.current.intensity - targetSpot) > 0.005) {
      easing.damp(superloopSpotRef.current, "intensity", targetSpot, 0.25, delta);
    }
    // Strong overhead studio flood emitted from inside the ring light
    const targetCenter = config.lightIntensity * 16.0 * studioMultiplier;
    if (superloopCenterRef.current && Math.abs(superloopCenterRef.current.intensity - targetCenter) > 0.005) {
      easing.damp(superloopCenterRef.current, "intensity", targetCenter, 0.25, delta);
    }
    // Front studio fill from the front ring light arc to illuminate the front hood, grille, and headlights
    const targetFront = config.lightIntensity * 6.5 * studioMultiplier;
    if (superloopFrontRef.current && Math.abs(superloopFrontRef.current.intensity - targetFront) > 0.005) {
      easing.damp(superloopFrontRef.current, "intensity", targetFront, 0.25, delta);
    }

    // Ambient studio bounce so sculpt lines and shadows are distinct and never pitch black
    const targetAmbient = config.lightIntensity * 0.45 * ambientMultiplier;
    if (ambientLightRef.current && Math.abs(ambientLightRef.current.intensity - targetAmbient) > 0.005) {
      easing.damp(ambientLightRef.current, "intensity", targetAmbient, 0.25, delta);
    }
    if (interiorFillRef.current) {
      const targetFill = isInterior ? config.lightIntensity * 1.35 : 0;
      if (Math.abs(interiorFillRef.current.intensity - targetFill) > 0.005) {
        easing.damp(interiorFillRef.current, "intensity", targetFill, 0.25, delta);
      }
      interiorFillRef.current.visible = isInterior || interiorFillRef.current.intensity > 0.05;
    }

    // Smoothly adjust camera FOV for interior zoom and pan the scene on mobile
    // so the car sits centered in the uncovered screen area above the opened config panel.
    if (state.camera instanceof THREE.PerspectiveCamera) {
      const isPortrait = isMobile && !isLandscape;
      const targetFov =
        config.viewMode === "interior"
          ? isPortrait
            ? config.zoom >= 700
              ? 75 - ((config.zoom - 700) / 300) * 23 // 700 → 75°, 1000 → 52°
              : 75 + ((700 - config.zoom) / 600) * 23 // 700 → 75°, 100 → 98°
            : config.zoom >= 700
              ? 45 - ((config.zoom - 700) / 300) * 27
              : 45 + ((700 - config.zoom) / 600) * 30
          : isPortrait
            ? 54
            : 45;
      if (Math.abs(state.camera.fov - targetFov) > 0.05) {
        easing.damp(state.camera, "fov", targetFov, 0.25, delta);
        state.camera.updateProjectionMatrix();
      }

      const targetPanY =
        isPortrait
          ? isCollapsed
            ? size.height * 0.03
            : config.viewMode === "interior"
              ? size.height * 0.16
              : size.height * 0.25
          : 0;
      if (Math.abs(panOffsetYRef.current - targetPanY) > 0.2) {
        easing.damp(panOffsetYRef, "current", targetPanY, 0.22, delta);
        if (Math.abs(panOffsetYRef.current) > 0.5) {
          state.camera.setViewOffset(
            size.width,
            size.height,
            0,
            panOffsetYRef.current,
            size.width,
            size.height,
          );
        } else {
          state.camera.clearViewOffset();
        }
      }
    }

    const controls = (
      state as RootState & {
        controls?: { target: THREE.Vector3; update: () => void };
      }
    ).controls;

    if (isUserInteracting.current) {
      if (config.viewMode === "exterior") {
        // Keep target refs synced with manual OrbitControls rotation/panning in exterior mode
        targetPos.current.copy(state.camera.position);
        if (controls) {
          targetFoc.current.copy(controls.target);
        }
      }
      return;
    }

    if (!isAutoFraming.current) return;

    easing.damp3(state.camera.position, targetPos.current, 0.35, delta);

    if (controls) {
      easing.damp3(controls.target, targetFoc.current, 0.35, delta);
      controls.update();

      const posDistSq = state.camera.position.distanceToSquared(targetPos.current);
      const focDistSq = controls.target.distanceToSquared(targetFoc.current);

      if (posDistSq < 0.0064 && focDistSq < 0.0064) {
        state.camera.position.copy(targetPos.current);
        controls.target.copy(targetFoc.current);

        if (config.viewMode === "interior") {
          // Once arrived in the driver's seat, set the orbit pivot 0.01 units ahead
          // along the line of sight for 360° first-person look-around
          controls.target
            .copy(targetPos.current)
            .addScaledVector(targetLookDir.current, 0.01);
        }

        controls.update();
        isAutoFraming.current = false;
      }
    }
  });

  return (
    <>
      <OrbitControls
        makeDefault
        enableDamping={true}
        dampingFactor={config.viewMode === "interior" ? 0.05 : 0.08}
        rotateSpeed={config.viewMode === "interior" ? 0.4 : 0.8}
        minPolarAngle={config.viewMode === "interior" ? 0.05 : 0}
        maxPolarAngle={
          config.viewMode === "exterior" ? Math.PI / 2 - 0.02 : Math.PI - 0.05
        }
        enablePan={false}
        enableZoom={false}
        enableRotate={config.viewMode === "interior"}
        onStart={() => {
          isUserInteracting.current = true;
          isAutoFraming.current = false;
        }}
        onEnd={() => {
          isUserInteracting.current = false;
        }}
        touches={
          config.viewMode === "interior"
            ? {
                ONE: THREE.TOUCH.ROTATE,
                TWO: THREE.TOUCH.ROTATE,
              }
            : undefined
        }
        mouseButtons={
          config.viewMode === "interior"
            ? {
                LEFT: THREE.MOUSE.ROTATE,
              }
            : {}
        }
      />

      {!isMobileDevice ? (
        <Environment
          // Gain-map HDR (SDR JPEG + gain map JPEG + metadata, ~67 KB) decoded on the GPU
          // via @monogrid/gainmap-js — replaces the 1.38 MB Radiance .hdr
          files={HDRI_GAINMAP_FILES}
          environmentIntensity={0.65 * config.lightIntensity}
          background={false}
        />
      ) : (
        <directionalLight
          position={[45, 120, 50]}
          intensity={config.lightIntensity * 2.4}
          color="#fffbf7"
          castShadow={false}
        />
      )}

      <ambientLight
        ref={ambientLightRef}
        intensity={config.lightIntensity * 0.25}
      />

      {/* Key studio spotlight focused directly downward from Superloop Light 200 */}
      <spotLight
        ref={superloopSpotRef}
        position={[0, 130, 0]}
        angle={Math.PI / 2.6}
        penumbra={0.7}
        decay={0.2}
        distance={300}
        intensity={config.lightIntensity * 7.5}
        color="#fffaf2"
        castShadow
        shadow-mapSize={isMobile ? [1024, 1024] : [2048, 2048]}
        shadow-bias={0.00002}
        shadow-normalBias={0.05}
      />

      {/* Powerful overhead studio flood emitted from inside the ring light */}
      <pointLight
        ref={superloopCenterRef}
        position={[0, 126, 0]}
        distance={300}
        decay={0.25}
        intensity={config.lightIntensity * 16.0}
        color="#fffaf2"
      />

      {/* Front-angled studio fill from front ring arc to brightly light the hood, headlights & grille */}
      <spotLight
        ref={superloopFrontRef}
        position={[0, 126, 75]}
        angle={Math.PI / 2.8}
        penumbra={0.8}
        decay={0.25}
        distance={300}
        intensity={config.lightIntensity * 6.5}
        color="#fffaf2"
      />

      {/* Interior cabin fill light: illuminates steering wheel, dashboard & cabin leather */}
      <pointLight
        ref={interiorFillRef}
        position={[0, 52, 4]}
        color="#fffbf6"
        decay={1.0}
        distance={140}
        intensity={0}
        visible={config.viewMode === "interior"}
      />

      <Suspense fallback={<CanvasLoader hidden={isInitialLoading} />}>
        <Showroom lightIntensity={config.lightIntensity} mainColor={config.mainColor} />
        <Model
          config={config}
          onFirstPaint={onLoaded}
          carRotationRef={carRotationRef}
          isDraggingCarRef={isDraggingCarRef}
          onPlacementHit={onPlacementHit}
        />
      </Suspense>
    </>
  );
}

export default function ConfiguratorCanvas({
  onLoaded,
  config,
  isInitialLoading = false,
  isCollapsed,
  setConfig,
  captureRef,
}: ConfiguratorCanvasProps) {
  const carRotationRef = useRef(config.rotationY);
  const prevModelRef = useRef(config.selectedModel);

  // Sync programmatic angle preset changes (Front, Back, Left, Right) to carRotationRef via shortest angular path
  useEffect(() => {
    if (prevModelRef.current !== config.selectedModel) {
      prevModelRef.current = config.selectedModel;
      carRotationRef.current = config.rotationY;
      return;
    }
    const cur = carRotationRef.current;
    let diff = (config.rotationY - cur) % (Math.PI * 2);
    if (diff > Math.PI) diff -= Math.PI * 2;
    if (diff < -Math.PI) diff += Math.PI * 2;
    carRotationRef.current = cur + diff;
  }, [config.rotationY, config.selectedModel]);

  const handlePlacementHit = (
    pos: [number, number, number],
    rot: [number, number, number],
    meshName?: string
  ) => {
    if (!setConfig) return;
    setConfig((prev) => {
      const stickers = prev.stickers || [];
      const activeId = prev.activeStickerId || stickers[0]?.id;
      if (!activeId) {
        const uniqueId = `sticker-placed-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`;
        const newSticker = {
          id: uniqueId,
          name: "Custom Placement",
          textureUrl: "/stickers/apex-gt.svg",
          position: pos,
          rotation: rot,
          scale: [34, 34, 16] as [number, number, number],
          targetMeshName: meshName,
          preset: "custom" as const,
          mirrored: false,
        };
        return {
          ...prev,
          stickers: [...stickers, newSticker],
          activeStickerId: uniqueId,
          stickerPlacementMode: false,
        };
      }

      const updated = stickers.map((s) => {
        if (s.id === activeId) {
          return {
            ...s,
            position: pos,
            rotation: rot,
            targetMeshName: meshName,
            preset: "custom" as const,
          };
        }
        return s;
      });

      return {
        ...prev,
        stickers: updated,
        stickerPlacementMode: false,
      };
    });
  };
  const isDraggingCarRef = useRef(false);
  const didMoveCarRef = useRef(false);
  const lastPointerXRef = useRef(0);
  const [isMobileViewport] = useState(
    () =>
      typeof window !== "undefined" &&
      (window.innerWidth < 768 || navigator.maxTouchPoints > 1)
  );
  const [dpr, setDpr] = useState(() => (isMobileViewport ? 1.15 : 1.5));

  const canDragRotateCar = config.viewMode === "exterior";

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (config.stickerPlacementMode) {
      // Allow 3D canvas Raycast to receive click for BVH decal placement
      return;
    }
    if (e.button !== 0 || !canDragRotateCar) return;
    isDraggingCarRef.current = true;
    didMoveCarRef.current = false;
    lastPointerXRef.current = e.clientX;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingCarRef.current || !canDragRotateCar) return;
    const deltaX = e.clientX - lastPointerXRef.current;
    if (Math.abs(deltaX) > 0) {
      didMoveCarRef.current = true;
    }
    lastPointerXRef.current = e.clientX;
    carRotationRef.current += deltaX * 0.007;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDraggingCarRef.current) {
      isDraggingCarRef.current = false;
      if (didMoveCarRef.current && setConfig) {
        const finalRot = carRotationRef.current;
        setConfig((prev) => ({ ...prev, rotationY: finalRot }));
      }
      didMoveCarRef.current = false;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
  };

  return (
    <div
      className={`relative w-full h-full touch-none select-none ${
        config.stickerPlacementMode ? "cursor-crosshair" : canDragRotateCar ? "cursor-grab active:cursor-grabbing" : ""
      }`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      <Canvas
        shadows={{ type: THREE.PCFShadowMap }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
          stencil: false,
          depth: true,
          preserveDrawingBuffer: false,
          toneMapping: THREE.AgXToneMapping,
          toneMappingExposure: 1.25,
        }}
        dpr={dpr}
        className="w-full h-full"
      >
        <PreloadModels />
        <PreloadTextures />
        <PerformanceMonitor
          onDecline={() => setDpr(isMobileViewport ? 0.9 : 1.0)}
          onIncline={() => setDpr(isMobileViewport ? 1.2 : 1.5)}
        />

        <Suspense fallback={null}>
          <PerspectiveCamera
            makeDefault
            position={[250, 250, 250]}
            fov={45}
            far={10000}
          />

          <SceneContent
            config={config}
            onLoaded={onLoaded}
            isInitialLoading={isInitialLoading}
            isCollapsed={isCollapsed}
            carRotationRef={carRotationRef}
            isDraggingCarRef={isDraggingCarRef}
            onPlacementHit={handlePlacementHit}
            captureRef={captureRef}
          />
        </Suspense>
      </Canvas>
    </div>
  );
}
