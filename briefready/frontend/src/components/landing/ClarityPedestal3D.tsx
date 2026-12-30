"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  Lightformer,
  RoundedBox,
} from "@react-three/drei";
import {
  OVERVIEW_CAMERA_POS,
  OVERVIEW_CAMERA_TARGET,
  PEDESTAL_MODULES,
  getModuleById,
  type PedestalModuleId,
} from "@/lib/pedestalModules";
import { createCardLabelTexture } from "@/lib/canvasTextures";
import { ClarityPedestalFallback } from "./ClarityPedestalFallback";

export interface ScreenAnchor {
  x: number;
  y: number;
  visible: boolean;
}

export interface PedestalAnchorsRef {
  focused: ScreenAnchor;
  check: ScreenAnchor;
  probe: ScreenAnchor;
  lock: ScreenAnchor;
}

interface ClarityPedestal3DProps {
  selectedId: PedestalModuleId | null;
  hoveredId: PedestalModuleId | null;
  onSelect: (id: PedestalModuleId | null) => void;
  onHoverChange?: (id: PedestalModuleId | null) => void;
  anchorsRef: React.MutableRefObject<PedestalAnchorsRef>;
  dark: boolean;
  paused: boolean;
}

class WebGLErrorBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function supportsWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

function bounceOut(t: number): number {
  const n1 = 7.5625;
  const d1 = 2.75;
  if (t < 1 / d1) return n1 * t * t;
  if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
  if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
  return n1 * (t -= 2.625 / d1) * t + 0.984375;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function useStoryTextures() {
  const textures = useMemo(() => {
    const asap = createCardLabelTexture({
      bg: "#EFF6FF",
      fg: "#1E3A8A",
      border: "#93C5FD",
      text: "Need it ASAP",
      subtext: "RAW CHAT",
      width: 280,
      height: 120,
    });
    const c1 = createCardLabelTexture({
      bg: "#2563EB",
      fg: "#FFFFFF",
      text: "C1",
      subtext: "SCOPE",
      width: 192,
      height: 112,
    });
    const c2 = createCardLabelTexture({
      bg: "#06B6D4",
      fg: "#FFFFFF",
      text: "C2",
      subtext: "PAYMENTS",
      width: 192,
      height: 112,
    });
    const c3 = createCardLabelTexture({
      bg: "#1E3A8A",
      fg: "#FFFFFF",
      text: "C3",
      subtext: "DESIGN",
      width: 192,
      height: 112,
    });
    const c1Ok = createCardLabelTexture({
      bg: "#10B981",
      fg: "#FFFFFF",
      text: "C1",
      subtext: "VERIFIED",
      check: true,
      width: 224,
      height: 112,
    });
    const c2Ok = createCardLabelTexture({
      bg: "#10B981",
      fg: "#FFFFFF",
      text: "C2",
      subtext: "VERIFIED",
      check: true,
      width: 224,
      height: 112,
    });
    const c3Ok = createCardLabelTexture({
      bg: "#10B981",
      fg: "#FFFFFF",
      text: "C3",
      subtext: "VERIFIED",
      check: true,
      width: 224,
      height: 112,
    });
    const gapSlot = createCardLabelTexture({
      bg: "#FFF1F2",
      fg: "#E11D48",
      border: "#E11D48",
      text: "MISSING ?",
      subtext: "EMPTY SLOT",
      dashed: true,
      width: 240,
      height: 120,
    });
    const lateAsk = createCardLabelTexture({
      bg: "#FFFFFF",
      fg: "#0F172A",
      border: "#94A3B8",
      text: "can you also add…",
      subtext: "LATE MESSAGE",
      width: 320,
      height: 120,
    });
    const changeReq = createCardLabelTexture({
      bg: "#FFFBEB",
      fg: "#B45309",
      border: "#D97706",
      text: "Change Request",
      subtext: "POST-LOCK ASK",
      width: 320,
      height: 120,
    });
    return { asap, c1, c2, c3, c1Ok, c2Ok, c3Ok, gapSlot, lateAsk, changeReq };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(textures).forEach((tex) => tex?.dispose());
    };
  }, [textures]);

  return textures;
}

/** Smooth hover lift (y += 0.12) */
function useStationLift(
  groupRef: React.RefObject<THREE.Group | null>,
  baseY: number,
  isHovered: boolean
) {
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const rate = 1 - Math.exp(-dt * 9);
    const targetY = baseY + (isHovered ? 0.12 : 0);
    if (groupRef.current) {
      groupRef.current.position.y = THREE.MathUtils.lerp(
        groupRef.current.position.y,
        targetY,
        rate
      );
    }
  });
}

