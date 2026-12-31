import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface OceanProps {
  segments?: number;
  deepColor?: string;
  shallowColor?: string;
  moonColor?: string;
  size?: number;
}

const oceanVertexShader = /* glsl */ `
  uniform float uTime;
  varying vec3 vWorldPos;
  varying float vElevation;

  void main() {
    vec3 pos = position;
    float wave1 = sin(pos.x * 0.28 + uTime * 1.15) * 0.14;
    float wave2 = cos(pos.y * 0.34 + uTime * 0.9) * 0.11;
    float ripple = sin((pos.x + pos.y) * 0.55 - uTime * 1.7) * 0.05;
    float elevation = wave1 + wave2 + ripple;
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
  varying vec3 vWorldPos;
  varying float vElevation;

  void main() {
    float distFromCenter = length(vWorldPos.xz);
    float islandProximity = 1.0 - smoothstep(4.2, 8.6, distFromCenter);

    vec3 col = mix(uDeepColor, uShallowColor, islandProximity * 0.72 + clamp(vElevation * 1.8 + 0.3, 0.0, 0.38));

    // Animated shoreline foam ring
    float foamWave = sin(distFromCenter * 3.8 - uTime * 2.2) * 0.5 + 0.5;
    float foamBand = smoothstep(5.4, 4.7, distFromCenter) * smoothstep(3.8, 4.5, distFromCenter);
    col = mix(col, vec3(0.82, 0.94, 1.0), foamBand * (0.28 + foamWave * 0.32));

    // Approximate dynamic normal for moonlight specular shimmer
    vec3 n = normalize(vec3(
      cos(vWorldPos.x * 0.6 + uTime * 1.2) * 0.18,
      1.0,
      sin(vWorldPos.z * 0.7 + uTime * 1.0) * 0.18
    ));
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    vec3 halfVec = normalize(uLightDir + viewDir);
    float spec = pow(max(dot(n, halfVec), 0.0), 92.0);
    float fresnel = pow(1.0 - max(dot(n, viewDir), 0.0), 3.0);

    col += uMoonColor * spec * 1.35;
    col += uShallowColor * fresnel * 0.3;

    // Gentle distance fade into the night horizon
    float fog = smoothstep(28.0, 72.0, distFromCenter);
    col = mix(col, vec3(0.06, 0.1, 0.24), fog);

    gl_FragColor = vec4(col, 0.94);
  }
`;

export function Ocean({
  segments = 72,
  deepColor = '#04122e',
  shallowColor = '#125a82',
  moonColor = '#ffe9bd',
  size = 150,
}: OceanProps) {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uDeepColor: { value: new THREE.Color(deepColor) },
      uShallowColor: { value: new THREE.Color(shallowColor) },
      uMoonColor: { value: new THREE.Color(moonColor) },
      uLightDir: { value: new THREE.Vector3(18, 17, -42).normalize() },
    }),
    [deepColor, shallowColor, moonColor]
  );

  useFrame((_, delta) => {
    if (matRef.current) {
      matRef.current.uniforms.uTime.value += delta;
    }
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
