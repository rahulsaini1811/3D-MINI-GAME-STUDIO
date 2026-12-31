import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createSeededRandom } from '@/utils/device';

interface NightSkyProps {
  starCount?: number;
  moonPosition?: [number, number, number];
  moonRadius?: number;
  topColor?: string;
  horizonColor?: string;
}

const skyVertexShader = /* glsl */ `
  varying vec3 vWorldPos;
  void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPosition.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const skyFragmentShader = /* glsl */ `
  uniform vec3 uTopColor;
  uniform vec3 uMidColor;
  uniform vec3 uHorizonColor;
  varying vec3 vWorldPos;

  void main() {
    vec3 dir = normalize(vWorldPos);
    float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
    float horizonBlend = smoothstep(0.45, 0.72, h);
    float zenithBlend = smoothstep(0.65, 1.0, h);
    vec3 col = mix(uHorizonColor, uMidColor, horizonBlend);
    col = mix(col, uTopColor, zenithBlend);
    gl_FragColor = vec4(col, 1.0);
  }
`;

export function NightSky({
  starCount = 1800,
  moonPosition = [18, 17, -42],
  moonRadius = 3.4,
  topColor = '#020512',
  horizonColor = '#1c2954',
}: NightSkyProps) {
  const starsRef = useRef<THREE.Points>(null);

  const skyUniforms = useMemo(
    () => ({
      uTopColor: { value: new THREE.Color(topColor) },
      uMidColor: { value: new THREE.Color('#0b1433') },
      uHorizonColor: { value: new THREE.Color(horizonColor) },
    }),
    [topColor, horizonColor]
  );

  const { starGeometry, starMaterial } = useMemo(() => {
    const rng = createSeededRandom(1337);
    const positions = new Float32Array(starCount * 3);
    const colors = new Float32Array(starCount * 3);
    const palette = [
      new THREE.Color('#ffffff'),
      new THREE.Color('#dbeafe'),
      new THREE.Color('#fef3c7'),
      new THREE.Color('#f5d0fe'),
    ];

    for (let i = 0; i < starCount; i++) {
      const radius = 55 + rng() * 45;
      const theta = rng() * Math.PI * 2;
      const phi = Math.acos(0.08 + rng() * 0.92);
      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.cos(phi);
      positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);

      const c = palette[Math.floor(rng() * palette.length)];
      const brightness = 0.65 + rng() * 0.35;
      colors[i * 3] = c.r * brightness;
      colors[i * 3 + 1] = c.g * brightness;
      colors[i * 3 + 2] = c.b * brightness;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.38,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      sizeAttenuation: true,
    });

    return { starGeometry: geo, starMaterial: mat };
  }, [starCount]);

  useFrame((state, delta) => {
    if (!starsRef.current) return;
    starsRef.current.rotation.y += delta * 0.008;
    const mat = starsRef.current.material as THREE.PointsMaterial;
    mat.opacity = 0.8 + Math.sin(state.clock.elapsedTime * 1.1) * 0.14;
  });

  return (
    <group>
      <mesh name="sky-dome">
        <sphereGeometry args={[120, 32, 24]} />
        <shaderMaterial
          vertexShader={skyVertexShader}
          fragmentShader={skyFragmentShader}
          uniforms={skyUniforms}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>

      <points ref={starsRef} geometry={starGeometry} material={starMaterial} />

      <group position={moonPosition} name="moon-group">
        <mesh>
          <sphereGeometry args={[moonRadius, 40, 40]} />
          <meshStandardMaterial
            color="#fff9eb"
            emissive="#ffeab8"
            emissiveIntensity={1.55}
            roughness={0.75}
            toneMapped={false}
          />
        </mesh>
        <mesh>
          <sphereGeometry args={[moonRadius * 1.48, 32, 32]} />
          <meshBasicMaterial
            color="#ffe4b5"
            transparent
            opacity={0.18}
            side={THREE.BackSide}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
        <mesh>
          <sphereGeometry args={[moonRadius * 2.1, 24, 24]} />
          <meshBasicMaterial
            color="#b7d3ff"
            transparent
            opacity={0.07}
            side={THREE.BackSide}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      </group>
    </group>
  );
}
