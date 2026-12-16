'use client';

import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface ContactBackdropCanvasProps {
  isMobile: boolean;
  prefersReduced: boolean;
}

function CalmMeshScene({ isMobile, prefersReduced }: ContactBackdropCanvasProps) {
  const ribbonRef = useRef<THREE.Mesh>(null);
  const orbGroupRef = useRef<THREE.Group>(null);

  const ringPoints = useMemo(() => {
    const count = isMobile ? 6 : 12;
    return Array.from({ length: count }, (_, i) => {
      const a = (i / count) * Math.PI * 2;
      return [
        Math.cos(a) * 3.2,
        Math.sin(a * 2) * 0.55,
        Math.sin(a) * 2.1 - 1.5,
        i % 2 === 0 ? '#2AD1CA' : '#F59E0B',
      ] as const;
    });
  }, [isMobile]);

  useFrame(({ clock }, delta) => {
    if (prefersReduced) return;
    const t = clock.getElapsedTime();
    const dt = Math.min(delta, 0.05);

    if (ribbonRef.current) {
      ribbonRef.current.rotation.z = Math.sin(t * 0.16) * 0.08;
      ribbonRef.current.position.y = -0.35 + Math.sin(t * 0.45) * 0.1;
    }

    if (orbGroupRef.current) {
      orbGroupRef.current.rotation.y += dt * 0.08;
    }
  });

  return (
    <>
      <ambientLight intensity={0.45} color="#a5b4fc" />
      <pointLight position={[-3, 2, 2]} intensity={1.3} distance={10} color="#2AD1CA" />
      <pointLight position={[3, -1, 2]} intensity={1.1} distance={10} color="#E47B00" />

      <mesh
        ref={ribbonRef}
        position={[0, -0.35, -1.2]}
        rotation={[-Math.PI / 2.6, 0, 0]}
      >
        <planeGeometry args={[14, 10, isMobile ? 12 : 20, isMobile ? 10 : 16]} />
        <meshStandardMaterial
          color="#138985"
          emissive="#0f2f5c"
          wireframe
          transparent
          opacity={0.28}
        />
      </mesh>

      <group ref={orbGroupRef}>
        {ringPoints.map(([x, y, z, color], i) => (
          <mesh key={i} position={[x, y, z]}>
            <octahedronGeometry args={[0.075, 0]} />
            <meshStandardMaterial
              color={color}
              emissive={color}
              emissiveIntensity={1.25}
              transparent
              opacity={0.75}
            />
          </mesh>
        ))}
      </group>
    </>
  );
}

export default function ContactBackdropCanvas(props: ContactBackdropCanvasProps) {
  return (
    <Canvas
      dpr={props.isMobile ? [1, 1.15] : [1, 1.4]}
      camera={{ position: [0, 0.4, 5.2], fov: 46 }}
      gl={{
        antialias: false,
        alpha: true,
        powerPreference: 'low-power',
      }}
      className="h-full w-full pointer-events-none"
    >
      <CalmMeshScene {...props} />
    </Canvas>
  );
}
