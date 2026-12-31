import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';

interface PalmTreeProps {
  position: [number, number, number];
  scale?: number;
  rotationY?: number;
}

function PalmTree({ position, scale = 1, rotationY = 0 }: PalmTreeProps) {
  const crownRef = useRef<THREE.Group>(null);
  const offset = useMemo(() => position[0] * 1.3 + position[2] * 0.7, [position]);

  useFrame((state) => {
    if (!crownRef.current) return;
    crownRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.9 + offset) * 0.055;
    crownRef.current.rotation.x = Math.cos(state.clock.elapsedTime * 0.7 + offset) * 0.035;
  });

  return (
    <group position={position} scale={scale} rotation={[0, rotationY, 0]}>
      {/* Slightly curved segmented trunk */}
      <mesh position={[0, 0.7, 0]} rotation={[0.04, 0, -0.06]} castShadow>
        <cylinderGeometry args={[0.12, 0.2, 1.5, 6]} />
        <meshStandardMaterial color="#6f4e37" roughness={0.95} flatShading />
      </mesh>
      <mesh position={[0.1, 1.85, 0.04]} rotation={[0.06, 0, -0.14]} castShadow>
        <cylinderGeometry args={[0.09, 0.12, 1.2, 6]} />
        <meshStandardMaterial color="#7d5a41" roughness={0.95} flatShading />
      </mesh>

      <group ref={crownRef} position={[0.22, 2.4, 0.08]}>
        {[0, 1, 2, 3, 4].map((idx) => (
          <mesh
            key={idx}
            rotation={[0.45, (idx * Math.PI * 2) / 5, 0]}
            position={[
              Math.sin((idx * Math.PI * 2) / 5) * 0.65,
              -0.08,
              Math.cos((idx * Math.PI * 2) / 5) * 0.65,
            ]}
            scale={[0.42, 0.08, 1.15]}
            castShadow
          >
            <coneGeometry args={[0.7, 1.4, 5]} />
            <meshStandardMaterial color={idx % 2 === 0 ? '#2b9348' : '#55a630'} flatShading />
          </mesh>
        ))}
      </group>
    </group>
  );
}

interface FlowerClusterProps {
  position: [number, number, number];
  petalColor: string;
}

function FlowerCluster({ position, petalColor }: FlowerClusterProps) {
  return (
    <group position={position}>
      <mesh position={[0, 0.14, 0]} castShadow>
        <dodecahedronGeometry args={[0.24, 0]} />
        <meshStandardMaterial color="#2a6f4e" flatShading roughness={0.9} />
      </mesh>
      {[
        [-0.12, 0.28, 0.08],
        [0.14, 0.3, -0.04],
        [0.0, 0.34, 0.12],
      ].map(([x, y, z], idx) => (
        <mesh key={idx} position={[x, y, z]}>
          <sphereGeometry args={[0.075, 6, 6]} />
          <meshStandardMaterial
            color={petalColor}
            emissive={petalColor}
            emissiveIntensity={0.35}
            roughness={0.5}
          />
        </mesh>
      ))}
    </group>
  );
}

export function TreesAndFlowers() {
  return (
    <group name="trees-and-flowers">
      <PalmTree position={[-2.5, 0.45, -1.25]} scale={1.08} rotationY={0.4} />
      <PalmTree position={[2.6, 0.45, -1.35]} scale={0.95} rotationY={-0.9} />
      <PalmTree position={[-1.4, 0.48, -2.5]} scale={0.82} rotationY={1.7} />

      <FlowerCluster position={[-1.95, 0.45, 0.15]} petalColor="#ff8fab" />
      <FlowerCluster position={[1.95, 0.45, 0.15]} petalColor="#ffc6ff" />
      <FlowerCluster position={[-1.25, 0.56, -1.75]} petalColor="#ffd166" />
      <FlowerCluster position={[1.25, 0.56, -1.75]} petalColor="#ff9ebb" />
      <FlowerCluster position={[2.1, 0.45, 1.45]} petalColor="#a0c4ff" />
      <FlowerCluster position={[-2.15, 0.45, 1.35]} petalColor="#ffb703" />
    </group>
  );
}
