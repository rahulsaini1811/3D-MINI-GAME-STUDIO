import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createSeededRandom } from '@/utils/device';

interface AmbientParticlesProps {
  count?: number;
  color?: string;
  radius?: number;
  height?: number;
}

export function AmbientParticles({
  count = 65,
  color = '#ffe599',
  radius = 4.2,
  height = 3.6,
}: AmbientParticlesProps) {
  const pointsRef = useRef<THREE.Points>(null);

  const { geometry, seeds } = useMemo(() => {
    const rng = createSeededRandom(4207);
    const positions = new Float32Array(count * 3);
    const seedArr = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      const angle = rng() * Math.PI * 2;
      const dist = 0.6 + rng() * radius;
      positions[i * 3] = Math.cos(angle) * dist;
      positions[i * 3 + 1] = 0.6 + rng() * height;
      positions[i * 3 + 2] = Math.sin(angle) * dist;

      seedArr[i * 3] = rng() * Math.PI * 2;
      seedArr[i * 3 + 1] = 0.4 + rng() * 0.9;
      seedArr[i * 3 + 2] = 0.25 + rng() * 0.6;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return { geometry: geo, seeds: seedArr };
  }, [count, radius, height]);

  useFrame((state) => {
    if (document.hidden || !pointsRef.current) return;
    const pos = pointsRef.current.geometry.attributes.position as THREE.BufferAttribute;
    const arr = pos.array as Float32Array;
    const t = state.clock.elapsedTime;

    for (let i = 0; i < count; i++) {
      const phase = seeds[i * 3];
      const speed = seeds[i * 3 + 1];
      const drift = seeds[i * 3 + 2];
      arr[i * 3 + 1] += Math.sin(t * speed + phase) * 0.0022;
      arr[i * 3] += Math.cos(t * drift + phase) * 0.0018;
      if (arr[i * 3 + 1] > height + 1.0) arr[i * 3 + 1] = 0.7;
      if (arr[i * 3 + 1] < 0.5) arr[i * 3 + 1] = height;
    }
    pos.needsUpdate = true;
  });

  return (
    <points ref={pointsRef} geometry={geometry} name="ambient-fireflies">
      <pointsMaterial
        color={color}
        size={0.14}
        transparent
        opacity={0.85}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}
