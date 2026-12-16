'use client';

import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';

export interface TowerBarSpec {
  id: string;
  targetHeight: number;
  color: string;
}

interface ImpactTowersCanvasProps {
  bars: TowerBarSpec[];
  growthProgressRef: React.MutableRefObject<number>;
  activeIndex: number;
  isMobile: boolean;
  prefersReduced: boolean;
}

function GlassTowersScene({
  bars,
  growthProgressRef,
  activeIndex,
  isMobile,
  prefersReduced,
}: ImpactTowersCanvasProps) {
  const groupRef = useRef<THREE.Group>(null);
  const glassRefs = useRef<(THREE.Mesh | null)[]>([]);
  const spineRefs = useRef<(THREE.Mesh | null)[]>([]);
  const capRefs = useRef<(THREE.Mesh | null)[]>([]);
  const currentHeightsRef = useRef<number[]>(bars.map(() => 0.35));

  const xPositions = useMemo(() => {
    const spacing = 1.24;
    const offset = ((bars.length - 1) * spacing) / 2;
    return bars.map((_, i) => i * spacing - offset);
  }, [bars]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();
    const progress = THREE.MathUtils.clamp(growthProgressRef.current, 0.25, 1);

    if (groupRef.current) {
      if (prefersReduced) {
        groupRef.current.rotation.y = -0.16;
      } else {
        groupRef.current.rotation.y = -0.16 + Math.sin(t * 0.32) * 0.065;
      }
    }

    bars.forEach((bar, i) => {
      const target = Math.max(0.35, bar.targetHeight * progress);
      if (prefersReduced) {
        currentHeightsRef.current[i] = bar.targetHeight;
      } else {
        currentHeightsRef.current[i] = THREE.MathUtils.lerp(
          currentHeightsRef.current[i] ?? 0.35,
          target,
          dt * 4.5
        );
      }

      const h = currentHeightsRef.current[i];
      const baseFloorY = -0.92;

      const glassMesh = glassRefs.current[i];
      if (glassMesh) {
        glassMesh.scale.y = h;
        glassMesh.position.y = baseFloorY + h / 2;
      }

      const spineMesh = spineRefs.current[i];
      if (spineMesh) {
        spineMesh.scale.y = h * 0.94;
        spineMesh.position.y = baseFloorY + h / 2;
      }

      const capMesh = capRefs.current[i];
      if (capMesh) {
        capMesh.position.y = baseFloorY + h + 0.03;
      }
    });
  });

  return (
    <>
      <Environment resolution={128}>
        <Lightformer
          form="rect"
          intensity={2.6}
          color="#2AD1CA"
          scale={[6, 2, 1]}
          position={[-4, 3, 2]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={2.4}
          color="#F59E0B"
          scale={[6, 2, 1]}
          position={[4, 2.5, 2]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.7}
          color="#ffffff"
          scale={[8, 2, 1]}
          position={[0, 5, 0]}
          rotation={[Math.PI / 2, 0, 0]}
        />
      </Environment>

      <ambientLight intensity={0.35} color="#cbd5e1" />
      <directionalLight position={[4, 7, 5]} intensity={1.3} color="#fff7ed" />

      <group ref={groupRef} position={[0, -0.05, 0]} scale={isMobile ? 0.85 : 0.96}>
        {/* Obsidian Granite Reflective Architectural Plinth */}
        <mesh position={[0, -1.08, 0]}>
          <boxGeometry args={[5.8, 0.28, 2.45]} />
          <meshPhysicalMaterial
            color="#070B1A"
            metalness={0.85}
            roughness={0.16}
            clearcoat={0.95}
            envMapIntensity={1.6}
          />
        </mesh>
        {/* Brushed Brass Trim Line */}
        <mesh position={[0, -0.935, 0]}>
          <boxGeometry args={[5.82, 0.025, 2.47]} />
          <meshStandardMaterial color="#d97706" metalness={0.88} roughness={0.22} />
        </mesh>

        {/* Architectural Frosted Smoked-Glass Columns with Internal Light Cores */}
        {bars.map((bar, idx) => {
          const isHighlighted = idx === activeIndex;
          const x = xPositions[idx] ?? 0;
          return (
            <group key={bar.id} position={[x, 0, 0]}>
              {/* Internal Illuminated Filament Spine */}
              <mesh
                ref={(el) => {
                  spineRefs.current[idx] = el;
                }}
                position={[0, -0.4, 0]}
              >
                <boxGeometry args={[0.14, 1, 0.14]} />
                <meshStandardMaterial
                  color="#ffffff"
                  emissive={bar.color}
                  emissiveIntensity={isHighlighted ? 2.3 : 1.05}
                  roughness={0.15}
                />
              </mesh>

              {/* Outer Architectural Smoked Glass Shell */}
              <mesh
                ref={(el) => {
                  glassRefs.current[idx] = el;
                }}
                position={[0, -0.4, 0]}
              >
                <boxGeometry args={[0.64, 1, 0.64]} />
                <meshPhysicalMaterial
                  color="#0F1C3A"
                  roughness={0.08}
                  metalness={0.15}
                  transmission={0.78}
                  thickness={0.5}
                  ior={1.52}
                  clearcoat={1}
                  envMapIntensity={1.9}
                />
              </mesh>

              {/* Precision Metallic Architectural Crown Plate */}
              <mesh
                ref={(el) => {
                  capRefs.current[idx] = el;
                }}
                position={[0, 0.5, 0]}
              >
                <boxGeometry args={[0.68, 0.045, 0.68]} />
                <meshStandardMaterial
                  color={isHighlighted ? bar.color : '#64748b'}
                  emissive={isHighlighted ? bar.color : '#000000'}
                  emissiveIntensity={isHighlighted ? 0.9 : 0}
                  metalness={0.88}
                  roughness={0.2}
                />
              </mesh>
            </group>
          );
        })}
      </group>
    </>
  );
}

export default function ImpactTowersCanvas(props: ImpactTowersCanvasProps) {
  return (
    <Canvas
      dpr={props.isMobile ? [1, 1.25] : [1, 1.65]}
      camera={{ position: [0, 1.4, 5.45], fov: 39 }}
      gl={{
        antialias: !props.isMobile,
        alpha: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.1,
      }}
      className="h-full w-full touch-pan-y"
    >
      <GlassTowersScene {...props} />
    </Canvas>
  );
}
