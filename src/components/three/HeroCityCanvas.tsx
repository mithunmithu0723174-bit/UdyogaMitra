'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer, Sparkles } from '@react-three/drei';
import * as THREE from 'three';

interface HeroCityCanvasProps {
  /** Controlled normalized pointer offset [-1, 1] from parent section. */
  pointerRef?: React.MutableRefObject<{ x: number; y: number }>;
  /** Increments on mobile tap to trigger a brief gentle dolly/glint highlight. */
  tapImpulse?: number;
  /** Reduces shader/particle budget on phones for >=30 FPS. */
  isMobile: boolean;
  /** Freezes breathing orbit, parallax, and motes under prefers-reduced-motion. */
  prefersReduced: boolean;
  /** Highlights lighting balance for active district slide (0..3). */
  activeDistrict?: number;
}

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalDir;
  uniform vec2 uPointer;
  uniform float uTime;
  uniform float uReduced;

  void main() {
    vUv = uv;
    vec3 pos = position;

    // Subtle concave cinema cyclorama wrap + micro spatial relief
    float dx = pos.x / 4.2;
    pos.z += (dx * dx) * 0.42;

    if (uReduced < 0.5) {
      float breathe = sin(uTime * 0.65) * 0.025;
      pos.z += breathe * (1.0 - uv.y * 0.6);
      pos.x += uPointer.x * 0.08 * (1.0 - uv.y * 0.5);
    }

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    vNormalDir = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D uTexture;
  uniform float uHasTexture;
  uniform vec2 uPointer;
  uniform float uTime;
  uniform float uDistrict;
  uniform float uPulse;
  uniform float uReduced;

  void main() {
    // Subtle depth-weighted UV parallax simulating 35mm camera shift
    // Bottom plaza & foreground buildings shift more than upper twilight sky
    float depthWeight = mix(0.022, 0.004, smoothstep(0.08, 0.88, vUv.y));
    vec2 uvOffset = (uReduced < 0.5) ? (uPointer * depthWeight) : vec2(0.0);
    vec2 sampleUv = clamp(vUv + uvOffset, 0.004, 0.996);

    vec3 col;
    if (uHasTexture > 0.5) {
      col = texture2D(uTexture, sampleUv).rgb;
    } else {
      // Clean midnight dusk gradient while 2K cinema texture streams
      col = mix(vec3(0.035, 0.055, 0.14), vec3(0.08, 0.13, 0.28), vUv.y);
    }

    // Subtle architectural light transit glint along skywalk & foreground reflections
    if (uReduced < 0.5) {
      float lum = dot(col, vec3(0.299, 0.587, 0.114));
      float transitSweep = exp(-pow((vUv.x - fract(uTime * 0.09)) * 4.5, 2.0));
      float walkwayBand = smoothstep(0.18, 0.34, vUv.y) * (1.0 - smoothstep(0.36, 0.55, vUv.y));
      vec3 accentTint = mix(vec3(0.16, 0.82, 0.79), vec3(0.96, 0.62, 0.04), step(1.5, uDistrict));
      col += accentTint * transitSweep * walkwayBand * smoothstep(0.25, 0.75, lum) * (0.28 + uPulse * 0.45);
    }

    // Soft anamorphic perimeter vignette blending naturally into deep obsidian canvas
    vec2 centerVec = vUv - 0.5;
    float edgeDist = length(centerVec * vec2(1.08, 1.24));
    float vig = smoothstep(0.92, 0.44, edgeDist);
    col *= mix(0.62, 1.06, vig);

    gl_FragColor = vec4(col, 1.0);
  }
`;

function CinemaCityScene({
  pointerRef,
  tapImpulse = 0,
  isMobile,
  prefersReduced,
  activeDistrict = 0,
}: HeroCityCanvasProps) {
  const stageRef = useRef<THREE.Group>(null);
  const shaderMatRef = useRef<THREE.ShaderMaterial>(null);
  const textureRef = useRef<THREE.Texture | null>(null);
  const pointerLerpRef = useRef({ x: 0, y: 0 });
  const pulseRef = useRef(0);
  const prevTapRef = useRef(tapImpulse);

  const initialUniforms = useMemo(
    () => ({
      uTexture: { value: null as THREE.Texture | null },
      uHasTexture: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uTime: { value: 0 },
      uDistrict: { value: 0 },
      uPulse: { value: 0 },
      uReduced: { value: 0 },
    }),
    []
  );

  useEffect(() => {
    let active = true;
    const loader = new THREE.TextureLoader();
    loader.load(
      '/renders/hero-city-cinema.jpg',
      (tex) => {
        if (!active) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        textureRef.current = tex;
        if (shaderMatRef.current) {
          shaderMatRef.current.uniforms.uTexture.value = tex;
          shaderMatRef.current.uniforms.uHasTexture.value = 1;
        }
      },
      undefined,
      () => {
        // Fallback twilight gradient stays clean if offline
      }
    );

    return () => {
      active = false;
      if (textureRef.current) {
        textureRef.current.dispose();
        textureRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (tapImpulse !== prevTapRef.current) {
      prevTapRef.current = tapImpulse;
      if (!prefersReduced) {
        pulseRef.current = 1.0;
      }
    }
  }, [tapImpulse, prefersReduced]);

  useFrame(({ clock, camera, pointer }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();

    if (!prefersReduced) {
      pulseRef.current = THREE.MathUtils.lerp(pulseRef.current, 0, dt * 2.4);
    } else {
      pulseRef.current = 0;
    }

    const px = prefersReduced ? 0 : (pointerRef?.current?.x ?? pointer.x);
    const py = prefersReduced ? 0 : (pointerRef?.current?.y ?? pointer.y);

    pointerLerpRef.current.x = THREE.MathUtils.lerp(pointerLerpRef.current.x, px, dt * 5);
    pointerLerpRef.current.y = THREE.MathUtils.lerp(pointerLerpRef.current.y, py, dt * 5);

    const mat = shaderMatRef.current;
    if (mat) {
      mat.uniforms.uTime.value = t;
      mat.uniforms.uDistrict.value = activeDistrict;
      mat.uniforms.uReduced.value = prefersReduced ? 1 : 0;
      mat.uniforms.uPulse.value = pulseRef.current;
      (mat.uniforms.uPointer.value as THREE.Vector2).set(
        pointerLerpRef.current.x,
        pointerLerpRef.current.y
      );
      if (textureRef.current && mat.uniforms.uHasTexture.value === 0) {
        mat.uniforms.uTexture.value = textureRef.current;
        mat.uniforms.uHasTexture.value = 1;
      }
    }

    if (stageRef.current) {
      const targetRotY = prefersReduced ? 0 : -px * 0.095 + Math.sin(t * 0.35) * 0.025;
      const targetRotX = prefersReduced ? 0 : py * 0.055;
      stageRef.current.rotation.y = THREE.MathUtils.lerp(
        stageRef.current.rotation.y,
        targetRotY,
        dt * 4.5
      );
      stageRef.current.rotation.x = THREE.MathUtils.lerp(
        stageRef.current.rotation.x,
        targetRotX,
        dt * 4.5
      );
    }

    // Subtle cinema lens breathing along Z-axis
    if (!prefersReduced) {
      const targetCamZ = 4.65 - pulseRef.current * 0.25 + Math.sin(t * 0.5) * 0.08;
      camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetCamZ, dt * 3);
      camera.position.x = THREE.MathUtils.lerp(camera.position.x, px * 0.28, dt * 3.5);
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, 0.1 + py * 0.15, dt * 3.5);
      camera.lookAt(0, 0.05, 0);
    }
  });

  return (
    <>
      <Environment resolution={128}>
        <Lightformer
          form="rect"
          intensity={2.2}
          color="#2AD1CA"
          scale={[6, 1.2, 1]}
          position={[-3, 2.5, 2]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={2.4}
          color="#F59E0B"
          scale={[5, 1.2, 1]}
          position={[3.5, 1.8, 2.2]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.5}
          color="#E2E8F0"
          scale={[8, 2, 1]}
          position={[0, 4, 1]}
          rotation={[Math.PI / 2, 0, 0]}
        />
      </Environment>

      <ambientLight intensity={0.45} color="#cbd5e1" />
      <directionalLight position={[4, 5, 4]} intensity={1.2} color="#fef3c7" />
      <pointLight position={[-3, 1.5, 2.5]} intensity={1.4} color="#2AD1CA" />

      <group ref={stageRef}>
        {/* Primary Curved Photorealistic 3D Spatial Backdrop */}
        <mesh position={[0, 0.06, -0.32]}>
          <planeGeometry args={[8.1, 4.55, 28, 16]} />
          <shaderMaterial
            ref={shaderMatRef}
            vertexShader={VERTEX_SHADER}
            fragmentShader={FRAGMENT_SHADER}
            uniforms={initialUniforms}
          />
        </mesh>

        {/* Architectural Smoked-Glass Foreground Portal Fins (True PBR Specular Rim) */}
        <mesh position={[-2.95, 0.06, 0.42]} rotation={[0, 0.34, 0]}>
          <boxGeometry args={[0.045, 2.85, 0.35]} />
          <meshPhysicalMaterial
            color="#0f172a"
            metalness={0.2}
            roughness={0.08}
            transmission={0.72}
            thickness={0.3}
            ior={1.5}
            clearcoat={1}
            envMapIntensity={1.6}
          />
        </mesh>
        <mesh position={[2.95, 0.06, 0.42]} rotation={[0, -0.34, 0]}>
          <boxGeometry args={[0.045, 2.85, 0.35]} />
          <meshPhysicalMaterial
            color="#0f172a"
            metalness={0.2}
            roughness={0.08}
            transmission={0.72}
            thickness={0.3}
            ior={1.5}
            clearcoat={1}
            envMapIntensity={1.6}
          />
        </mesh>

        {/* Brushed Titanium Horizon Plinth Floor */}
        <mesh position={[0, -1.55, 0.2]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[9, 3.6]} />
          <meshPhysicalMaterial
            color="#060916"
            metalness={0.85}
            roughness={0.18}
            clearcoat={0.95}
            clearcoatRoughness={0.12}
            envMapIntensity={1.5}
          />
        </mesh>
      </group>

      {!prefersReduced && (
        <Sparkles
          count={isMobile ? 16 : 36}
          scale={[6.5, 3.2, 2.2]}
          size={isMobile ? 1.6 : 2.1}
          speed={0.24}
          opacity={0.45}
          color={activeDistrict % 2 === 0 ? '#5EEAD4' : '#FCD34D'}
        />
      )}
    </>
  );
}

export default function HeroCityCanvas(props: HeroCityCanvasProps) {
  return (
    <Canvas
      dpr={props.isMobile ? [1, 1.25] : [1, 1.75]}
      camera={{ position: [0, 0.1, 4.65], fov: props.isMobile ? 45 : 39 }}
      gl={{
        antialias: !props.isMobile,
        alpha: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.08,
      }}
      className="h-full w-full touch-pan-y"
    >
      <CinemaCityScene {...props} />
    </Canvas>
  );
}
