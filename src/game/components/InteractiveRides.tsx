import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { usePlayableGameStore } from '../usePlayableGameStore';
import { WORLD_POSITIONS } from '../worldLayout';

interface InteractiveRidesProps {
  boatPosRef: React.MutableRefObject<{ x: number; z: number; yaw: number }>;
  balloonYRef: React.MutableRefObject<number>;
}

export function InteractiveRides({ boatPosRef, balloonYRef }: InteractiveRidesProps) {
  const mode = usePlayableGameStore((s) => s.mode);
  const interactWithZone = usePlayableGameStore((s) => s.interactWithZone);

  const boatRef = useRef<THREE.Group>(null);
  const boatAngleRef = useRef(0.55);
  const balloonRef = useRef<THREE.Group>(null);
  const flameRef = useRef<THREE.Mesh>(null);
  const flameLightRef = useRef<THREE.PointLight>(null);

  const stripeColors = useMemo(
    () => ['#ef4444', '#facc15', '#3b82f6', '#22c55e', '#a855f7', '#fb923c'],
    []
  );

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;

    // Romantic Boat sailing loop around the cove when boarded
    if (mode === 'boat') {
      boatAngleRef.current += delta * 0.22;
      const r = 19.6;
      const bx = Math.cos(boatAngleRef.current) * r;
      const bz = Math.sin(boatAngleRef.current) * r;
      const nextYaw = -boatAngleRef.current;
      boatPosRef.current = { x: bx, z: bz, yaw: nextYaw };
      if (boatRef.current) {
        boatRef.current.position.set(bx, 0.14 + Math.sin(t * 2.1) * 0.06, bz);
        boatRef.current.rotation.y = nextYaw;
        boatRef.current.rotation.z = Math.sin(t * 1.9) * 0.04;
      }
    } else {
      boatPosRef.current = {
        x: WORLD_POSITIONS.boatRest.x,
        z: WORLD_POSITIONS.boatRest.z,
        yaw: -0.6,
      };
      if (boatRef.current) {
        boatRef.current.position.set(
          WORLD_POSITIONS.boatRest.x,
          0.14 + Math.sin(t * 2.0) * 0.05,
          WORLD_POSITIONS.boatRest.z
        );
        boatRef.current.rotation.y = -0.6;
        boatRef.current.rotation.z = Math.sin(t * 1.7) * 0.035;
      }
    }

    // Hot Air Balloon lifting high above the island when boarded
    const targetY =
      mode === 'balloon' ? 11.2 + Math.sin(t * 0.9) * 0.65 : 1.15 + Math.sin(t * 1.4) * 0.25;
    balloonYRef.current = THREE.MathUtils.lerp(balloonYRef.current, targetY, delta * 1.2);
    if (balloonRef.current) {
      balloonRef.current.position.y = balloonYRef.current;
      balloonRef.current.rotation.y = Math.sin(t * 0.35) * 0.15;
    }

    // Campfire flicker
    if (flameRef.current) {
      const s = 0.92 + Math.sin(t * 12) * 0.14 + Math.cos(t * 19) * 0.08;
      flameRef.current.scale.set(s, s * 1.18, s);
    }
    if (flameLightRef.current) {
      flameLightRef.current.intensity = 12 + Math.sin(t * 13) * 3.5;
    }
  });

  return (
    <group name="interactive-rides">
      {/* Wooden pier / dock leading to the fairy boat */}
      <group position={[13.6, 0.25, 7.2]} rotation={[0, -0.65, 0]}>
        <mesh receiveShadow castShadow>
          <boxGeometry args={[3.6, 0.22, 1.8]} />
          <meshStandardMaterial color="#8d5524" roughness={0.85} />
        </mesh>
        {[-1.5, 1.5].map((x) => (
          <mesh key={x} position={[x, 0.5, 0.78]}>
            <cylinderGeometry args={[0.08, 0.08, 1.2, 6]} />
            <meshStandardMaterial color="#5c3a21" />
          </mesh>
        ))}
      </group>

      {/* Romantic Fairy Boat (matches Screenshot 5) */}
      <group
        ref={boatRef}
        position={[WORLD_POSITIONS.boatRest.x, 0.14, WORLD_POSITIONS.boatRest.z]}
        onClick={(e) => {
          e.stopPropagation();
          interactWithZone('boat');
        }}
        name="romantic-fairy-boat"
      >
        {/* Dark green low-poly hull */}
        <mesh position={[0, 0.22, 0]} scale={[1.15, 0.55, 2.0]} castShadow>
          <cylinderGeometry args={[0.92, 0.58, 0.95, 10]} />
          <meshStandardMaterial color="#0d6e5a" roughness={0.65} flatShading />
        </mesh>
        {/* Wooden bench inside boat */}
        <mesh position={[0, 0.42, 0]}>
          <boxGeometry args={[1.6, 0.1, 0.48]} />
          <meshStandardMaterial color="#e7d2b5" roughness={0.8} />
        </mesh>
        {/* Glowing fairy light orbs along boat rim */}
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 1.02, 0.5, Math.sin(a) * 1.72]}>
              <sphereGeometry args={[0.09, 8, 8]} />
              <meshStandardMaterial
                color="#ffffff"
                emissive="#ffe7b0"
                emissiveIntensity={2.3}
                toneMapped={false}
              />
            </mesh>
          );
        })}
        {/* Dual wooden lantern poles on boat */}
        {[-0.85, 0.85].map((x) => (
          <group key={x} position={[x, 1.15, -1.0]}>
            <mesh>
              <cylinderGeometry args={[0.04, 0.05, 1.8, 6]} />
              <meshStandardMaterial color="#7c4f2b" />
            </mesh>
            <mesh position={[0, 0.95, 0]}>
              <sphereGeometry args={[0.16, 10, 10]} />
              <meshStandardMaterial
                color="#fff8dd"
                emissive="#ffd580"
                emissiveIntensity={2.4}
                toneMapped={false}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* Colorful Hot Air Balloon */}
      <group
        ref={balloonRef}
        position={[WORLD_POSITIONS.balloon.x, 1.15, WORLD_POSITIONS.balloon.z]}
        onClick={(e) => {
          e.stopPropagation();
          interactWithZone('balloon');
        }}
        name="hot-air-balloon"
      >
        {/* Wicker basket */}
        <mesh position={[0, 0.55, 0]} castShadow>
          <boxGeometry args={[1.45, 1.05, 1.45]} />
          <meshStandardMaterial color="#9a6b3e" roughness={0.9} />
        </mesh>
        {/* Ropes */}
        {[
          [-0.6, 1.5, -0.6],
          [0.6, 1.5, -0.6],
          [-0.6, 1.5, 0.6],
          [0.6, 1.5, 0.6],
        ].map(([x, y, z], i) => (
          <mesh key={i} position={[x, y, z]}>
            <cylinderGeometry args={[0.02, 0.02, 1.2, 4]} />
            <meshStandardMaterial color="#5c4033" />
          </mesh>
        ))}
        {/* Colorful balloon envelope */}
        <mesh position={[0, 3.65, 0]} castShadow>
          <sphereGeometry args={[2.25, 12, 12]} />
          <meshStandardMaterial color="#ffffff" roughness={0.55} flatShading />
        </mesh>
        {stripeColors.map((col, idx) => {
          const a = (idx / stripeColors.length) * Math.PI * 2;
          return (
            <mesh
              key={col}
              position={[Math.cos(a) * 0.25, 3.65, Math.sin(a) * 0.25]}
              rotation={[0, a, 0]}
            >
              <sphereGeometry args={[2.28, 8, 10, 0, Math.PI / 3, 0.2, Math.PI - 0.5]} />
              <meshStandardMaterial color={col} roughness={0.55} />
            </mesh>
          );
        })}
      </group>

      {/* Beach Campfire & Wooden Log Benches (matches Screenshot 6) */}
      <group
        position={[WORLD_POSITIONS.campfire.x, 0.36, WORLD_POSITIONS.campfire.z]}
        onClick={(e) => {
          e.stopPropagation();
          interactWithZone('campfire');
        }}
        name="beach-campfire"
      >
        {/* Ring of stones */}
        {Array.from({ length: 10 }, (_, i) => {
          const a = (i / 10) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.85, 0.14, Math.sin(a) * 0.85]} castShadow>
              <dodecahedronGeometry args={[0.24, 0]} />
              <meshStandardMaterial color="#8c92a4" flatShading roughness={0.95} />
            </mesh>
          );
        })}
        {/* Crossed logs */}
        {[0, 0.9, 1.8].map((ry, i) => (
          <mesh key={i} position={[0, 0.22, 0]} rotation={[0.35, ry, Math.PI / 2]}>
            <cylinderGeometry args={[0.08, 0.1, 1.1, 6]} />
            <meshStandardMaterial color="#6b3e26" roughness={0.9} />
          </mesh>
        ))}
        {/* Flickering warm fire */}
        <mesh ref={flameRef} position={[0, 0.62, 0]}>
          <coneGeometry args={[0.42, 1.05, 8]} />
          <meshStandardMaterial
            color="#fff099"
            emissive="#ff7b29"
            emissiveIntensity={2.8}
            transparent
            opacity={0.9}
            toneMapped={false}
          />
        </mesh>
        <pointLight
          ref={flameLightRef}
          position={[0, 1.2, 0]}
          intensity={12}
          distance={10}
          decay={2}
          color="#ff9933"
        />

        {/* ONE big cozy white sofa facing the warm campfire */}
        <group
          position={[WORLD_POSITIONS.sofa.x - WORLD_POSITIONS.campfire.x, 0, WORLD_POSITIONS.sofa.z - WORLD_POSITIONS.campfire.z]}
          rotation={[0, Math.PI * 0.75, 0]}
          name="white-campfire-sofa"
        >
          {/* Wooden feet */}
          {[
            [-1.35, 0.08, 0.45],
            [1.35, 0.08, 0.45],
            [-1.35, 0.08, -0.45],
            [1.35, 0.08, -0.45],
          ].map(([x, y, z], i) => (
            <mesh key={i} position={[x, y, z]}>
              <cylinderGeometry args={[0.06, 0.05, 0.16, 8]} />
              <meshStandardMaterial color="#8d5524" roughness={0.8} />
            </mesh>
          ))}

          {/* Base frame */}
          <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
            <boxGeometry args={[3.1, 0.32, 1.2]} />
            <meshStandardMaterial color="#f5f3ef" roughness={0.78} />
          </mesh>

          {/* Two plush seat cushions */}
          {[-0.68, 0.68].map((x, i) => (
            <mesh key={i} position={[x, 0.52, 0.06]} castShadow receiveShadow>
              <boxGeometry args={[1.32, 0.22, 1.02]} />
              <meshStandardMaterial color="#ffffff" roughness={0.85} />
            </mesh>
          ))}

          {/* High cushioned backrest */}
          <mesh position={[0, 0.96, -0.46]} castShadow receiveShadow>
            <boxGeometry args={[3.1, 0.86, 0.28]} />
            <meshStandardMaterial color="#faf8f5" roughness={0.86} />
          </mesh>

          {/* Curved plush armrests */}
          {[-1.46, 1.46].map((x, i) => (
            <mesh key={i} position={[x, 0.66, 0.02]} castShadow receiveShadow>
              <boxGeometry args={[0.28, 0.62, 1.18]} />
              <meshStandardMaterial color="#ffffff" roughness={0.82} />
            </mesh>
          ))}

          {/* Cute throw pillows (pink & warm gold) */}
          <mesh position={[-1.08, 0.78, -0.22]} rotation={[0.18, 0.35, -0.18]} castShadow>
            <boxGeometry args={[0.42, 0.38, 0.16]} />
            <meshStandardMaterial color="#f9a8d4" roughness={0.9} />
          </mesh>
          <mesh position={[1.08, 0.78, -0.22]} rotation={[0.18, -0.35, 0.18]} castShadow>
            <boxGeometry args={[0.42, 0.38, 0.16]} />
            <meshStandardMaterial color="#fde68a" roughness={0.9} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
