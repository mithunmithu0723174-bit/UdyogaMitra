'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer, Sparkles } from '@react-three/drei';
import * as THREE from 'three';

interface HowItWorksPathCanvasProps {
  /** Normalized scroll/step progress 0..1 controlled by GSAP ScrollTrigger or step buttons. */
  progressRef: React.MutableRefObject<number>;
  /** Currently active milestone index 0..3 for architectural light focus. */
  activeStep: number;
  isMobile: boolean;
  prefersReduced: boolean;
}

const STATION_MONUMENTS: {
  pos: [number, number, number];
  accent: string;
  height: number;
}[] = [
  { pos: [-3.4, 0, 1.35], accent: '#2AD1CA', height: 1.65 },
  { pos: [-1.15, 0.1, -1.05], accent: '#F59E0B', height: 1.95 },
  { pos: [1.3, 0.2, 1.1], accent: '#38BDF8', height: 2.25 },
  { pos: [3.6, 0.3, -0.75], accent: '#34D399', height: 2.55 },
];

function ArchitecturalCorridorScene({
  progressRef,
  activeStep,
  isMobile,
  prefersReduced,
}: HowItWorksPathCanvasProps) {
  const smoothedProgress = useRef(0.06);
  const pulseBeaconRef = useRef<THREE.Mesh>(null);
  const lookTargetRef = useRef(new THREE.Vector3(-2.8, 0.6, 1.0));

  const { trackCurve, cameraCurve, guideGeo, railLeftGeo, railRightGeo } = useMemo(() => {
    const tCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-4.4, 0.08, 1.95),
      new THREE.Vector3(-3.4, 0.1, 1.35),
      new THREE.Vector3(-1.15, 0.2, -1.05),
      new THREE.Vector3(1.3, 0.3, 1.1),
      new THREE.Vector3(3.6, 0.4, -0.75),
      new THREE.Vector3(4.6, 0.44, -1.25),
    ]);

    const cCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-4.9, 1.75, 4.3),
      new THREE.Vector3(-2.3, 1.95, 2.3),
      new THREE.Vector3(0.3, 2.15, 3.35),
      new THREE.Vector3(2.9, 2.15, 2.35),
      new THREE.Vector3(5.2, 1.95, 1.75),
    ]);

    const railCurveL = new THREE.CatmullRomCurve3(
      tCurve.getPoints(12).map((p) => new THREE.Vector3(p.x, p.y + 0.02, p.z - 0.24))
    );
    const railCurveR = new THREE.CatmullRomCurve3(
      tCurve.getPoints(12).map((p) => new THREE.Vector3(p.x, p.y + 0.02, p.z + 0.24))
    );

    const segs = isMobile ? 48 : 80;
    return {
      trackCurve: tCurve,
      cameraCurve: cCurve,
      guideGeo: new THREE.TubeGeometry(tCurve, segs, 0.038, 8, false),
      railLeftGeo: new THREE.TubeGeometry(railCurveL, segs, 0.022, 6, false),
      railRightGeo: new THREE.TubeGeometry(railCurveR, segs, 0.022, 6, false),
    };
  }, [isMobile]);

  useEffect(() => {
    return () => {
      guideGeo.dispose();
      railLeftGeo.dispose();
      railRightGeo.dispose();
    };
  }, [guideGeo, railLeftGeo, railRightGeo]);

  useFrame(({ camera, clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const targetProgress = THREE.MathUtils.clamp(progressRef.current, 0, 1);

    if (prefersReduced) {
      smoothedProgress.current = targetProgress;
    } else {
      smoothedProgress.current = THREE.MathUtils.lerp(
        smoothedProgress.current,
        targetProgress,
        dt * 4.8
      );
    }

    const u = smoothedProgress.current;
    const camPos = cameraCurve.getPointAt(u);
    const lookPt = trackCurve.getPointAt(THREE.MathUtils.clamp(u + 0.08, 0, 1));
    const raisedLook = new THREE.Vector3(lookPt.x, lookPt.y + 0.65, lookPt.z);

    if (prefersReduced) {
      camera.position.copy(camPos);
      camera.lookAt(raisedLook);
    } else {
      camera.position.lerp(camPos, dt * 5.2);
      lookTargetRef.current.lerp(raisedLook, dt * 5.2);
      camera.lookAt(lookTargetRef.current);
    }

    if (pulseBeaconRef.current) {
      const markerPt = trackCurve.getPointAt(u);
      pulseBeaconRef.current.position.set(markerPt.x, markerPt.y + 0.14, markerPt.z);
      if (!prefersReduced) {
        pulseBeaconRef.current.scale.setScalar(1 + Math.sin(clock.getElapsedTime() * 3) * 0.12);
      }
    }
  });

  return (
    <>
      <Environment resolution={128}>
        <Lightformer
          form="rect"
          intensity={2.4}
          color="#2AD1CA"
          scale={[8, 1.5, 1]}
          position={[-4, 3.5, 2]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={2.5}
          color="#F59E0B"
          scale={[6, 1.5, 1]}
          position={[4, 3, -1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.6}
          color="#E2E8F0"
          scale={[12, 3, 1]}
          position={[0, 6, 0]}
          rotation={[Math.PI / 2, 0, 0]}
        />
      </Environment>

      <fog attach="fog" args={['#060916', 5.5, 15]} />
      <ambientLight intensity={0.35} color="#cbd5e1" />
      <directionalLight position={[5, 8, 4]} intensity={1.35} color="#fffbeb" />

      {/* Honed Obsidian Plaza Floor with Satin Architectural Specular Reflection */}
      <mesh position={[0, -0.18, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[18, 14]} />
        <meshPhysicalMaterial
          color="#070B1A"
          roughness={0.18}
          metalness={0.82}
          clearcoat={0.9}
          clearcoatRoughness={0.15}
          envMapIntensity={1.4}
        />
      </mesh>

      {/* Recessed Architectural Optical Guideway */}
      <mesh geometry={guideGeo}>
        <meshStandardMaterial
          color="#F59E0B"
          emissive="#E47B00"
          emissiveIntensity={1.35}
          roughness={0.2}
        />
      </mesh>
      <mesh geometry={railLeftGeo}>
        <meshStandardMaterial color="#64748b" metalness={0.88} roughness={0.22} />
      </mesh>
      <mesh geometry={railRightGeo}>
        <meshStandardMaterial color="#64748b" metalness={0.88} roughness={0.22} />
      </mesh>

      {/* 4 Architectural Glass & Brushed-Titanium Milestone Totems */}
      {STATION_MONUMENTS.map((st, idx) => {
        const isCurrent = idx === activeStep;
        return (
          <group key={idx} position={st.pos}>
            {/* Basalt Plinth & Brass Collar */}
            <mesh position={[0, -0.05, 0]}>
              <cylinderGeometry args={[0.72, 0.8, 0.22, 24]} />
              <meshStandardMaterial color="#0F172A" metalness={0.6} roughness={0.35} />
            </mesh>
            <mesh position={[0, 0.08, 0]}>
              <cylinderGeometry args={[0.58, 0.62, 0.04, 24]} />
              <meshStandardMaterial
                color="#d97706"
                metalness={0.85}
                roughness={0.25}
              />
            </mesh>

            {/* Translucent Smoked Architectural Glass Slab */}
            <mesh position={[0, st.height / 2 + 0.1, 0]}>
              <boxGeometry args={[0.62, st.height, 0.14]} />
              <meshPhysicalMaterial
                color="#0F1D3A"
                roughness={0.1}
                metalness={0.15}
                transmission={0.78}
                thickness={0.45}
                ior={1.52}
                clearcoat={1}
                envMapIntensity={1.8}
              />
            </mesh>

            {/* Twin Vertical Titanium Frame Mullions */}
            {[-0.33, 0.33].map((xOff, mIdx) => (
              <mesh key={mIdx} position={[xOff, st.height / 2 + 0.1, 0]}>
                <boxGeometry args={[0.045, st.height + 0.04, 0.18]} />
                <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.2} />
              </mesh>
            ))}

            {/* Internal Illuminated Fiber Filament Core */}
            <mesh position={[0, st.height / 2 + 0.1, 0]}>
              <cylinderGeometry args={[0.032, 0.032, st.height * 0.78, 12]} />
              <meshStandardMaterial
                color="#ffffff"
                emissive={st.accent}
                emissiveIntensity={isCurrent ? 2.4 : 0.85}
                roughness={0.1}
              />
            </mesh>

            {/* Architectural Cap Light Fin */}
            <mesh position={[0, st.height + 0.14, 0]}>
              <boxGeometry args={[0.74, 0.045, 0.22]} />
              <meshStandardMaterial
                color={st.accent}
                emissive={st.accent}
                emissiveIntensity={isCurrent ? 1.4 : 0.4}
                metalness={0.75}
                roughness={0.2}
              />
            </mesh>
          </group>
        );
      })}

      {/* Sleek Traveling Light Lens Sphere */}
      <mesh ref={pulseBeaconRef} position={[-3.4, 0.24, 1.35]}>
        <sphereGeometry args={[0.13, 18, 18]} />
        <meshStandardMaterial
          color="#fff7ed"
          emissive="#F59E0B"
          emissiveIntensity={2.5}
          roughness={0.1}
        />
      </mesh>

      {!prefersReduced && (
        <Sparkles
          count={isMobile ? 16 : 34}
          scale={[10, 3.2, 5]}
          size={1.7}
          speed={0.2}
          opacity={0.38}
          color="#94a3b8"
        />
      )}
    </>
  );
}

export default function HowItWorksPathCanvas(props: HowItWorksPathCanvasProps) {
  return (
    <Canvas
      dpr={props.isMobile ? [1, 1.25] : [1, 1.65]}
      camera={{ position: [-4.9, 1.75, 4.3], fov: 40 }}
      gl={{
        antialias: !props.isMobile,
        alpha: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.1,
      }}
      className="h-full w-full touch-pan-y"
    >
      <ArchitecturalCorridorScene {...props} />
    </Canvas>
  );
}
