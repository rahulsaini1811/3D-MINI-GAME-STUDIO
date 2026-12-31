import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface OceanProps {
  segments?: number;
  deepColor?: string;
  shallowColor?: string;
  moonColor?: string;
  size?: number;
  islandRadius?: number;
}

const oceanVertexShader = /* glsl */ `
  uniform float uTime;
  varying vec3 vWorldPos;
  varying float vElevation;

  void main() {
    vec3 pos = position;
    float w1 = sin(pos.x * 0.24 + uTime * 1.0) * 0.13;
    float w2 = cos(pos.y * 0.31 - uTime * 0.85) * 0.1;
    float w3 = sin((pos.x * 0.45 + pos.y * 0.38) + uTime * 1.55) * 0.045;
    float w4 = cos((pos.x * 0.65 - pos.y * 0.55) - uTime * 1.9) * 0.025;
    float elevation = w1 + w2 + w3 + w4;
    pos.z += elevation;

    vec4 worldPosition = modelMatrix * vec4(pos, 1.0);
    vWorldPos = worldPosition.xyz;
    vElevation = elevation;
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const oceanFragmentShader = /* glsl */ `
  uniform vec3 uDeepColor;
  uniform vec3 uShallowColor;
  uniform vec3 uMoonColor;
  uniform vec3 uLightDir;
  uniform float uTime;
  uniform float uIslandRadius;
  varying vec3 vWorldPos;
  varying float vElevation;

  void main() {
    float distFromCenter = length(vWorldPos.xz);
    float shallowBand = 1.0 - smoothstep(uIslandRadius - 0.5, uIslandRadius + 7.5, distFromCenter);

    vec3 baseCol = mix(
      uDeepColor,
      uShallowColor,
      clamp(shallowBand * 0.78 + vElevation * 1.2 + 0.12, 0.0, 1.0)
    );

    // Subtle multi-layered shoreline foam lap
    float foamPulse = sin(distFromCenter * 2.4 - uTime * 1.9 + sin(vWorldPos.x * 0.4) * 0.8) * 0.5 + 0.5;
    float foamMask = smoothstep(uIslandRadius + 2.4, uIslandRadius + 0.9, distFromCenter)
                   * smoothstep(uIslandRadius - 0.6, uIslandRadius + 0.8, distFromCenter);
    baseCol = mix(baseCol, vec3(0.78, 0.88, 0.94), foamMask * (0.22 + foamPulse * 0.36));

    // Detailed dynamic normal approximation for moonlight path shimmer
    vec3 n = normalize(vec3(
      cos(vWorldPos.x * 0.48 + uTime * 1.05) * 0.16 + cos(vWorldPos.z * 0.88 - uTime * 1.6) * 0.08,
      1.0,
      sin(vWorldPos.z * 0.54 - uTime * 0.9) * 0.16 + sin(vWorldPos.x * 0.82 + uTime * 1.4) * 0.08
    ));
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    vec3 halfVec = normalize(uLightDir + viewDir);
    float specSharp = pow(max(dot(n, halfVec), 0.0), 140.0);
    float specSoft = pow(max(dot(n, halfVec), 0.0), 28.0);
    float fresnel = pow(1.0 - max(dot(n, viewDir), 0.0), 3.6);

    vec3 skyReflect = vec3(0.11, 0.16, 0.32);
    vec3 col = mix(baseCol, skyReflect, fresnel * 0.55);
    col += uMoonColor * (specSharp * 1.15 + specSoft * 0.22);

    // Atmospheric distance fade toward horizon
    float fog = smoothstep(32.0, 88.0, distFromCenter);
    col = mix(col, vec3(0.08, 0.12, 0.26), fog);

    gl_FragColor = vec4(col, 0.96);
  }
`;

export function Ocean({
  segments = 72,
  deepColor = '#061a33',
  shallowColor = '#144c63',
  moonColor = '#f6e4bc',
  size = 180,
  islandRadius = 16.5,
}: OceanProps) {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uDeepColor: { value: new THREE.Color(deepColor) },
      uShallowColor: { value: new THREE.Color(shallowColor) },
      uMoonColor: { value: new THREE.Color(moonColor) },
      uLightDir: { value: new THREE.Vector3(12, 22, -52).normalize() },
      uIslandRadius: { value: islandRadius },
    }),
    [deepColor, shallowColor, moonColor, islandRadius]
  );

  useFrame((_, delta) => {
    if (document.hidden || !matRef.current) return;
    matRef.current.uniforms.uTime.value += Math.min(delta, 0.05);
  });

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow name="ocean-surface">
      <planeGeometry args={[size, size, segments, segments]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={oceanVertexShader}
        fragmentShader={oceanFragmentShader}
        uniforms={uniforms}
        transparent
      />
    </mesh>
  );
}
