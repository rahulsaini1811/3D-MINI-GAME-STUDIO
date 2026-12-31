import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';

interface CoupleCharactersProps {
  position?: [number, number, number];
  waveTrigger?: number;
  onClick?: () => void;
}

interface CharacterFigureProps {
  position: [number, number, number];
  shirtColor: string;
  hairColor: string;
  tiltZ: number;
  phase: number;
  waveTrigger: number;
}

function CharacterFigure({
  position,
  shirtColor,
  hairColor,
  tiltZ,
  phase,
  waveTrigger,
}: CharacterFigureProps) {
  const headRef = useRef<THREE.Mesh>(null);
  const armRef = useRef<THREE.Mesh>(null);
  const lastTriggerRef = useRef(waveTrigger);
  const waveTimeRef = useRef(0);

  useFrame((state, delta) => {
    if (waveTrigger !== lastTriggerRef.current) {
      lastTriggerRef.current = waveTrigger;
      waveTimeRef.current = 1.6;
    }

    const t = state.clock.elapsedTime + phase;
    if (headRef.current) {
      headRef.current.rotation.z = tiltZ + Math.sin(t * 1.4) * 0.06;
      headRef.current.position.y = 1.02 + Math.sin(t * 2.1) * 0.012;
    }

    if (armRef.current) {
      if (waveTimeRef.current > 0) {
        waveTimeRef.current = Math.max(0, waveTimeRef.current - delta);
        armRef.current.rotation.z = (tiltZ > 0 ? -1 : 1) * (1.8 + Math.sin(t * 14) * 0.45);
      } else {
        armRef.current.rotation.z = (tiltZ > 0 ? -0.35 : 0.35) + Math.sin(t * 1.5) * 0.05;
      }
    }
  });

  return (
    <group position={position}>
      {/* Torso */}
      <mesh position={[0, 0.62, 0]} castShadow>
        <capsuleGeometry args={[0.145, 0.32, 6, 12]} />
        <meshStandardMaterial color={shirtColor} roughness={0.65} />
      </mesh>

      {/* Seated legs */}
      <mesh position={[0, 0.38, 0.16]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <capsuleGeometry args={[0.1, 0.24, 4, 8]} />
        <meshStandardMaterial color="#273248" roughness={0.8} />
      </mesh>

      {/* Animated arm */}
      <mesh ref={armRef} position={[tiltZ > 0 ? -0.18 : 0.18, 0.72, 0.04]} castShadow>
        <capsuleGeometry args={[0.05, 0.28, 4, 8]} />
        <meshStandardMaterial color={shirtColor} roughness={0.65} />
      </mesh>

      {/* Head */}
      <mesh ref={headRef} position={[0, 1.02, 0]} castShadow>
        <sphereGeometry args={[0.16, 16, 16]} />
        <meshStandardMaterial color="#f2cbb2" roughness={0.7} />
        {/* Hair cap */}
        <mesh position={[0, 0.05, -0.02]}>
          <sphereGeometry args={[0.165, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
          <meshStandardMaterial color={hairColor} roughness={0.85} />
        </mesh>
      </mesh>
    </group>
  );
}

export function CoupleCharacters({
  position = [0, 0.62, -0.32],
  waveTrigger = 0,
  onClick,
}: CoupleCharactersProps) {
  const heartRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (!heartRef.current) return;
    const t = state.clock.elapsedTime;
    heartRef.current.position.y = 1.48 + Math.sin(t * 2.2) * 0.09;
    heartRef.current.rotation.y = t * 1.1;
    const s = 0.92 + Math.sin(t * 3.1) * 0.12;
    heartRef.current.scale.set(s, s, s);
  });

  return (
    <group
      position={position}
      name="couple-characters"
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
    >
      <CharacterFigure
        position={[-0.26, 0.05, 0]}
        shirtColor="#3b82f6"
        hairColor="#1f1b1a"
        tiltZ={-0.1}
        phase={0}
        waveTrigger={waveTrigger}
      />
      <CharacterFigure
        position={[0.26, 0.05, 0]}
        shirtColor="#ec4899"
        hairColor="#3c2415"
        tiltZ={0.12}
        phase={1.1}
        waveTrigger={waveTrigger}
      />

      {/* Glowing floating love spark above the couple */}
      <mesh ref={heartRef} position={[0, 1.48, 0]}>
        <octahedronGeometry args={[0.11, 0]} />
        <meshStandardMaterial
          color="#ffd6e7"
          emissive="#ff5c8d"
          emissiveIntensity={2.3}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}
