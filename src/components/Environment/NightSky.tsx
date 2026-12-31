import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createMoonTexture } from '@/game/pbrTextures';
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
    float horizonBlend = smoothstep(0.42, 0.68, h);
    float zenithBlend = smoothstep(0.62, 1.0, h);
    vec3 col = mix(uHorizonColor, uMidColor, horizonBlend);
    col = mix(col, uTopColor, zenithBlend);
    gl_FragColor = vec4(col, 1.0);
  }
`;

export function NightSky({
  starCount = 1800,
  moonPosition = [12, 22, -52],
  moonRadius = 3.6,
  topColor = '#040714',
  horizonColor = '#1c264a',
}: NightSkyProps) {
  const starsRef = useRef<THREE.Points>(null);

  const moonTexture = useMemo(() => createMoonTexture(), []);
  useEffect(() => {
    return () => {
      moonTexture.dispose();
    };
  }, [moonTexture]);

  const skyUniforms = useMemo(
    () => ({
      uTopColor: { value: new THREE.Color(topColor) },
      uMidColor: { value: new THREE.Color('#0c142e') },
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
      new THREE.Color('#cfe4ff'),
      new THREE.Color('#fff2cc'),
      new THREE.Color('#e8d5ff'),
    ];

    for (let i = 0; i < starCount; i++) {
      const radius = 58 + rng() * 48;
      const theta = rng() * Math.PI * 2;
      const phi = Math.acos(0.06 + rng() * 0.94);
      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.cos(phi);
      positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);

      const c = palette[Math.floor(rng() * palette.length)];
      const brightness = 0.55 + rng() * 0.45;
      colors[i * 3] = c.r * brightness;
      colors[i * 3 + 1] = c.g * brightness;
      colors[i * 3 + 2] = c.b * brightness;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.34,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      sizeAttenuation: true,
    });

    return { starGeometry: geo, starMaterial: mat };
  }, [starCount]);

  useEffect(() => {
    return () => {
      starGeometry.dispose();
      starMaterial.dispose();
    };
  }, [starGeometry, starMaterial]);

  useFrame((state, delta) => {
    if (document.hidden || !starsRef.current) return;
    starsRef.current.rotation.y += delta * 0.005;
    const mat = starsRef.current.material as THREE.PointsMaterial;
    mat.opacity = 0.78 + Math.sin(state.clock.elapsedTime * 0.9) * 0.12;
  });

  return (
    <group>
      <mesh name="sky-dome">
        <sphereGeometry args={[128, 32, 24]} />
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
        {/* Cratered photorealistic lunar disc */}
        <mesh>
          <sphereGeometry args={[moonRadius, 48, 48]} />
          <meshStandardMaterial
            map={moonTexture}
            emissiveMap={moonTexture}
            emissive="#f6ead0"
            emissiveIntensity={0.95}
            roughness={0.95}
            metalness={0}
          />
        </mesh>
        {/* Subtle inner atmospheric halo */}
        <mesh>
          <sphereGeometry args={[moonRadius * 1.28, 32, 32]} />
          <meshBasicMaterial
            color="#f5e1b8"
            transparent
            opacity={0.14}
            side={THREE.BackSide}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
        {/* Wide soft moonlight scattering */}
        <mesh>
          <sphereGeometry args={[moonRadius * 1.85, 24, 24]} />
          <meshBasicMaterial
            color="#9cbbe8"
            transparent
            opacity={0.055}
            side={THREE.BackSide}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      </group>
    </group>
  );
}
