'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface HeroCityCanvasProps {
  /** Controlled normalized pointer offset [-1, 1] from parent section. */
  pointerRef?: React.MutableRefObject<{ x: number; y: number }>;
  /** Increments on mobile tap to trigger a brief gentle spin highlight. */
  tapImpulse?: number;
  /** Reduces particles and pixel density on phones for >=30 FPS. */
  isMobile: boolean;
  /** Freezes gentle bobbing, packet travel, and orbit under prefers-reduced-motion. */
  prefersReduced: boolean;
  /** Highlights a district matching the active hero slide: 0 hub, 1 workshop, 2 office, 3 market. */
  activeDistrict?: number;
}

interface BuildingSpec {
  position: [number, number, number];
  size: [number, number, number];
  color: string;
  accentColor: string;
  emissiveIntensity?: number;
  district: number;
}

const OFFICE_TOWERS: BuildingSpec[] = [
  {
    position: [1.55, 1.02, -1.1],
    size: [0.68, 1.85, 0.68],
    color: '#1b2b5e',
    accentColor: '#2ad1ca',
    emissiveIntensity: 0.75,
    district: 2,
  },
  {
    position: [2.32, 0.76, -0.55],
    size: [0.56, 1.32, 0.56],
    color: '#172552',
    accentColor: '#38bdf8',
    emissiveIntensity: 0.65,
    district: 2,
  },
  {
    position: [1.15, 0.64, -1.85],
    size: [0.5, 1.08, 0.52],
    color: '#21336d',
    accentColor: '#2ad1ca',
    emissiveIntensity: 0.55,
    district: 2,
  },
];

const SHOP_PAVILIONS: {
  pos: [number, number, number];
  bodyColor: string;
  awningColor: string;
  rotY: number;
}[] = [
  { pos: [1.45, 0.32, 1.25], bodyColor: '#223163', awningColor: '#f59e0b', rotY: -0.35 },
  { pos: [2.15, 0.28, 0.75], bodyColor: '#1b2957', awningColor: '#e47b00', rotY: -0.55 },
  { pos: [0.68, 0.3, 1.72], bodyColor: '#24366e', awningColor: '#fb923c', rotY: -0.1 },
];

const TREE_SPOTS: [number, number, number, number][] = [
  [0.45, 0.24, -2.05, 1.0],
  [2.55, 0.22, 0.1, 0.85],
  [-0.55, 0.24, 1.85, 0.95],
  [-2.2, 0.24, 0.4, 0.9],
  [-1.95, 0.22, -1.55, 0.8],
];

