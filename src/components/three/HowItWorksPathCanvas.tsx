'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface HowItWorksPathCanvasProps {
  /** Normalized scroll/step progress 0..1 controlled by GSAP ScrollTrigger or step buttons. */
  progressRef: React.MutableRefObject<number>;
  /** Currently active milestone index 0..3 for emissive pillar highlighting. */
  activeStep: number;
  isMobile: boolean;
  prefersReduced: boolean;
}

const STATION_ZONES: {
  pos: [number, number, number];
  color: string;
  height: number;
}[] = [
  { pos: [-3.4, 0, 1.4], color: '#2AD1CA', height: 1.4 },
  { pos: [-1.1, 0.2, -1.1], color: '#F59E0B', height: 1.75 },
  { pos: [1.3, 0.35, 1.15], color: '#38BDF8', height: 2.0 },
  { pos: [3.6, 0.5, -0.75], color: '#34D399', height: 2.3 },
];

function CameraPathScene({
  progressRef,
  activeStep,
  isMobile,
  prefersReduced,
}: HowItWorksPathCanvasProps) {
  const smoothedProgress = useRef(0);
  const travelerRef = useRef<THREE.Mesh>(null);
  const lookTargetRef = useRef(new THREE.Vector3());

  const { trackCurve, cameraCurve, tubeGeo } = useMemo(() => {
    const tCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-4.2, 0.1, 2.0),
      new THREE.Vector3(-3.4, 0.15, 1.4),
      new THREE.Vector3(-1.1, 0.35, -1.1),
      new THREE.Vector3(1.3, 0.5, 1.15),
      new THREE.Vector3(3.6, 0.65, -0.75),
      new THREE.Vector3(4.5, 0.72, -1.35),
    ]);

    const cCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-4.6, 2.2, 4.7),
      new THREE.Vector3(-2.1, 2.5, 2.6),
      new THREE.Vector3(0.4, 2.8, 3.8),
      new THREE.Vector3(2.9, 2.75, 2.6),
      new THREE.Vector3(5.1, 2.5, 1.9),
    ]);

    const geo = new THREE.TubeGeometry(
      tCurve,
      isMobile ? 42 : 70,
      0.07,
      isMobile ? 6 : 8,
      false
    );

    return { trackCurve: tCurve, cameraCurve: cCurve, tubeGeo: geo };
  }, [isMobile]);

  useEffect(() => {
    return () => {
      tubeGeo.dispose();
    };
  }, [tubeGeo]);

  useFrame(({ camera, clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const targetProgress = THREE.MathUtils.clamp(progressRef.current, 0, 1);

    if (prefersReduced) {
      smoothedProgress.current = targetProgress;
    } else {
      smoothedProgress.current = THREE.MathUtils.lerp(
        smoothedProgress.current,
        targetProgress,
        dt * 5.2
      );
    }

    const u = smoothedProgress.current;
    const camPos = cameraCurve.getPointAt(u);
    const lookPt = trackCurve.getPointAt(THREE.MathUtils.clamp(u + 0.06, 0, 1));

    if (prefersReduced) {
      camera.position.copy(camPos);
      camera.lookAt(lookPt);
    } else {
      camera.position.lerp(camPos, dt * 6);
      lookTargetRef.current.lerp(lookPt, dt * 6);
      camera.lookAt(lookTargetRef.current);
    }

    if (travelerRef.current) {
      const markerPt = trackCurve.getPointAt(u);
      travelerRef.current.position.set(markerPt.x, markerPt.y + 0.25, markerPt.z);
      if (!prefersReduced) {
        travelerRef.current.rotation.y += dt * 1.4;
        travelerRef.current.position.y += Math.sin(clock.getElapsedTime() * 2.5) * 0.04;
      }
    }
  });

  return (
    <>
      <ambientLight intensity={0.62} color="#c7d2fe" />
      <directionalLight position={[4, 9, 5]} intensity={1.3} color="#fffbeb" />
      <pointLight position={[-3, 3, 2]} intensity={1.6} distance={10} color="#2ad1ca" />
      <pointLight position={[3, 3.5, -1]} intensity={1.8} distance={10} color="#f59e0b" />

      {/* Ground Grid Plane */}
      <mesh position={[0, -0.35, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[16, 12]} />
        <meshStandardMaterial color="#0b122c" roughness={0.9} metalness={0.1} />
      </mesh>

      {/* Main Opportunity Journey Tube */}
      <mesh geometry={tubeGeo}>
        <meshStandardMaterial
          color="#2AD1CA"
          emissive="#138985"
          emissiveIntensity={0.85}
          roughness={0.25}
        />
      </mesh>

      {/* 4 Milestone Stations Along the Path */}
      {STATION_ZONES.map((station, idx) => {
        const isCurrent = idx === activeStep;
        return (
          <group key={idx} position={station.pos}>
            {/* Platform Base */}
            <mesh position={[0, -0.1, 0]}>
              <cylinderGeometry args={[0.85, 0.95, 0.24, 6]} />
              <meshStandardMaterial color="#182556" roughness={0.55} />
            </mesh>
            {/* Beacon Tower */}
            <mesh position={[0, station.height / 2, 0]}>
              <boxGeometry args={[0.52, station.height, 0.52]} />
              <meshStandardMaterial
                color="#1f316b"
                roughness={0.4}
                metalness={0.35}
              />
            </mesh>
            {/* Glowing Ring & Crown */}
            <mesh position={[0, station.height + 0.16, 0]}>
              <octahedronGeometry args={[isCurrent ? 0.28 : 0.2, 0]} />
              <meshStandardMaterial
                color={station.color}
                emissive={station.color}
                emissiveIntensity={isCurrent ? 1.85 : 0.7}
                roughness={0.2}
              />
            </mesh>
            <mesh position={[0, 0.06, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.72, 0.03, 6, 6]} />
              <meshStandardMaterial
                color={station.color}
                emissive={station.color}
                emissiveIntensity={isCurrent ? 1.3 : 0.45}
              />
            </mesh>
          </group>
        );
      })}

      {/* Traveler Glowing Avatar Moving Along Path */}
      <mesh ref={travelerRef} position={[-3.4, 0.4, 1.4]}>
        <icosahedronGeometry args={[0.2, 0]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive="#f59e0b"
          emissiveIntensity={1.9}
          roughness={0.15}
        />
      </mesh>
    </>
  );
}

export default function HowItWorksPathCanvas(props: HowItWorksPathCanvasProps) {
  return (
    <Canvas
      dpr={props.isMobile ? [1, 1.25] : [1, 1.65]}
      camera={{ position: [-4.6, 2.2, 4.7], fov: 44 }}
      gl={{
        antialias: !props.isMobile,
        alpha: true,
        powerPreference: 'high-performance',
      }}
      className="h-full w-full touch-pan-y"
    >
      <CameraPathScene {...props} />
    </Canvas>
  );
}
