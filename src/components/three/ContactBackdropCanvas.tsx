'use client';

import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer, Sparkles } from '@react-three/drei';
import * as THREE from 'three';

interface ContactBackdropCanvasProps {
  isMobile: boolean;
  prefersReduced: boolean;
}

const WAVE_VERT = /* glsl */ `
  varying float vElev;
  varying vec2 vUv;
  uniform float uTime;
  uniform float uReduced;

  void main() {
    vUv = uv;
    vec3 p = position;
    float t = (uReduced > 0.5) ? 0.0 : uTime * 0.45;
    float wave = sin(p.x * 0.55 + t) * 0.22 + cos(p.y * 0.65 - t * 0.8) * 0.18;
    p.z += wave;
    vElev = wave;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const WAVE_FRAG = /* glsl */ `
  varying float vElev;
  varying vec2 vUv;

  void main() {
    vec3 baseCol = vec3(0.025, 0.04, 0.11);
    vec3 tealHighlight = vec3(0.11, 0.62, 0.60);
    vec3 amberHighlight = vec3(0.85, 0.48, 0.08);

    float ridge = smoothstep(0.08, 0.36, vElev);
    float fade = smoothstep(0.0, 0.3, vUv.y) * (1.0 - smoothstep(0.75, 1.0, vUv.y));
    vec3 rim = mix(tealHighlight, amberHighlight, smoothstep(0.3, 0.8, vUv.x));
    vec3 col = mix(baseCol, rim * 0.35, ridge * fade);

    // Soft executive hairlines mimicking architectural glass reflections
    float line = smoothstep(0.96, 1.0, sin(vUv.y * 52.0 + vElev * 8.0));
    col += rim * line * 0.09 * fade;

    gl_FragColor = vec4(col, 0.88);
  }
`;

function CalmStudioWaveScene({ isMobile, prefersReduced }: ContactBackdropCanvasProps) {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  useFrame(({ clock }) => {
    if (matRef.current && !prefersReduced) {
      matRef.current.uniforms.uTime.value = clock.getElapsedTime();
    }
  });

  return (
    <>
      <Environment resolution={64}>
        <Lightformer
          form="rect"
          intensity={1.5}
          color="#2AD1CA"
          scale={[6, 2, 1]}
          position={[-3, 2, 2]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.4}
          color="#F59E0B"
          scale={[6, 2, 1]}
          position={[3, -1, 2]}
          target={[0, 0, 0]}
        />
      </Environment>

      <mesh position={[0, -0.35, -1.6]} rotation={[-Math.PI / 2.6, 0, 0]}>
        <planeGeometry args={[16, 11, isMobile ? 28 : 48, isMobile ? 20 : 36]} />
        <shaderMaterial
          ref={matRef}
          vertexShader={WAVE_VERT}
          fragmentShader={WAVE_FRAG}
          transparent
          uniforms={{
            uTime: { value: 0 },
            uReduced: { value: prefersReduced ? 1 : 0 },
          }}
        />
      </mesh>

      {!prefersReduced && (
        <Sparkles
          count={isMobile ? 12 : 24}
          scale={[8, 4, 3]}
          size={1.4}
          speed={0.14}
          opacity={0.3}
          color="#5EEAD4"
        />
      )}
    </>
  );
}

export default function ContactBackdropCanvas(props: ContactBackdropCanvasProps) {
  return (
    <Canvas
      dpr={props.isMobile ? [1, 1.15] : [1, 1.4]}
      camera={{ position: [0, 0.4, 5.2], fov: 44 }}
      gl={{
        antialias: false,
        alpha: true,
        powerPreference: 'low-power',
        toneMapping: THREE.ACESFilmicToneMapping,
      }}
      className="h-full w-full pointer-events-none"
    >
      <CalmStudioWaveScene {...props} />
    </Canvas>
  );
}