/** Module 01 — SCAN: Looping drop → cyan beam sweep → C1/C2/C3 split */
function ScanStation({
  position,
  isFocused,
  isHovered,
  isDimmed,
  idleClock,
  textures,
  dark,
  onClick,
  onPointerOver,
  onPointerOut,
}: {
  position: [number, number, number];
  isFocused: boolean;
  isHovered: boolean;
  isDimmed: boolean;
  idleClock: React.MutableRefObject<number>;
  textures: ReturnType<typeof useStoryTextures>;
  dark: boolean;
  onClick: () => void;
  onPointerOver: () => void;
  onPointerOut: () => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const laserRef = useRef<THREE.Mesh>(null);
  const bubbleRef = useRef<THREE.Group>(null);
  const c1Ref = useRef<THREE.Group>(null);
  const c2Ref = useRef<THREE.Group>(null);
  const c3Ref = useRef<THREE.Group>(null);
  useStationLift(groupRef, position[1], isHovered);

  useFrame(() => {
    const t = idleClock.current * (isHovered ? 1.8 : 1);
    const cycle = (t * 0.24) % 1;
    const dropK = clamp01(cycle / 0.32);
    const sweepK = clamp01((cycle - 0.28) / 0.34);
    const splitK = clamp01((cycle - 0.56) / 0.34);

    if (bubbleRef.current) {
      bubbleRef.current.position.y = 1.38 - bounceOut(dropK) * 0.82;
      bubbleRef.current.scale.setScalar(1 - splitK * 0.96);
      bubbleRef.current.visible = splitK < 0.92;
    }

    if (laserRef.current) {
      laserRef.current.position.x = -0.3 + sweepK * 0.6;
      const mat = laserRef.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity =
        (isHovered || isFocused ? 2.6 : 1.65) * (sweepK > 0 && sweepK < 1 ? 1.3 : 0.85);
    }

    const fanEase = 1 - Math.pow(1 - splitK, 3);
    const showPlates = splitK > 0.04;
    if (c1Ref.current) {
      c1Ref.current.visible = showPlates;
      c1Ref.current.position.set(0.32 + fanEase * 0.26, 0.28 + fanEase * 0.02, -fanEase * 0.22);
      c1Ref.current.scale.setScalar(0.35 + fanEase * 0.65);
    }
    if (c2Ref.current) {
      c2Ref.current.visible = showPlates;
      c2Ref.current.position.set(0.34 + fanEase * 0.32, 0.45 + fanEase * 0.05, 0);
      c2Ref.current.scale.setScalar(0.35 + fanEase * 0.65);
    }
    if (c3Ref.current) {
      c3Ref.current.visible = showPlates;
      c3Ref.current.position.set(0.32 + fanEase * 0.26, 0.62 + fanEase * 0.09, fanEase * 0.22);
      c3Ref.current.scale.setScalar(0.35 + fanEase * 0.65);
    }
  });

  const opacity = isDimmed ? 0.42 : 1;

  return (
    <group
      ref={groupRef}
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        onPointerOver();
      }}
      onPointerOut={onPointerOut}
    >
      <RoundedBox args={[1.55, 0.12, 1.04]} radius={0.045} position={[0, 0.06, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={dark ? "#16274D" : "#FFFFFF"} roughness={0.22} metalness={0.08} transparent opacity={opacity} />
      </RoundedBox>
      <mesh position={[0, 0.126, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.45, 0.49, 48]} />
        <meshBasicMaterial color={isFocused || isHovered ? "#06B6D4" : "#2563EB"} transparent opacity={isFocused || isHovered ? 0.85 : 0.3} />
      </mesh>
      <RoundedBox args={[0.14, 0.96, 0.7]} radius={0.035} position={[-0.24, 0.58, 0]} castShadow>
        <meshStandardMaterial color={dark ? "#25458F" : "#E8F0FA"} roughness={0.22} metalness={0.25} transparent opacity={opacity} />
      </RoundedBox>
      <RoundedBox args={[0.14, 0.96, 0.7]} radius={0.035} position={[0.24, 0.58, 0]} castShadow>
        <meshStandardMaterial color={dark ? "#25458F" : "#E8F0FA"} roughness={0.22} metalness={0.25} transparent opacity={opacity} />
      </RoundedBox>
      <RoundedBox args={[0.68, 0.11, 0.74]} radius={0.035} position={[0, 1.08, 0]} castShadow>
        <meshStandardMaterial color={isFocused || isHovered ? "#2563EB" : "#1E3A8A"} roughness={0.22} metalness={0.35} transparent opacity={opacity} />
      </RoundedBox>
      <mesh ref={laserRef} position={[0, 0.58, 0]}>
        <boxGeometry args={[0.04, 0.8, 0.66]} />
        <meshStandardMaterial color="#22D3EE" emissive="#06B6D4" emissiveIntensity={1.9} roughness={0.1} transparent opacity={opacity * 0.9} />
      </mesh>
      <group ref={bubbleRef} position={[-0.22, 0.9, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.72, 0.31, 0.06]} />
          <meshStandardMaterial map={textures.asap ?? undefined} color="#FFFFFF" roughness={0.22} transparent opacity={0.96 * opacity} />
        </mesh>
      </group>
      <group ref={c1Ref} position={[0.52, 0.3, -0.2]}>
        <mesh castShadow>
          <boxGeometry args={[0.42, 0.22, 0.06]} />
          <meshStandardMaterial map={textures.c1 ?? undefined} roughness={0.24} transparent opacity={opacity} />
        </mesh>
      </group>
      <group ref={c2Ref} position={[0.58, 0.48, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.42, 0.22, 0.06]} />
          <meshStandardMaterial map={textures.c2 ?? undefined} roughness={0.24} transparent opacity={opacity} />
        </mesh>
      </group>
      <group ref={c3Ref} position={[0.52, 0.66, 0.2]}>
        <mesh castShadow>
          <boxGeometry args={[0.42, 0.22, 0.06]} />
          <meshStandardMaterial map={textures.c3 ?? undefined} roughness={0.24} transparent opacity={opacity} />
        </mesh>
      </group>
    </group>
  );
}

/** Module 02 — VERIFY: Blocks glide straight through frosted ring & turn emerald with white checkmark */
function VerifyStation({
  position,
  isFocused,
  isHovered,
  isDimmed,
  idleClock,
  textures,
  dark,
  onClick,
  onPointerOver,
  onPointerOut,
}: {
  position: [number, number, number];
  isFocused: boolean;
  isHovered: boolean;
  isDimmed: boolean;
  idleClock: React.MutableRefObject<number>;
  textures: ReturnType<typeof useStoryTextures>;
  dark: boolean;
  onClick: () => void;
  onPointerOver: () => void;
  onPointerOut: () => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const ringARef = useRef<THREE.Mesh>(null);
  const ringBRef = useRef<THREE.Mesh>(null);
  const rider1Ref = useRef<THREE.Mesh>(null);
  const rider2Ref = useRef<THREE.Mesh>(null);
  const rider3Ref = useRef<THREE.Mesh>(null);
  useStationLift(groupRef, position[1], isHovered);

  useFrame(() => {
    const t = idleClock.current * (isHovered ? 1.8 : 1);
    if (ringARef.current) ringARef.current.rotation.z = t * 0.65;
    if (ringBRef.current) ringBRef.current.rotation.z = -t * 0.45;

    const riders = [
      { ref: rider1Ref, pre: textures.c1, post: textures.c1Ok },
      { ref: rider2Ref, pre: textures.c2, post: textures.c2Ok },
      { ref: rider3Ref, pre: textures.c3, post: textures.c3Ok },
    ];

    riders.forEach((rider, i) => {
      const m = rider.ref.current;
      if (!m) return;
      const travel = (t * 0.22 + i * 0.33) % 1;
      const x = -0.84 + travel * 1.68;
      m.position.set(x, 0.42, 0.08);
      const passed = x >= 0.02;
      const mat = m.material as THREE.MeshStandardMaterial;
      const targetMap = passed ? rider.post : rider.pre;
      if (mat.map !== targetMap && targetMap) {
        mat.map = targetMap;
        mat.needsUpdate = true;
      }
      mat.emissive.set(passed ? "#059669" : "#000000");
      mat.emissiveIntensity = passed ? 0.25 : 0;
    });
  });

  const opacity = isDimmed ? 0.42 : 1;

  return (
    <group
      ref={groupRef}
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        onPointerOver();
      }}
      onPointerOut={onPointerOut}
    >
      <RoundedBox args={[1.48, 0.14, 0.96]} radius={0.045} position={[0, 0.07, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={dark ? "#16274D" : "#FFFFFF"} roughness={0.22} metalness={0.08} transparent opacity={opacity} />
      </RoundedBox>
      <RoundedBox args={[1.76, 0.06, 0.34]} radius={0.02} position={[0, 0.2, 0.08]} receiveShadow>
        <meshStandardMaterial color={dark ? "#1E3A8A" : "#E8F0FA"} roughness={0.24} transparent opacity={opacity} />
      </RoundedBox>
      <mesh position={[0, 0.72, 0]} rotation={[0, Math.PI / 2, 0]} castShadow>
        <torusGeometry args={[0.48, 0.065, 24, 64]} />
        <meshPhysicalMaterial color={dark ? "#223A70" : "#EDF4FC"} roughness={0.14} metalness={0.18} clearcoat={0.9} transparent opacity={opacity} />
      </mesh>
      <mesh ref={ringARef} position={[0, 0.72, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.35, 0.024, 16, 48]} />
        <meshStandardMaterial color="#10B981" emissive="#059669" emissiveIntensity={isFocused || isHovered ? 2.1 : 1.0} roughness={0.2} transparent opacity={opacity} />
      </mesh>
      <mesh ref={ringBRef} position={[0, 0.72, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.24, 0.016, 12, 40]} />
        <meshStandardMaterial color="#34D399" emissive="#10B981" emissiveIntensity={isFocused || isHovered ? 1.6 : 0.65} roughness={0.2} transparent opacity={opacity} />
      </mesh>
      <mesh ref={rider1Ref} position={[-0.5, 0.42, 0.08]} castShadow>
        <boxGeometry args={[0.44, 0.22, 0.06]} />
        <meshStandardMaterial map={textures.c1 ?? undefined} roughness={0.22} transparent opacity={opacity} />
      </mesh>
      <mesh ref={rider2Ref} position={[0, 0.42, 0.08]} castShadow>
        <boxGeometry args={[0.44, 0.22, 0.06]} />
        <meshStandardMaterial map={textures.c2 ?? undefined} roughness={0.22} transparent opacity={opacity} />
      </mesh>
      <mesh ref={rider3Ref} position={[0.5, 0.42, 0.08]} castShadow>
        <boxGeometry args={[0.44, 0.22, 0.06]} />
        <meshStandardMaterial map={textures.c3 ?? undefined} roughness={0.22} transparent opacity={opacity} />
      </mesh>
    </group>
  );
}

/** Module 03 — FIND GAPS: Rotating concentric cyan radar rings + empty rose dashed slot */
function FindGapsStation({
  position,
  isFocused,
  isHovered,
  isDimmed,
  idleClock,
  textures,
  dark,
  onClick,
  onPointerOver,
  onPointerOut,
}: {
  position: [number, number, number];
  isFocused: boolean;
  isHovered: boolean;
  isDimmed: boolean;
  idleClock: React.MutableRefObject<number>;
  textures: ReturnType<typeof useStoryTextures>;
  dark: boolean;
  onClick: () => void;
  onPointerOver: () => void;
  onPointerOut: () => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const outerRef = useRef<THREE.Mesh>(null);
  const midRef = useRef<THREE.Mesh>(null);
  const pulseRef = useRef<THREE.Mesh>(null);
  const slotRef = useRef<THREE.Group>(null);
  const beaconRef = useRef<THREE.Mesh>(null);
  useStationLift(groupRef, position[1], isHovered);

  useFrame(() => {
    const t = idleClock.current * (isHovered ? 1.85 : 1);
    if (outerRef.current) {
      outerRef.current.rotation.z = t * 0.72;
      outerRef.current.rotation.x = Math.PI / 2 + Math.sin(t * 0.7) * 0.16;
    }
    if (midRef.current) {
      midRef.current.rotation.z = -t * 1.05;
      midRef.current.rotation.x = Math.PI / 2 - Math.cos(t * 0.8) * 0.2;
    }
    if (pulseRef.current) {
      const cycle = (t * 0.42) % 1;
      const sc = 0.35 + cycle * 1.75;
      pulseRef.current.scale.set(sc, sc, 1);
      (pulseRef.current.material as THREE.MeshBasicMaterial).opacity =
        (1 - cycle) * (isFocused || isHovered ? 0.75 : 0.38);
    }
    if (slotRef.current) {
      slotRef.current.position.y = 0.36 + Math.sin(t * 2.1) * 0.03;
    }
    if (beaconRef.current) {
      const blink = 0.45 + 0.55 * Math.abs(Math.sin(t * 3.6));
      (beaconRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity =
        blink * (isFocused || isHovered ? 2.6 : 1.7);
    }
  });

  const opacity = isDimmed ? 0.42 : 1;

  return (
    <group
      ref={groupRef}
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        onPointerOver();
      }}
      onPointerOut={onPointerOut}
    >
      <mesh position={[0, 0.08, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.64, 0.72, 0.16, 48]} />
        <meshStandardMaterial color={dark ? "#16274D" : "#FFFFFF"} roughness={0.22} metalness={0.12} transparent opacity={opacity} />
      </mesh>
      <mesh position={[0, 0.175, 0]}>
        <cylinderGeometry args={[0.38, 0.44, 0.055, 40]} />
        <meshStandardMaterial color="#2563EB" roughness={0.22} metalness={0.32} transparent opacity={opacity} />
      </mesh>
      <mesh ref={pulseRef} position={[0, 0.21, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.48, 0.54, 64]} />
        <meshBasicMaterial color="#06B6D4" transparent opacity={0.4} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={outerRef} position={[0, 0.76, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.6, 0.018, 16, 64]} />
        <meshStandardMaterial color="#06B6D4" emissive="#06B6D4" emissiveIntensity={isFocused || isHovered ? 2.2 : 1.0} roughness={0.16} transparent opacity={opacity} />
      </mesh>
      <mesh ref={midRef} position={[0, 0.76, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.4, 0.015, 16, 48]} />
        <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={isFocused || isHovered ? 1.9 : 0.85} roughness={0.14} transparent opacity={opacity} />
      </mesh>
      <group ref={slotRef} position={[0, 0.36, 0.38]}>
        <mesh>
          <boxGeometry args={[0.62, 0.3, 0.04]} />
          <meshStandardMaterial map={textures.gapSlot ?? undefined} roughness={0.24} transparent opacity={0.96 * opacity} />
        </mesh>
        <mesh ref={beaconRef} position={[0.28, 0.14, 0.04]}>
          <sphereGeometry args={[0.042, 16, 16]} />
          <meshStandardMaterial color="#FB7185" emissive="#E11D48" emissiveIntensity={1.8} />
        </mesh>
      </group>
    </group>
  );
}

/** Module 04 — LOCK: Looping stamp press + lock shackle + gentle Scope-Change Bounce */
function LockStation({
  position,
  isFocused,
  isHovered,
  isDimmed,
  idleClock,
  textures,
  dark,
  onClick,
  onPointerOver,
  onPointerOut,
}: {
  position: [number, number, number];
  isFocused: boolean;
  isHovered: boolean;
  isDimmed: boolean;
  idleClock: React.MutableRefObject<number>;
  textures: ReturnType<typeof useStoryTextures>;
  dark: boolean;
  onClick: () => void;
  onPointerOver: () => void;
  onPointerOut: () => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const pressRef = useRef<THREE.Group>(null);
  const pulseRef = useRef<THREE.Mesh>(null);
  const shackleRef = useRef<THREE.Mesh>(null);
  const shieldRef = useRef<THREE.Mesh>(null);
  const rippleRef = useRef<THREE.Mesh>(null);
  const lateCardRef = useRef<THREE.Mesh>(null);
  useStationLift(groupRef, position[1], isHovered);

  useFrame(() => {
    const t = idleClock.current * (isHovered ? 1.5 : 1);
    const cycle = (t * 0.28) % 1;

    let pressY = 0.86;
    let pulseScale = 0.3;
    let pulseOpacity = 0;
    let lockedAmount = 1;

    if (cycle < 0.16) {
      const k = cycle / 0.16;
      pressY = 0.86 - k * k * 0.36;
      lockedAmount = 0.2 + k * 0.8;
    } else if (cycle < 0.34) {
      const k = (cycle - 0.16) / 0.18;
      pressY = 0.5 + k * 0.36;
      pulseScale = 0.5 + k * 1.3;
      pulseOpacity = (1 - k) * 0.8;
      lockedAmount = 1;
    }

    if (pressRef.current) pressRef.current.position.y = pressY;
    if (pulseRef.current) {
      pulseRef.current.scale.set(pulseScale, pulseScale, 1);
      (pulseRef.current.material as THREE.MeshBasicMaterial).opacity = pulseOpacity;
    }
    if (shackleRef.current) {
      shackleRef.current.position.y = 0.21 - lockedAmount * 0.085;
    }
    if (shieldRef.current) {
      (shieldRef.current.material as THREE.MeshBasicMaterial).opacity =
        isFocused || isHovered ? 0.22 : 0.11;
    }

    // Subtle looping Change Request bounce during second half of cycle
    if (lateCardRef.current) {
      const showBounce = cycle > 0.4 && cycle < 0.96;
      lateCardRef.current.visible = showBounce;
      if (showBounce) {
        const bk = (cycle - 0.4) / 0.56;
        const mat = lateCardRef.current.material as THREE.MeshStandardMaterial;
        if (bk < 0.38) {
          const u = bk / 0.38;
          lateCardRef.current.position.set(1.4 - u * 0.82, 0.7 - u * 0.12, 0.72 - u * 0.52);
          lateCardRef.current.rotation.set(0, -0.22, u * 0.12);
          if (mat.map !== textures.lateAsk && textures.lateAsk) {
            mat.map = textures.lateAsk;
            mat.needsUpdate = true;
          }
          mat.emissive.set("#000000");
          mat.emissiveIntensity = 0;
          if (rippleRef.current) (rippleRef.current.material as THREE.MeshBasicMaterial).opacity = 0;
        } else {
          const u = clamp01((bk - 0.38) / 0.62);
          const arcY = Math.sin(u * Math.PI) * 0.28;
          lateCardRef.current.position.set(0.58 + u * 0.46, 0.58 + arcY - u * 0.2, 0.2 + u * 0.3);
          lateCardRef.current.rotation.set(0, -0.15 + u * 0.2, 0.12 - u * 0.12);
          if (u > 0.22 && mat.map !== textures.changeReq && textures.changeReq) {
            mat.map = textures.changeReq;
            mat.needsUpdate = true;
          }
          mat.emissive.set(u > 0.22 ? "#D97706" : "#000000");
          mat.emissiveIntensity = u > 0.22 ? 0.14 : 0;
          if (rippleRef.current) {
            const rip = clamp01(u / 0.45);
            rippleRef.current.scale.setScalar(0.4 + rip * 1.35);
            (rippleRef.current.material as THREE.MeshBasicMaterial).opacity = (1 - rip) * 0.75;
          }
        }
      } else if (rippleRef.current) {
        (rippleRef.current.material as THREE.MeshBasicMaterial).opacity = 0;
      }
    }
  });

  const opacity = isDimmed ? 0.42 : 1;

  return (
    <group
      ref={groupRef}
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        onPointerOver();
      }}
      onPointerOut={onPointerOut}
    >
      <RoundedBox args={[1.28, 0.14, 1.04]} radius={0.045} position={[0, 0.07, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={dark ? "#16274D" : "#FFFFFF"} roughness={0.22} metalness={0.08} transparent opacity={opacity} />
      </RoundedBox>
      <RoundedBox args={[0.76, 0.04, 0.24]} radius={0.015} position={[0.92, 0.16, 0.48]} receiveShadow>
        <meshStandardMaterial color={dark ? "#3B2810" : "#FEF3C7"} roughness={0.26} transparent opacity={opacity} />
      </RoundedBox>
      <RoundedBox args={[0.76, 0.06, 0.58]} radius={0.015} position={[0, 0.19, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#10B981" roughness={0.24} transparent opacity={opacity} />
      </RoundedBox>
      <RoundedBox args={[0.72, 0.06, 0.54]} radius={0.015} position={[0, 0.26, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#FFFFFF" roughness={0.22} transparent opacity={opacity} />
      </RoundedBox>
      <RoundedBox args={[0.68, 0.06, 0.5]} radius={0.015} position={[0, 0.33, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#EFF6FF" roughness={0.2} transparent opacity={opacity} />
      </RoundedBox>
      <mesh ref={shieldRef} position={[0, 0.44, 0]}>
        <sphereGeometry args={[0.56, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshBasicMaterial color="#06B6D4" transparent opacity={0.11} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={rippleRef} position={[0.5, 0.52, 0.18]} rotation={[0, Math.PI / 2, 0]}>
        <ringGeometry args={[0.2, 0.25, 32]} />
        <meshBasicMaterial color="#22D3EE" transparent opacity={0} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[-0.45, 0.68, 0]} castShadow>
        <cylinderGeometry args={[0.025, 0.025, 1.14, 20]} />
        <meshStandardMaterial color="#CBD5E1" metalness={0.85} roughness={0.18} transparent opacity={opacity} />
      </mesh>
      <mesh position={[0.45, 0.68, 0]} castShadow>
        <cylinderGeometry args={[0.025, 0.025, 1.14, 20]} />
        <meshStandardMaterial color="#CBD5E1" metalness={0.85} roughness={0.18} transparent opacity={opacity} />
      </mesh>
      <RoundedBox args={[1.12, 0.11, 0.3]} radius={0.04} position={[0, 1.24, 0]} castShadow>
        <meshStandardMaterial color={dark ? "#25458F" : "#E8F0FA"} roughness={0.2} metalness={0.28} transparent opacity={opacity} />
      </RoundedBox>
      <group ref={pressRef} position={[0, 0.86, 0]}>
        <mesh position={[0, 0.2, 0]} castShadow>
          <cylinderGeometry args={[0.14, 0.14, 0.34, 32]} />
          <meshStandardMaterial color="#94A3B8" roughness={0.2} metalness={0.72} transparent opacity={opacity} />
        </mesh>
        <mesh position={[0, 0.04, 0]} castShadow>
          <cylinderGeometry args={[0.29, 0.31, 0.12, 40]} />
          <meshStandardMaterial color="#2563EB" roughness={0.18} metalness={0.32} transparent opacity={opacity} />
        </mesh>
        <mesh position={[0, -0.03, 0]}>
          <cylinderGeometry args={[0.24, 0.24, 0.035, 36]} />
          <meshStandardMaterial color="#22D3EE" emissive="#06B6D4" emissiveIntensity={isFocused || isHovered ? 2.2 : 1.2} roughness={0.1} transparent opacity={opacity} />
        </mesh>
      </group>
      <group position={[0, 1.38, 0]}>
        <RoundedBox args={[0.22, 0.18, 0.09]} radius={0.028} position={[0, 0.04, 0]} castShadow>
          <meshStandardMaterial color="#1E3A8A" roughness={0.2} metalness={0.45} transparent opacity={opacity} />
        </RoundedBox>
        <mesh ref={shackleRef} position={[0, 0.16, 0]}>
          <torusGeometry args={[0.068, 0.02, 12, 24, Math.PI]} />
          <meshStandardMaterial color="#22D3EE" emissive="#06B6D4" emissiveIntensity={1.1} roughness={0.15} metalness={0.5} transparent opacity={opacity} />
        </mesh>
      </group>
      <mesh ref={pulseRef} position={[0, 0.37, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.4, 0.46, 48]} />
        <meshBasicMaterial color="#22D3EE" transparent opacity={0} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={lateCardRef} visible={false} position={[1.1, 0.65, 0.55]} castShadow>
        <boxGeometry args={[0.66, 0.25, 0.055]} />
        <meshStandardMaterial map={textures.lateAsk ?? undefined} roughness={0.22} transparent opacity={0.96} />
      </mesh>
    </group>
  );
}

function ConveyorBeads({ idleClock }: { idleClock: React.MutableRefObject<number> }) {
  const beadsRef = useRef<THREE.Group>(null);
  const count = 6;
  useFrame(() => {
    const grp = beadsRef.current;
    if (!grp) return;
    const s = idleClock.current;
    grp.children.forEach((child, i) => {
      const angle = s * 0.42 + (i / count) * Math.PI * 2;
      child.position.set(Math.cos(angle) * 2.0, 0.185, Math.sin(angle) * 1.82);
    });
  });
  return (
    <group ref={beadsRef}>
      {Array.from({ length: count }).map((_, i) => (
        <mesh key={i}>
          <sphereGeometry args={[0.04, 12, 12]} />
          <meshStandardMaterial
            color={i % 2 === 0 ? "#22D3EE" : "#2563EB"}
            emissive={i % 2 === 0 ? "#06B6D4" : "#2563EB"}
            emissiveIntensity={1.5}
          />
        </mesh>
      ))}
    </group>
  );
}

function ClarityScene({
  selectedId,
  hoveredId,
  onSelect,
  onHoverChange,
  anchorsRef,
  dark,
  paused,
}: ClarityPedestal3DProps) {
  const { camera, size, pointer } = useThree();
  const textures = useStoryTextures();
  const idleClock = useRef(0);

  const pedestalRef = useRef<THREE.Group>(null);
  const orbitARef = useRef<THREE.Mesh>(null);
  const orbitBRef = useRef<THREE.Mesh>(null);
  const hubRingRef = useRef<THREE.Mesh>(null);

  const desiredCamPos = useMemo(() => new THREE.Vector3(), []);
  const desiredTarget = useMemo(() => new THREE.Vector3(), []);
  const currentTarget = useMemo(
    () => new THREE.Vector3(...OVERVIEW_CAMERA_TARGET),
    []
  );
  const tempVec = useMemo(() => new THREE.Vector3(), []);

  // Sync global CustomCursor hover state cleanly
  useEffect(() => {
    document.body.dataset.cursorStation = hoveredId ? "true" : "false";
    return () => {
      document.body.dataset.cursorStation = "false";
    };
  }, [hoveredId]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (!paused) idleClock.current += dt;
    const s = idleClock.current;

    if (orbitARef.current) orbitARef.current.rotation.z = s * 0.14;
    if (orbitBRef.current) orbitBRef.current.rotation.z = -s * 0.1;
    if (hubRingRef.current) hubRingRef.current.rotation.z = s * 0.35;
    if (pedestalRef.current) {
      pedestalRef.current.position.y = Math.sin(s * 0.85) * 0.04;
    }

    const activeMod = getModuleById(selectedId);
    if (activeMod) {
      desiredCamPos.set(...activeMod.cameraPos);
      desiredTarget.set(...activeMod.cameraTarget);
    } else {
      desiredCamPos.set(
        OVERVIEW_CAMERA_POS[0] + pointer.x * 0.38,
        OVERVIEW_CAMERA_POS[1] + pointer.y * 0.18,
        OVERVIEW_CAMERA_POS[2]
      );
      desiredTarget.set(...OVERVIEW_CAMERA_TARGET);
    }

    const lerpRate = 1 - Math.exp(-dt * 4.5);
    camera.position.lerp(desiredCamPos, lerpRate);
    currentTarget.lerp(desiredTarget, lerpRate);
    camera.lookAt(currentTarget);

    const pedY = pedestalRef.current?.position.y ?? 0;
    const projectMod = (id: PedestalModuleId): ScreenAnchor => {
      const m = getModuleById(id)!;
      tempVec.set(
        m.position[0] + m.anchorOffset[0],
        m.position[1] + m.anchorOffset[1] + pedY,
        m.position[2] + m.anchorOffset[2]
      );
      tempVec.project(camera);
      return {
        x: (tempVec.x * 0.5 + 0.5) * size.width,
        y: (-tempVec.y * 0.5 + 0.5) * size.height,
        visible: tempVec.z < 1,
      };
    };

    anchorsRef.current.check = projectMod("check");
    anchorsRef.current.probe = projectMod("probe");
    anchorsRef.current.lock = projectMod("lock");
    anchorsRef.current.focused = activeMod
      ? projectMod(activeMod.id)
      : { x: 0, y: 0, visible: false };
  });

  const spotlight = hoveredId ?? selectedId;
  const isFocused = (id: PedestalModuleId) => selectedId === id;
  const isHovered = (id: PedestalModuleId) => hoveredId === id;
  const isDimmed = (id: PedestalModuleId) => spotlight !== null && spotlight !== id;

  return (
    <>
      <hemisphereLight args={["#FFFFFF", dark ? "#0F1D3D" : "#DBEAFE", dark ? 0.8 : 1.15]} />
      <directionalLight
        position={[5.5, 9.5, 7]}
        intensity={dark ? 1.3 : 1.18}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-radius={4}
        shadow-camera-left={-5.2}
        shadow-camera-right={5.2}
        shadow-camera-top={5.2}
        shadow-camera-bottom={-5.2}
        color="#FFFFFF"
      />
      <directionalLight position={[-6, 4.5, -5]} intensity={0.85} color="#67E8F9" />
      <pointLight position={[0, 3.6, 2.8]} intensity={0.55} color="#93C5FD" distance={10} />

      <Environment resolution={256} frames={1}>
        <Lightformer form="ring" intensity={2.4} position={[0, 8, 2]} rotation={[Math.PI / 2, 0, 0]} scale={10} color="#FFFFFF" />
        <Lightformer form="rect" intensity={1.9} position={[-6, 3, 4]} rotation={[0, Math.PI / 3, 0]} scale={[6, 4, 1]} color="#EFF6FF" />
        <Lightformer form="rect" intensity={1.6} position={[6, 2, -2]} rotation={[0, -Math.PI / 2, 0]} scale={[5, 3, 1]} color="#A5F3FC" />
      </Environment>

      <mesh position={[0, -0.5, 0]} rotation={[-Math.PI / 2, 0, 0]} onClick={() => onSelect(null)} visible={false}>
        <planeGeometry args={[40, 40]} />
        <meshBasicMaterial />
      </mesh>

      <group ref={pedestalRef}>
        {/* Tier 1: Outer anodized silver bevel collar */}
        <mesh position={[0, -0.02, 0]} receiveShadow>
          <cylinderGeometry args={[3.58, 3.7, 0.18, 80]} />
          <meshStandardMaterial color={dark ? "#16264A" : "#DCE8FA"} roughness={0.22} metalness={0.34} />
        </mesh>

        {/* Tier 2: Sleek tapered funnel underside */}
        <mesh position={[0, -0.24, 0]}>
          <cylinderGeometry args={[3.06, 1.98, 0.28, 72]} />
          <meshStandardMaterial color={dark ? "#122143" : "#E6EFFA"} roughness={0.24} metalness={0.26} />
        </mesh>

        {/* Tier 3: Deep sapphire precision collar ring */}
        <mesh position={[0, -0.45, 0]}>
          <cylinderGeometry args={[1.82, 1.24, 0.16, 64]} />
          <meshStandardMaterial color={dark ? "#1E3A8A" : "#C9DCF7"} roughness={0.22} metalness={0.38} />
        </mesh>

        {/* Tier 4: Glowing electric cyan levitation diffuser core */}
        <mesh position={[0, -0.58, 0]}>
          <cylinderGeometry args={[0.96, 0.56, 0.1, 48]} />
          <meshStandardMaterial
            color="#22D3EE"
            emissive="#06B6D4"
            emissiveIntensity={dark ? 1.45 : 0.9}
            roughness={0.14}
            transparent
            opacity={0.82}
          />
        </mesh>

        {/* Soft glowing levitation ring beneath pedestal */}
        <mesh position={[0, -0.66, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.68, 1.12, 64]} />
          <meshBasicMaterial color="#06B6D4" transparent opacity={dark ? 0.34 : 0.22} side={THREE.DoubleSide} />
        </mesh>

        {/* Main porcelain top drafting disc */}
        <mesh position={[0, 0.04, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[3.35, 3.42, 0.22, 80]} />
          <meshPhysicalMaterial color={dark ? "#0F1D3D" : "#FAFCFF"} roughness={0.16} metalness={0.04} clearcoat={0.78} clearcoatRoughness={0.14} />
        </mesh>
        <mesh position={[0, 0.156, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.88, 2.08, 96]} />
          <meshStandardMaterial color={dark ? "#1E3A8A" : "#EFF6FF"} emissive="#2563EB" emissiveIntensity={0.16} roughness={0.28} />
        </mesh>
        <mesh position={[0, 0.16, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.96, 1.995, 96]} />
          <meshBasicMaterial color="#06B6D4" transparent opacity={0.58} />
        </mesh>
        <mesh ref={orbitARef} position={[0, 0.02, 0]} rotation={[Math.PI / 2 + 0.06, 0.03, 0]}>
          <torusGeometry args={[3.9, 0.01, 12, 120]} />
          <meshBasicMaterial color="#2563EB" transparent opacity={dark ? 0.38 : 0.22} />
        </mesh>
        <mesh ref={orbitBRef} position={[0, 0.06, 0]} rotation={[Math.PI / 2 - 0.05, -0.03, 0]}>
          <torusGeometry args={[4.15, 0.008, 12, 120]} />
          <meshBasicMaterial color="#06B6D4" transparent opacity={dark ? 0.32 : 0.18} />
        </mesh>
        <group position={[0, 0.156, 0]}>
          <mesh position={[0, 0.04, 0]} receiveShadow>
            <cylinderGeometry args={[0.68, 0.76, 0.08, 48]} />
            <meshStandardMaterial color={dark ? "#1A2E5C" : "#E8F0FA"} roughness={0.2} metalness={0.28} />
          </mesh>
          <mesh ref={hubRingRef} position={[0, 0.09, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.46, 0.52, 48]} />
            <meshBasicMaterial color="#06B6D4" transparent opacity={0.78} />
          </mesh>
          <mesh position={[0, 0.1, 0]}>
            <cylinderGeometry args={[0.38, 0.42, 0.06, 40]} />
            <meshPhysicalMaterial color="#67E8F9" emissive="#06B6D4" emissiveIntensity={0.45} roughness={0.1} clearcoat={0.95} transparent opacity={0.86} />
          </mesh>
        </group>

        <ConveyorBeads idleClock={idleClock} />

        <ScanStation
          position={PEDESTAL_MODULES[0].position}
          isFocused={isFocused("parse")}
          isHovered={isHovered("parse")}
          isDimmed={isDimmed("parse")}
          idleClock={idleClock}
          textures={textures}
          dark={dark}
          onClick={() => onSelect(selectedId === "parse" ? null : "parse")}
          onPointerOver={() => onHoverChange?.("parse")}
          onPointerOut={() => onHoverChange?.(null)}
        />
        <VerifyStation
          position={PEDESTAL_MODULES[1].position}
          isFocused={isFocused("check")}
          isHovered={isHovered("check")}
          isDimmed={isDimmed("check")}
          idleClock={idleClock}
          textures={textures}
          dark={dark}
          onClick={() => onSelect(selectedId === "check" ? null : "check")}
          onPointerOver={() => onHoverChange?.("check")}
          onPointerOut={() => onHoverChange?.(null)}
        />
        <FindGapsStation
          position={PEDESTAL_MODULES[2].position}
          isFocused={isFocused("probe")}
          isHovered={isHovered("probe")}
          isDimmed={isDimmed("probe")}
          idleClock={idleClock}
          textures={textures}
          dark={dark}
          onClick={() => onSelect(selectedId === "probe" ? null : "probe")}
          onPointerOver={() => onHoverChange?.("probe")}
          onPointerOut={() => onHoverChange?.(null)}
        />
        <LockStation
          position={PEDESTAL_MODULES[3].position}
          isFocused={isFocused("lock")}
          isHovered={isHovered("lock")}
          isDimmed={isDimmed("lock")}
          idleClock={idleClock}
          textures={textures}
          dark={dark}
          onClick={() => onSelect(selectedId === "lock" ? null : "lock")}
          onPointerOver={() => onHoverChange?.("lock")}
          onPointerOut={() => onHoverChange?.(null)}
        />
      </group>

      <ContactShadows
        frames={1}
        position={[0, -0.92, 0]}
        opacity={dark ? 0.45 : 0.16}
        scale={10.5}
        blur={3.0}
        far={4.2}
        color={dark ? "#020617" : "#1E3A8A"}
      />
    </>
  );
}

export function ClarityPedestal3D(props: ClarityPedestal3DProps) {
  const [canRender3D, setCanRender3D] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setCanRender3D(false);
      return;
    }
    setCanRender3D(supportsWebGL());
  }, []);

  const fallback = (
    <ClarityPedestalFallback
      selectedId={props.selectedId}
      onSelect={props.onSelect}
      paused={props.paused}
    />
  );

  if (!canRender3D) {
    return fallback;
  }

  return (
    <WebGLErrorBoundary fallback={fallback}>
      <div className="h-full w-full">
        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{
            position: OVERVIEW_CAMERA_POS,
            fov: 38,
            near: 0.1,
            far: 60,
          }}
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: "high-performance",
          }}
          onCreated={({ gl }) => {
            gl.toneMapping = THREE.ACESFilmicToneMapping;
            gl.toneMappingExposure = 1.06;
          }}
        >
          <ClarityScene {...props} />
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}