function CityDiaramaScene({
  pointerRef,
  tapImpulse = 0,
  isMobile,
  prefersReduced,
  activeDistrict = 0,
}: HeroCityCanvasProps) {
  const islandRef = useRef<THREE.Group>(null);
  const beaconRef = useRef<THREE.Mesh>(null);
  const packet1Ref = useRef<THREE.Mesh>(null);
  const packet2Ref = useRef<THREE.Mesh>(null);
  const packet3Ref = useRef<THREE.Mesh>(null);
  const tapSpinBoostRef = useRef(0);
  const prevTapRef = useRef(tapImpulse);

  useEffect(() => {
    if (tapImpulse !== prevTapRef.current) {
      prevTapRef.current = tapImpulse;
      if (!prefersReduced) {
        tapSpinBoostRef.current = 0.55;
      }
    }
  }, [tapImpulse, prefersReduced]);

  // Precompute 3 glowing opportunity splines connecting Workshop <-> Hub <-> Offices <-> Shops
  const pathData = useMemo(() => {
    const curveA = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.55, 0.16, 0.65),
      new THREE.Vector3(-0.75, 0.24, 0.18),
      new THREE.Vector3(0, 0.2, 0),
      new THREE.Vector3(0.85, 0.26, -0.55),
      new THREE.Vector3(1.55, 0.18, -1.05),
    ]);
    const curveB = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.45, 0.16, -0.7),
      new THREE.Vector3(-0.5, 0.22, -0.4),
      new THREE.Vector3(0, 0.2, 0),
      new THREE.Vector3(0.7, 0.24, 0.78),
      new THREE.Vector3(1.42, 0.18, 1.25),
    ]);
    const curveC = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.52, 0.18, 1.2),
      new THREE.Vector3(1.92, 0.24, 0.2),
      new THREE.Vector3(1.6, 0.18, -1.0),
    ]);

    const radialSegments = isMobile ? 5 : 8;
    const tubularSegments = isMobile ? 28 : 44;

    return {
      curves: [curveA, curveB, curveC],
      geometries: [
        new THREE.TubeGeometry(curveA, tubularSegments, 0.036, radialSegments, false),
        new THREE.TubeGeometry(curveB, tubularSegments, 0.036, radialSegments, false),
        new THREE.TubeGeometry(curveC, tubularSegments, 0.028, radialSegments, false),
      ],
    };
  }, [isMobile]);

  useEffect(() => {
    return () => {
      pathData.geometries.forEach((geo) => geo.dispose());
    };
  }, [pathData]);

  // Ambient floating spark coordinates around the island
  const sparkCoords = useMemo(() => {
    const count = isMobile ? 10 : 22;
    return Array.from({ length: count }, (_, idx) => {
      const angle = (idx / count) * Math.PI * 2;
      const radius = 2.6 + (idx % 3) * 0.55;
      const height = 0.6 + (idx % 4) * 0.55;
      return [
        Math.cos(angle) * radius,
        height,
        Math.sin(angle) * radius,
        idx % 2 === 0 ? '#2ad1ca' : '#f59e0b',
      ] as const;
    });
  }, [isMobile]);

  useFrame(({ clock, pointer }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();

    if (islandRef.current) {
      if (prefersReduced) {
        islandRef.current.position.y = -0.15;
        islandRef.current.rotation.x = 0.24;
        islandRef.current.rotation.y = -0.52;
      } else {
        const px = pointerRef?.current?.x ?? pointer.x;
        const py = pointerRef?.current?.y ?? pointer.y;
        const baseYaw = -0.52 + Math.sin(t * 0.28) * 0.08 + tapSpinBoostRef.current;
        tapSpinBoostRef.current = THREE.MathUtils.lerp(tapSpinBoostRef.current, 0, dt * 3);

        const targetYaw = baseYaw + (isMobile ? 0 : px * 0.24);
        const targetPitch = 0.24 + (isMobile ? 0 : -py * 0.11);

        islandRef.current.rotation.y = THREE.MathUtils.lerp(
          islandRef.current.rotation.y,
          targetYaw,
          dt * 4.5
        );
        islandRef.current.rotation.x = THREE.MathUtils.lerp(
          islandRef.current.rotation.x,
          targetPitch,
          dt * 4.5
        );
        islandRef.current.position.y = -0.15 + Math.sin(t * 0.9) * 0.08;
      }
    }

    if (beaconRef.current && !prefersReduced) {
      beaconRef.current.rotation.y += dt * 0.7;
      beaconRef.current.position.y = 1.05 + Math.sin(t * 1.8) * 0.05;
    }

    if (!prefersReduced) {
      const packets = [
        { ref: packet1Ref, curve: pathData.curves[0], speed: 0.22, offset: 0 },
        { ref: packet2Ref, curve: pathData.curves[1], speed: 0.19, offset: 0.42 },
        { ref: packet3Ref, curve: pathData.curves[2], speed: 0.25, offset: 0.7 },
      ];
      for (const item of packets) {
        if (item.ref.current) {
          const u = (t * item.speed + item.offset) % 1;
          const pt = item.curve.getPointAt(u);
          item.ref.current.position.copy(pt);
        }
      }
    }
  });

  return (
    <>
      <ambientLight intensity={0.68} color="#c7d2fe" />
      <directionalLight position={[5, 8, 5]} intensity={1.35} color="#fff7ed" />
      <pointLight position={[-3, 3.2, 2]} intensity={1.8} distance={9} color="#e47b00" />
      <pointLight position={[2.8, 3.5, -2]} intensity={2.0} distance={10} color="#2ad1ca" />

      <group ref={islandRef} position={[0, -0.15, 0]} rotation={[0.24, -0.52, 0]} scale={isMobile ? 0.84 : 0.96}>
        {/* Tiered Hexagonal Floating Island */}
        <mesh position={[0, -0.06, 0]}>
          <cylinderGeometry args={[3.15, 2.85, 0.34, 6]} />
          <meshStandardMaterial color="#15214d" roughness={0.65} metalness={0.2} />
        </mesh>
        <mesh position={[0, -0.45, 0]}>
          <cylinderGeometry args={[2.55, 0.75, 0.56, 6]} />
          <meshStandardMaterial color="#0d1536" roughness={0.8} metalness={0.15} />
        </mesh>
        {/* Glowing Teal Rim Accent */}
        <mesh position={[0, 0.11, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[2.86, 0.024, 6, 6]} />
          <meshStandardMaterial
            color="#2ad1ca"
            emissive="#2ad1ca"
            emissiveIntensity={0.85}
            roughness={0.3}
          />
        </mesh>

        {/* Central Opportunity Hub Beacon */}
        <group position={[0, 0.12, 0]}>
          <mesh position={[0, 0.08, 0]}>
            <cylinderGeometry args={[0.55, 0.65, 0.14, 16]} />
            <meshStandardMaterial color="#1f2f66" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.4, 0]}>
            <cylinderGeometry args={[0.16, 0.24, 0.58, 8]} />
            <meshStandardMaterial color="#273a78" roughness={0.4} metalness={0.3} />
          </mesh>
          <mesh ref={beaconRef} position={[0, 1.05, 0]}>
            <octahedronGeometry args={[0.24, 0]} />
            <meshStandardMaterial
              color={activeDistrict === 0 ? '#f59e0b' : '#2ad1ca'}
              emissive={activeDistrict === 0 ? '#e47b00' : '#2ad1ca'}
              emissiveIntensity={1.45}
              roughness={0.2}
              metalness={0.25}
            />
          </mesh>
        </group>

        {/* Offices District (Teal / Indigo) */}
        {OFFICE_TOWERS.map((tower, idx) => {
          const isHighlighted = activeDistrict === tower.district;
          return (
            <group key={idx} position={tower.position}>
              <mesh>
                <boxGeometry args={tower.size} />
                <meshStandardMaterial
                  color={tower.color}
                  roughness={0.45}
                  metalness={0.35}
                />
              </mesh>
              {/* Glowing Window Band Rings */}
              {[0.28, 0.0, -0.28].map((offsetFactor, bandIdx) => (
                <mesh
                  key={bandIdx}
                  position={[0, tower.size[1] * offsetFactor, 0]}
                >
                  <boxGeometry
                    args={[tower.size[0] + 0.02, 0.09, tower.size[2] + 0.02]}
                  />
                  <meshStandardMaterial
                    color={tower.accentColor}
                    emissive={tower.accentColor}
                    emissiveIntensity={
                      (tower.emissiveIntensity ?? 0.65) + (isHighlighted ? 0.6 : 0)
                    }
                    roughness={0.2}
                  />
                </mesh>
              ))}
              {/* Roof Beacon */}
              <mesh position={[0, tower.size[1] / 2 + 0.08, 0]}>
                <boxGeometry args={[tower.size[0] * 0.55, 0.12, tower.size[2] * 0.55]} />
                <meshStandardMaterial
                  color="#2ad1ca"
                  emissive="#2ad1ca"
                  emissiveIntensity={0.6}
                />
              </mesh>
            </group>
          );
        })}

        {/* Factories & Artisan Workshops District (Saffron / Slate) */}
        <group position={[-1.5, 0.12, 0.15]}>
          {/* Main Factory Bay */}
          <mesh position={[0, 0.36, 0]}>
            <boxGeometry args={[1.25, 0.72, 0.95]} />
            <meshStandardMaterial color="#233261" roughness={0.55} metalness={0.25} />
          </mesh>
          {/* Sawtooth Roofs */}
          {[-0.32, 0.25].map((zOff, i) => (
            <mesh
              key={i}
              position={[0, 0.84, zOff]}
              rotation={[0, Math.PI / 4, 0]}
            >
              <coneGeometry args={[0.38, 0.3, 4]} />
              <meshStandardMaterial
                color="#e47b00"
                emissive="#e47b00"
                emissiveIntensity={activeDistrict === 1 ? 0.7 : 0.22}
                roughness={0.45}
              />
            </mesh>
          ))}
          {/* Twin Workshop Silos */}
          <mesh position={[-0.48, 0.58, -0.58]}>
            <cylinderGeometry args={[0.14, 0.16, 1.05, 8]} />
            <meshStandardMaterial color="#33457d" roughness={0.45} metalness={0.4} />
          </mesh>
          <mesh position={[-0.14, 0.48, -0.58]}>
            <cylinderGeometry args={[0.12, 0.14, 0.85, 8]} />
            <meshStandardMaterial color="#2c3c70" roughness={0.45} metalness={0.4} />
          </mesh>
          {/* Glowing Workshop Bay Light */}
          <mesh position={[0.63, 0.22, 0]}>
            <boxGeometry args={[0.04, 0.36, 0.44]} />
            <meshStandardMaterial
              color="#fbbf24"
              emissive="#f59e0b"
              emissiveIntensity={1.25}
            />
          </mesh>
        </group>

        {/* Micro-Enterprise & Shops District (Warm Saffron Awnings) */}
        {SHOP_PAVILIONS.map((shop, idx) => (
          <group key={idx} position={shop.pos} rotation={[0, shop.rotY, 0]}>
            <mesh>
              <boxGeometry args={[0.56, 0.42, 0.52]} />
              <meshStandardMaterial color={shop.bodyColor} roughness={0.6} />
            </mesh>
            {/* Saffron Awning */}
            <mesh position={[0, 0.26, 0.04]} rotation={[0.14, 0, 0]}>
              <boxGeometry args={[0.64, 0.08, 0.64]} />
              <meshStandardMaterial
                color={shop.awningColor}
                emissive={shop.awningColor}
                emissiveIntensity={activeDistrict === 3 ? 0.65 : 0.2}
                roughness={0.4}
              />
            </mesh>
            {/* Shopfront Glow */}
            <mesh position={[0, -0.02, 0.27]}>
              <boxGeometry args={[0.32, 0.22, 0.02]} />
              <meshStandardMaterial
                color="#fef3c7"
                emissive="#f59e0b"
                emissiveIntensity={0.95}
              />
            </mesh>
          </group>
        ))}

        {/* Low-Poly Stylized Trees */}
        {TREE_SPOTS.map(([x, y, z, scale], idx) => (
          <group key={idx} position={[x, y, z]} scale={scale}>
            <mesh position={[0, 0.08, 0]}>
              <cylinderGeometry args={[0.04, 0.05, 0.2, 6]} />
              <meshStandardMaterial color="#92400e" roughness={0.9} />
            </mesh>
            <mesh position={[0, 0.32, 0]}>
              <coneGeometry args={[0.2, 0.46, 6]} />
              <meshStandardMaterial color="#14b8a6" roughness={0.7} />
            </mesh>
          </group>
        ))}

        {/* Glowing Paths Connecting All Districts */}
        {pathData.geometries.map((geo, idx) => (
          <mesh key={idx} geometry={geo}>
            <meshStandardMaterial
              color={idx === 1 ? '#f59e0b' : '#2ad1ca'}
              emissive={idx === 1 ? '#e47b00' : '#2ad1ca'}
              emissiveIntensity={1.15}
              roughness={0.2}
            />
          </mesh>
        ))}

        {/* Moving Light Pulses Along the Paths */}
        <mesh ref={packet1Ref} position={[0, 0.22, 0]}>
          <sphereGeometry args={[0.075, 10, 10]} />
          <meshStandardMaterial
            color="#ffffff"
            emissive="#2ad1ca"
            emissiveIntensity={2}
          />
        </mesh>
        <mesh ref={packet2Ref} position={[-0.5, 0.22, -0.4]}>
          <sphereGeometry args={[0.075, 10, 10]} />
          <meshStandardMaterial
            color="#fef3c7"
            emissive="#f59e0b"
            emissiveIntensity={2}
          />
        </mesh>
        <mesh ref={packet3Ref} position={[1.8, 0.22, 0.2]}>
          <sphereGeometry args={[0.065, 8, 8]} />
          <meshStandardMaterial
            color="#e0f2fe"
            emissive="#38bdf8"
            emissiveIntensity={1.8}
          />
        </mesh>

        {/* Ambient Light Particles */}
        {sparkCoords.map(([x, y, z, color], idx) => (
          <mesh key={idx} position={[x, y, z]}>
            <octahedronGeometry args={[0.032, 0]} />
            <meshStandardMaterial
              color={color}
              emissive={color}
              emissiveIntensity={1.5}
            />
          </mesh>
        ))}
      </group>
    </>
  );
}

export default function HeroCityCanvas(props: HeroCityCanvasProps) {
  return (
    <Canvas
      dpr={props.isMobile ? [1, 1.25] : [1, 1.75]}
      camera={{ position: [0, 2.35, 6.4], fov: props.isMobile ? 46 : 40 }}
      gl={{
        antialias: !props.isMobile,
        alpha: true,
        powerPreference: 'high-performance',
      }}
      className="h-full w-full touch-pan-y"
    >
      <CityDiaramaScene {...props} />
    </Canvas>
  );
}
