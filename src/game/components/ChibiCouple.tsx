import { useRef } from 'react';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { usePlayableGameStore } from '../usePlayableGameStore';
import { WORLD_POSITIONS } from '../worldLayout';

interface ChibiAvatarProps {
  variant: 'boy' | 'girl';
  position: [number, number, number];
  rotationY?: number;
  walking: boolean;
  sitting: boolean;
  dancing: boolean;
  label: string;
  showHeartBadge?: boolean;
  speech?: string | null;
}

function ChibiAvatar({
  variant,
  position,
  rotationY = 0,
  walking,
  sitting,
  dancing,
  label,
  showHeartBadge = false,
  speech = null,
}: ChibiAvatarProps) {
  const rootRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Mesh>(null);
  const rightLegRef = useRef<THREE.Mesh>(null);
  const leftArmRef = useRef<THREE.Mesh>(null);
  const rightArmRef = useRef<THREE.Mesh>(null);

  const isGirl = variant === 'girl';
  const coatColor = isGirl ? '#d6bc9f' : '#1b8a5a';
  const scarfColor = isGirl ? '#d94889' : '#dfd3be';
  const hairColor = '#2a1d17';
  const phaseOffset = isGirl ? 0.55 : 0;

  useFrame((state) => {
    const t = state.clock.elapsedTime + phaseOffset;
    if (rootRef.current) {
      if (dancing) {
        rootRef.current.position.y = position[1] + Math.abs(Math.sin(t * 6.5)) * 0.14;
        rootRef.current.rotation.z = Math.sin(t * 6.5) * 0.12;
      } else if (walking && !sitting) {
        rootRef.current.position.y = position[1] + Math.abs(Math.sin(t * 9.5)) * 0.08;
        rootRef.current.rotation.z = Math.sin(t * 9.5) * 0.04;
      } else {
        rootRef.current.position.y = position[1] + (sitting ? -0.14 : Math.sin(t * 2.2) * 0.018);
        rootRef.current.rotation.z = 0;
      }
    }

    const legSwing = walking && !sitting ? Math.sin(t * 9.5) * 0.55 : 0;
    if (leftLegRef.current && rightLegRef.current) {
      leftLegRef.current.rotation.x = sitting ? -1.35 : legSwing;
      rightLegRef.current.rotation.x = sitting ? -1.35 : -legSwing;
    }

    if (leftArmRef.current && rightArmRef.current) {
      if (dancing) {
        leftArmRef.current.rotation.z = 1.9 + Math.sin(t * 7) * 0.4;
        rightArmRef.current.rotation.z = -1.9 - Math.sin(t * 7) * 0.4;
      } else if (walking && !sitting) {
        leftArmRef.current.rotation.x = -legSwing * 0.7;
        rightArmRef.current.rotation.x = legSwing * 0.7;
        leftArmRef.current.rotation.z = 0.15;
        rightArmRef.current.rotation.z = -0.15;
      } else {
        leftArmRef.current.rotation.x = 0;
        rightArmRef.current.rotation.x = 0;
        leftArmRef.current.rotation.z = 0.22 + Math.sin(t * 2.4) * 0.05;
        rightArmRef.current.rotation.z = -0.22 - Math.sin(t * 2.4) * 0.05;
      }
    }
  });

  return (
    <group ref={rootRef} position={position} rotation={[0, rotationY, 0]}>
      {/* Boots & legs */}
      <mesh ref={leftLegRef} position={[-0.1, 0.22, 0]} castShadow>
        <capsuleGeometry args={[0.072, 0.16, 4, 8]} />
        <meshStandardMaterial color="#1f2430" roughness={0.85} />
        <mesh position={[0, -0.13, 0.04]} castShadow>
          <boxGeometry args={[0.14, 0.1, 0.18]} />
          <meshStandardMaterial color="#4a2511" roughness={0.8} />
        </mesh>
      </mesh>
      <mesh ref={rightLegRef} position={[0.1, 0.22, 0]} castShadow>
        <capsuleGeometry args={[0.072, 0.16, 4, 8]} />
        <meshStandardMaterial color="#1f2430" roughness={0.85} />
        <mesh position={[0, -0.13, 0.04]} castShadow>
          <boxGeometry args={[0.14, 0.1, 0.18]} />
          <meshStandardMaterial color="#4a2511" roughness={0.8} />
        </mesh>
      </mesh>

      {/* Cozy hoodie / coat torso */}
      <mesh position={[0, 0.52, 0]} castShadow>
        <capsuleGeometry args={[0.2, 0.26, 6, 12]} />
        <meshStandardMaterial color={coatColor} roughness={0.78} />
      </mesh>
      {/* Coat flared hem / boy hoodie fold */}
      <mesh position={[0, 0.36, 0]} castShadow>
        <cylinderGeometry args={[0.21, isGirl ? 0.27 : 0.22, 0.2, 12]} />
        <meshStandardMaterial color={coatColor} roughness={0.82} />
      </mesh>

      {/* Boy hood bump on back */}
      {!isGirl && (
        <mesh position={[0, 0.68, -0.18]} castShadow>
          <sphereGeometry args={[0.17, 12, 10]} />
          <meshStandardMaterial color="#146c47" roughness={0.85} />
        </mesh>
      )}

      {/* Scarf */}
      <mesh position={[0, 0.72, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.16, 0.065, 8, 18]} />
        <meshStandardMaterial color={scarfColor} roughness={0.9} />
      </mesh>

      {/* Arms */}
      <mesh ref={leftArmRef} position={[-0.25, 0.56, 0]} castShadow>
        <capsuleGeometry args={[0.065, 0.22, 4, 8]} />
        <meshStandardMaterial color={coatColor} roughness={0.78} />
        <mesh position={[0, -0.15, 0]}>
          <sphereGeometry args={[0.062, 8, 8]} />
          <meshStandardMaterial color="#f6d5be" roughness={0.7} />
        </mesh>
      </mesh>
      <mesh ref={rightArmRef} position={[0.25, 0.56, 0]} castShadow>
        <capsuleGeometry args={[0.065, 0.22, 4, 8]} />
        <meshStandardMaterial color={coatColor} roughness={0.78} />
        <mesh position={[0, -0.15, 0]}>
          <sphereGeometry args={[0.062, 8, 8]} />
          <meshStandardMaterial color="#f6d5be" roughness={0.7} />
        </mesh>
      </mesh>

      {/* Cute oversized Chibi Head */}
      <group position={[0, 1.04, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[0.28, 20, 18]} />
          <meshStandardMaterial color="#f8d8c1" roughness={0.68} />
        </mesh>

        {/* Rosy cheeks */}
        <mesh position={[-0.14, -0.05, 0.23]}>
          <sphereGeometry args={[0.045, 8, 8]} />
          <meshBasicMaterial color="#ff99b8" transparent opacity={0.55} />
        </mesh>
        <mesh position={[0.14, -0.05, 0.23]}>
          <sphereGeometry args={[0.045, 8, 8]} />
          <meshBasicMaterial color="#ff99b8" transparent opacity={0.55} />
        </mesh>

        {/* Big expressive eyes */}
        <mesh position={[-0.095, 0.0, 0.245]}>
          <sphereGeometry args={[0.046, 10, 10]} />
          <meshStandardMaterial color="#1f1410" roughness={0.25} />
        </mesh>
        <mesh position={[-0.08, 0.02, 0.285]}>
          <sphereGeometry args={[0.015, 6, 6]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
        <mesh position={[0.095, 0.0, 0.245]}>
          <sphereGeometry args={[0.046, 10, 10]} />
          <meshStandardMaterial color="#1f1410" roughness={0.25} />
        </mesh>
        <mesh position={[0.11, 0.02, 0.285]}>
          <sphereGeometry args={[0.015, 6, 6]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>

        {/* Hair */}
        {isGirl ? (
          <>
            {/* Long wavy dark brown hair */}
            <mesh position={[0, 0.06, -0.06]} castShadow>
              <sphereGeometry args={[0.3, 18, 14]} />
              <meshStandardMaterial color={hairColor} roughness={0.85} />
            </mesh>
            <mesh position={[0, -0.18, -0.16]} castShadow>
              <cylinderGeometry args={[0.24, 0.3, 0.44, 12]} />
              <meshStandardMaterial color={hairColor} roughness={0.85} />
            </mesh>
            {/* Front bangs */}
            <mesh position={[-0.12, 0.14, 0.2]}>
              <sphereGeometry args={[0.11, 10, 8]} />
              <meshStandardMaterial color={hairColor} roughness={0.85} />
            </mesh>
            <mesh position={[0.12, 0.14, 0.2]}>
              <sphereGeometry args={[0.11, 10, 8]} />
              <meshStandardMaterial color={hairColor} roughness={0.85} />
            </mesh>
            {/* Iconic pink knitted beanie with pom-pom */}
            <mesh position={[0, 0.16, -0.01]} castShadow>
              <sphereGeometry args={[0.305, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
              <meshStandardMaterial color="#d84f8e" roughness={0.92} />
            </mesh>
            <mesh position={[0, 0.14, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.28, 0.055, 8, 24]} />
              <meshStandardMaterial color="#ec69a5" roughness={0.92} />
            </mesh>
            <mesh position={[0, 0.47, -0.03]} castShadow>
              <sphereGeometry args={[0.095, 12, 12]} />
              <meshStandardMaterial color="#d84f8e" roughness={0.95} />
            </mesh>
          </>
        ) : (
          <>
            {/* Fluffy dark messy hair for Rahul */}
            <mesh position={[0, 0.1, -0.04]} castShadow>
              <sphereGeometry args={[0.3, 18, 14]} />
              <meshStandardMaterial color={hairColor} roughness={0.85} />
            </mesh>
            {[
              [-0.14, 0.28, 0.12, 0.12],
              [0.02, 0.31, 0.1, 0.13],
              [0.16, 0.26, 0.11, 0.11],
              [-0.18, 0.14, 0.18, 0.1],
              [0.18, 0.14, 0.18, 0.1],
              [0, 0.24, -0.18, 0.15],
            ].map(([x, y, z, r], i) => (
              <mesh key={i} position={[x, y, z]} castShadow>
                <sphereGeometry args={[r, 10, 10]} />
                <meshStandardMaterial color={hairColor} roughness={0.85} />
              </mesh>
            ))}
          </>
        )}
      </group>

      {/* Floating screen-space name tag (never scales oversized up close) */}
      <Html position={[0, 1.86, 0]} center zIndexRange={[10, 0]}>
        <div className="pointer-events-none select-none flex flex-col items-center gap-1">
          {speech && (
            <div className="px-2.5 py-1 rounded-xl bg-white/95 text-slate-900 text-[10px] sm:text-[11px] font-semibold shadow-lg whitespace-nowrap border border-pink-200 flex items-center gap-1">
              <span>{speech}</span>
            </div>
          )}
          <div
            className={`px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold tracking-wide shadow-md whitespace-nowrap border ${
              showHeartBadge
                ? 'bg-pink-500/85 text-white border-pink-200/80'
                : 'bg-slate-900/75 text-white border-white/30'
            }`}
          >
            {label}
          </div>
        </div>
      </Html>
    </group>
  );
}

interface ChibiCoupleProps {
  boatPosRef: React.MutableRefObject<{ x: number; z: number; yaw: number }>;
  balloonYRef: React.MutableRefObject<number>;
}

export function ChibiCouple({ boatPosRef, balloonYRef }: ChibiCoupleProps) {
  const groupRef = useRef<THREE.Group>(null);
  const sparklerRef = useRef<THREE.Mesh>(null);

  const boyName = usePlayableGameStore((s) => s.boyName);
  const girlName = usePlayableGameStore((s) => s.girlName);
  const girlNickname = usePlayableGameStore((s) => s.girlNickname);
  const showNicknamePrimary = usePlayableGameStore((s) => s.showNicknamePrimary);

  const mode = usePlayableGameStore((s) => s.mode);
  const isMoving = usePlayableGameStore((s) => s.isMoving);
  const holdingHands = usePlayableGameStore((s) => s.holdingHands);
  const dancing = usePlayableGameStore((s) => s.dancing);
  const speechBubble = usePlayableGameStore((s) => s.speechBubble);
  const speechSpeaker = usePlayableGameStore((s) => s.speechSpeaker);
  const sparklerActive = usePlayableGameStore((s) => s.sparklerActive);

  const girlLabel = showNicknamePrimary
    ? `${girlNickname} (${girlName})`
    : `${girlName} (${girlNickname})`;

  useFrame((state) => {
    if (!groupRef.current) return;
    const store = usePlayableGameStore.getState();
    const [px, pz] = store.playerPos;

    if (mode === 'boat') {
      groupRef.current.position.set(boatPosRef.current.x, 0.56, boatPosRef.current.z);
      groupRef.current.rotation.y = boatPosRef.current.yaw;
    } else if (mode === 'balloon') {
      groupRef.current.position.set(
        WORLD_POSITIONS.balloon.x,
        balloonYRef.current + 0.35,
        WORLD_POSITIONS.balloon.z
      );
      groupRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.25) * 0.25;
    } else if (mode === 'campfire') {
      groupRef.current.position.set(
        WORLD_POSITIONS.sofa.x,
        0.74,
        WORLD_POSITIONS.sofa.z
      );
      groupRef.current.rotation.y = Math.PI * 0.75;
    } else {
      groupRef.current.position.set(px, 0.42, pz);
      groupRef.current.rotation.y = store.playerYaw;
    }

    if (sparklerRef.current) {
      const s = 0.85 + Math.sin(state.clock.elapsedTime * 28) * 0.32;
      sparklerRef.current.scale.set(s, s, s);
    }
  });

  const sitting = mode === 'boat' || mode === 'campfire';
  const facingEachOther = mode === 'celebrate' || (!isMoving && mode === 'walk' && !holdingHands);

  return (
    <group ref={groupRef} name="rahul-muskan-couple">
      <ChibiAvatar
        variant="boy"
        position={[-0.36, 0, 0]}
        rotationY={facingEachOther ? Math.PI * 0.45 : 0}
        walking={isMoving && mode === 'walk'}
        sitting={sitting}
        dancing={dancing}
        label={boyName}
        speech={speechSpeaker === 'boy' ? speechBubble : null}
      />
      <ChibiAvatar
        variant="girl"
        position={[0.36, 0, 0]}
        rotationY={facingEachOther ? -Math.PI * 0.45 : 0}
        walking={isMoving && mode === 'walk'}
        sitting={sitting}
        dancing={dancing}
        label={girlLabel}
        showHeartBadge
        speech={speechSpeaker === 'girl' ? speechBubble : null}
      />

      {/* Tiny glowing heart between their joined hands when holding hands on the sofa / walking */}
      {(holdingHands || mode === 'campfire') && mode !== 'balloon' && (
        <mesh position={[0, mode === 'campfire' ? 0.56 : 0.68, mode === 'campfire' ? 0.14 : 0.06]}>
          <octahedronGeometry args={[0.075, 0]} />
          <meshStandardMaterial
            color="#ffd6e7"
            emissive="#ff4d88"
            emissiveIntensity={2.6}
            toneMapped={false}
          />
        </mesh>
      )}

      {/* Glowing sparkler held between Rahul & Muskan */}
      {sparklerActive && mode === 'walk' && (
        <group position={[0, 0.75, 0.14]}>
          <mesh rotation={[0.22, 0, 0]}>
            <cylinderGeometry args={[0.01, 0.01, 0.45, 6]} />
            <meshStandardMaterial color="#b0b7c3" metalness={0.8} roughness={0.2} />
          </mesh>
          <mesh ref={sparklerRef} position={[0, 0.24, 0.04]}>
            <octahedronGeometry args={[0.095, 0]} />
            <meshStandardMaterial
              color="#ffffff"
              emissive="#ffe79e"
              emissiveIntensity={3.4}
              toneMapped={false}
            />
          </mesh>
          <pointLight
            position={[0, 0.26, 0.05]}
            intensity={4.5}
            distance={3.8}
            decay={2}
            color="#ffe599"
          />
        </group>
      )}
    </group>
  );
}
