'use client';

import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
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

function TowersScene({
  bars,
  growthProgressRef,
  activeIndex,
  isMobile,
  prefersReduced,
}: ImpactTowersCanvasProps) {
  const groupRef = useRef<THREE.Group>(null);
  const meshRefs = useRef<(THREE.Mesh | null)[]>([]);
  const crownRefs = useRef<(THREE.Mesh | null)[]>([]);
  const currentHeightsRef = useRef<number[]>(bars.map(() => 0.2));

  const xPositions = useMemo(() => {
    const spacing = 1.15;
    const offset = ((bars.length - 1) * spacing) / 2;
    return bars.map((_, i) => i * spacing - offset);
  }, [bars]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();
    const progress = THREE.MathUtils.clamp(growthProgressRef.current, 0.12, 1);

    if (groupRef.current) {
      if (prefersReduced) {
        groupRef.current.rotation.y = -0.22;
      } else {
        groupRef.current.rotation.y = -0.22 + Math.sin(t * 0.4) * 0.08;
      }
    }

    bars.forEach((bar, i) => {
      const target = Math.max(0.22, bar.targetHeight * progress);
      if (prefersReduced) {
        currentHeightsRef.current[i] = bar.targetHeight;
      } else {
        currentHeightsRef.current[i] = THREE.MathUtils.lerp(
          currentHeightsRef.current[i] ?? 0.2,
          target,
          dt * 4.5
        );
      }

      const h = currentHeightsRef.current[i];
      const mesh = meshRefs.current[i];
      if (mesh) {
        mesh.scale.y = h;
        mesh.position.y = h / 2 - 0.85;
      }

      const crown = crownRefs.current[i];
      if (crown) {
        crown.position.y = h - 0.62 + (prefersReduced ? 0 : Math.sin(t * 2 + i) * 0.04);
        if (!prefersReduced) {
          crown.rotation.y += dt * 0.9;
        }
      }
    });
  });

  return (
    <>
      <ambientLight intensity={0.62} color="#c7d2fe" />
      <directionalLight position={[4, 7, 5]} intensity={1.3} color="#fffbeb" />
      <pointLight position={[-3, 3, 2]} intensity={1.5} distance={9} color="#2ad1ca" />
      <pointLight position={[3, 4, 1]} intensity={1.5} distance={9} color="#f59e0b" />

      <group ref={groupRef} position={[0, -0.15, 0]} scale={isMobile ? 0.86 : 0.98}>
        {/* Pedestal Deck */}
        <mesh position={[0, -1.0, 0]}>
          <boxGeometry args={[5.2, 0.28, 2.2]} />
          <meshStandardMaterial color="#14204a" roughness={0.65} metalness={0.2} />
        </mesh>
        <mesh position={[0, -0.84, 0]}>
          <boxGeometry args={[5.25, 0.04, 2.25]} />
          <meshStandardMaterial
            color="#2ad1ca"
            emissive="#138985"
            emissiveIntensity={0.75}
          />
        </mesh>

        {/* Rising 3D Towers */}
        {bars.map((bar, idx) => {
          const isHighlighted = idx === activeIndex;
          const x = xPositions[idx] ?? 0;
          return (
            <group key={bar.id} position={[x, 0, 0]}>
              <mesh
                ref={(el) => {
                  meshRefs.current[idx] = el;
                }}
                position={[0, 0, 0]}
              >
                <boxGeometry args={[0.66, 1, 0.66]} />
                <meshStandardMaterial
                  color={bar.color}
                  emissive={bar.color}
                  emissiveIntensity={isHighlighted ? 0.62 : 0.26}
                  roughness={0.32}
                  metalness={0.35}
                />
              </mesh>
              <mesh
                ref={(el) => {
                  crownRefs.current[idx] = el;
                }}
                position={[0, 1.2, 0]}
              >
                <octahedronGeometry args={[isHighlighted ? 0.18 : 0.14, 0]} />
                <meshStandardMaterial
                  color="#ffffff"
                  emissive={bar.color}
                  emissiveIntensity={isHighlighted ? 1.8 : 0.9}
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
      camera={{ position: [0, 1.55, 5.4], fov: 40 }}
      gl={{
        antialias: !props.isMobile,
        alpha: true,
        powerPreference: 'high-performance',
      }}
      className="h-full w-full touch-pan-y"
    >
      <TowersScene {...props} />
    </Canvas>
  );
}
