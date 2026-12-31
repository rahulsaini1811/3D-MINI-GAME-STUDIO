import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createClockFaceTexture, createDiscoMosaicTexture } from '../memoryTextures';
import { usePlayableGameStore } from '../usePlayableGameStore';
import { WORLD_POSITIONS } from '../worldLayout';

export function ClockTowerPlaza() {
  const globeRef = useRef<THREE.Mesh>(null);
  const minuteHandRef = useRef<THREE.Mesh>(null);
  const hourHandRef = useRef<THREE.Mesh>(null);
  const interactWithZone = usePlayableGameStore((s) => s.interactWithZone);

  const clockTexture = useMemo(() => createClockFaceTexture(), []);
  const mosaicTexture = useMemo(() => createDiscoMosaicTexture(), []);

  useEffect(() => {
    return () => {
      clockTexture.dispose();
      mosaicTexture.dispose();
    };
  }, [clockTexture, mosaicTexture]);

  useFrame((state, delta) => {
    if (globeRef.current) {
      globeRef.current.rotation.y += delta * 0.28;
    }
    const t = state.clock.elapsedTime;
    if (minuteHandRef.current) {
      minuteHandRef.current.rotation.z = -t * 0.08;
    }
    if (hourHandRef.current) {
      hourHandRef.current.rotation.z = -t * 0.012;
    }
  });

  const { x: tx, z: tz } = WORLD_POSITIONS.clockTower;

  return (
    <group name="clock-tower-plaza">
      {/* Circular mosaic plaza around the clock tower */}
      <group position={[WORLD_POSITIONS.plazaCenter.x, 0.36, WORLD_POSITIONS.plazaCenter.z]}>
        <mesh receiveShadow>
          <cylinderGeometry args={[4.8, 5.0, 0.14, 36]} />
          <meshStandardMaterial color="#e7e5e4" roughness={0.85} />
        </mesh>
        {Array.from({ length: 24 }, (_, i) => {
          const angle = (i / 24) * Math.PI * 2;
          return (
            <mesh
              key={i}
              position={[Math.cos(angle) * 4.2, 0.08, Math.sin(angle) * 4.2]}
              rotation={[0, -angle, 0]}
              receiveShadow
            >
              <boxGeometry args={[0.7, 0.04, 0.6]} />
              <meshStandardMaterial color={i % 2 === 0 ? '#2b8a9e' : '#f1ece2'} roughness={0.8} />
            </mesh>
          );
        })}
      </group>

      {/* Main Clock Tower */}
      <group
        position={[tx, 0.42, tz]}
        onClick={(e) => {
          e.stopPropagation();
          interactWithZone('clockTower');
        }}
      >
        {/* Stepped octagonal stone base */}
        <mesh position={[0, 0.2, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[2.1, 2.5, 0.4, 8]} />
          <meshStandardMaterial color="#d6d3d1" roughness={0.9} />
        </mesh>

        {/* Cream lower tower body */}
        <mesh position={[0, 1.9, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[1.28, 1.52, 3.0, 4]} />
          <meshStandardMaterial color="#f5f0e6" roughness={0.82} />
        </mesh>
        {/* Rotate square tower flat-front */}
        <group rotation={[0, Math.PI / 4, 0]}>
          <mesh position={[0, 1.9, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.0, 3.0, 2.0]} />
            <meshStandardMaterial color="#f5f0e6" roughness={0.82} />
          </mesh>
        </group>

        {/* Wooden arched entrance door */}
        <mesh position={[0, 1.05, 1.04]}>
          <boxGeometry args={[0.88, 1.45, 0.12]} />
          <meshStandardMaterial color="#5b341e" roughness={0.78} />
        </mesh>
        <mesh position={[0, 1.75, 1.04]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.44, 0.44, 0.12, 16]} />
          <meshStandardMaterial color="#5b341e" roughness={0.78} />
        </mesh>
        <mesh position={[0.28, 1.05, 1.12]}>
          <sphereGeometry args={[0.06, 8, 8]} />
          <meshStandardMaterial color="#fbbf24" metalness={0.85} roughness={0.2} />
        </mesh>

        {/* Golden trim cornice */}
        <mesh position={[0, 3.46, 0]} castShadow>
          <boxGeometry args={[2.5, 0.24, 2.5]} />
          <meshStandardMaterial color="#e0b94b" roughness={0.45} metalness={0.4} />
        </mesh>

        {/* Upper Clock Housing */}
        <mesh position={[0, 4.7, 0]} castShadow>
          <boxGeometry args={[2.45, 2.35, 2.45]} />
          <meshStandardMaterial color="#f8f4ea" roughness={0.78} />
        </mesh>

        {/* Front Clock Face + animated hands */}
        <group position={[0, 4.75, 1.24]}>
          <mesh>
            <torusGeometry args={[0.92, 0.1, 10, 32]} />
            <meshStandardMaterial color="#d4a537" metalness={0.65} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0, 0.01]}>
            <circleGeometry args={[0.88, 32]} />
            <meshStandardMaterial map={clockTexture} emissive="#fff3cc" emissiveIntensity={0.28} />
          </mesh>
          <mesh ref={hourHandRef} position={[0, 0.16, 0.03]}>
            <boxGeometry args={[0.07, 0.42, 0.02]} />
            <meshStandardMaterial color="#1e293b" />
          </mesh>
          <mesh ref={minuteHandRef} position={[0, 0.24, 0.04]}>
            <boxGeometry args={[0.05, 0.62, 0.02]} />
            <meshStandardMaterial color="#dc2626" />
          </mesh>
        </group>

        {/* Back clock face */}
        <group position={[0, 4.75, -1.24]} rotation={[0, Math.PI, 0]}>
          <mesh>
            <circleGeometry args={[0.88, 32]} />
            <meshStandardMaterial map={clockTexture} emissive="#fff3cc" emissiveIntensity={0.25} />
          </mesh>
        </group>

        {/* Green pyramidal roof */}
        <mesh position={[0, 6.02, 0]} castShadow>
          <boxGeometry args={[2.75, 0.22, 2.75]} />
          <meshStandardMaterial color="#d4a537" metalness={0.5} roughness={0.38} />
        </mesh>
        <mesh position={[0, 6.95, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[1.95, 1.7, 4]} />
          <meshStandardMaterial color="#0f766e" roughness={0.68} />
        </mesh>

        {/* Tall flagpole & rotating glowing Memory Disco Globe */}
        <mesh position={[0, 9.6, 0]}>
          <cylinderGeometry args={[0.06, 0.08, 4.2, 8]} />
          <meshStandardMaterial color="#e0b94b" metalness={0.75} roughness={0.3} />
        </mesh>
        <mesh ref={globeRef} position={[0, 12.15, 0]}>
          <sphereGeometry args={[1.75, 20, 14]} />
          <meshStandardMaterial
            map={mosaicTexture}
            emissive="#ffe7c2"
            emissiveIntensity={0.55}
            roughness={0.25}
            metalness={0.35}
          />
        </mesh>
      </group>
    </group>
  );
}
