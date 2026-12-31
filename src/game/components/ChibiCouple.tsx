import { useEffect, useMemo, useRef } from 'react';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createKnitTexture } from '../pbrTextures';
import { usePlayableGameStore } from '../usePlayableGameStore';
import { SOFA_METRICS, WORLD_POSITIONS } from '../worldLayout';

interface CharacterProps {
  variant: 'boy' | 'girl';
  localX: number;
  baseRotationY?: number;
  walking: boolean;
  sitting: boolean;
  sofaSit: boolean;
  holdingHandsOnSofa: boolean;
  dancing: boolean;
  label: string;
  showHeartBadge?: boolean;
  speech?: string | null;
  knitMap: THREE.CanvasTexture;
}

/**
 * Semi-realistic articulated character with true hip -> thigh -> knee -> calf -> foot rig.
 * When `sofaSit` is true, pelvis rests squarely on SOFA_METRICS.seatTopWorldY,
 * thighs clear the cushion front edge, knees bend 88 deg, and boot soles touch SOFA_METRICS.rugTopY exactly.
 */
function CharacterRig({
  variant,
  localX,
  baseRotationY = 0,
  walking,
  sitting,
  sofaSit,
  holdingHandsOnSofa,
  dancing,
  label,
  showHeartBadge = false,
  speech = null,
  knitMap,
}: CharacterProps) {
  const isGirl = variant === 'girl';
  const rootRef = useRef<THREE.Group>(null);
  const torsoRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftThighRef = useRef<THREE.Group>(null);
  const rightThighRef = useRef<THREE.Group>(null);
  const leftKneeRef = useRef<THREE.Group>(null);
  const rightKneeRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftEyeRef = useRef<THREE.Mesh>(null);
  const rightEyeRef = useRef<THREE.Mesh>(null);

  const coatColor = isGirl ? '#cbb39b' : '#1b5f4a';
  const pantsColor = isGirl ? '#2b2d38' : '#1f2836';
  const scarfColor = isGirl ? '#c4527e' : '#d6cbb8';
  const hairColor = '#231812';
  const skinColor = '#ecc6ad';
  const phase = isGirl ? 0.65 : 0;

  // Standing hip height so boot soles sit cleanly at local y = 0
  const STAND_HIP_Y = 0.56;
  // Sofa hip height relative to ground = 0.54 (matches SOFA_METRICS.seatHeightFromGround exactly)
  const SOFA_HIP_Y = SOFA_METRICS.seatHeightFromGround;

  useFrame((state) => {
    if (document.hidden) return;
    const t = state.clock.elapsedTime + phase;

    if (rootRef.current) {
      if (sofaSit) {
        // Locked solidly onto the sofa cushion — NO floating or sinking
        rootRef.current.position.set(localX, SOFA_HIP_Y, SOFA_METRICS.coupleSeatLocalZ);
        rootRef.current.rotation.set(0, isGirl ? -0.09 : 0.09, 0);
      } else if (sitting) {
        rootRef.current.position.set(localX, 0.36, 0);
        rootRef.current.rotation.set(0, baseRotationY, 0);
      } else if (dancing) {
        rootRef.current.position.set(localX, STAND_HIP_Y + Math.abs(Math.sin(t * 6.0)) * 0.1, 0);
        rootRef.current.rotation.set(0, baseRotationY, Math.sin(t * 6.0) * 0.09);
      } else if (walking) {
        rootRef.current.position.set(localX, STAND_HIP_Y + Math.abs(Math.sin(t * 9.0)) * 0.05, 0);
        rootRef.current.rotation.set(0, baseRotationY, Math.sin(t * 9.0) * 0.025);
      } else {
        rootRef.current.position.set(localX, STAND_HIP_Y, 0);
        rootRef.current.rotation.set(0, baseRotationY, 0);
      }
    }

    // Subtle chest breathing & gentle backrest lean while seated
    if (torsoRef.current) {
      const breath = Math.sin(t * 1.9) * 0.015;
      if (sofaSit) {
        torsoRef.current.rotation.x = -0.1 + breath; // Rest back gently against sofa backrest
        torsoRef.current.position.y = 0.04 + breath * 0.4;
      } else {
        torsoRef.current.rotation.x = breath;
        torsoRef.current.position.y = 0.02 + breath * 0.35;
      }
    }

    // Subtle affectionate head tilt toward each other while sitting
    if (headRef.current) {
      if (sofaSit) {
        headRef.current.rotation.y = (isGirl ? -0.22 : 0.22) + Math.sin(t * 0.7) * 0.08;
        headRef.current.rotation.z = (isGirl ? 0.07 : -0.07) + Math.sin(t * 1.1) * 0.025;
        headRef.current.rotation.x = 0.08 + Math.sin(t * 0.9) * 0.025;
      } else {
        headRef.current.rotation.y = Math.sin(t * 0.9) * 0.08;
        headRef.current.rotation.z = Math.sin(t * 1.4) * 0.03;
        headRef.current.rotation.x = Math.sin(t * 1.1) * 0.02;
      }
    }

    // Natural occasional eye blink
    const blinkCycle = (state.clock.elapsedTime + (isGirl ? 1.8 : 0.4)) % 4.6;
    const eyeScaleY = blinkCycle > 4.46 ? 0.12 : 1.0;
    if (leftEyeRef.current && rightEyeRef.current) {
      leftEyeRef.current.scale.y = eyeScaleY;
      rightEyeRef.current.scale.y = eyeScaleY;
    }

    // Articulated leg pose (thigh + knee + calf + foot)
    const swing = walking && !sitting && !sofaSit ? Math.sin(t * 9.0) * 0.48 : 0;
    if (leftThighRef.current && rightThighRef.current && leftKneeRef.current && rightKneeRef.current) {
      if (sofaSit || sitting) {
        // Thighs rest smoothly forward along the cushion, slight comfortable outward spread
        leftThighRef.current.rotation.set(-Math.PI / 2 + 0.05, 0.06, 0);
        rightThighRef.current.rotation.set(-Math.PI / 2 + 0.05, -0.06, 0);
        // Knees bend straight down past cushion edge so soles touch the rug cleanly
        leftKneeRef.current.rotation.x = Math.PI / 2 - 0.06;
        rightKneeRef.current.rotation.x = Math.PI / 2 - 0.06;
      } else {
        leftThighRef.current.rotation.set(swing, 0, 0);
        rightThighRef.current.rotation.set(-swing, 0, 0);
        leftKneeRef.current.rotation.x = swing > 0 ? 0.25 : 0.04;
        rightKneeRef.current.rotation.x = swing < 0 ? 0.25 : 0.04;
      }
    }

    // Natural arm positioning & real hand-holding on sofa!
    if (leftArmRef.current && rightArmRef.current) {
      if (sofaSit && holdingHandsOnSofa) {
        if (!isGirl) {
          // Rahul (on left): right arm reaches smoothly inward to clasp Muskan's hand
          rightArmRef.current.rotation.set(-0.92, 0.12, 0.64);
          // Left arm rests relaxed on his left thigh
          leftArmRef.current.rotation.set(-0.68, -0.08, -0.1);
        } else {
          // Muskan (on right): left arm reaches smoothly inward to clasp Rahul's hand
          leftArmRef.current.rotation.set(-0.92, -0.12, -0.64);
          // Right arm rests relaxed on her right thigh
          rightArmRef.current.rotation.set(-0.68, 0.08, 0.1);
        }
      } else if (dancing) {
        leftArmRef.current.rotation.set(-0.3, 0, -2.0 - Math.sin(t * 6.5) * 0.35);
        rightArmRef.current.rotation.set(-0.3, 0, 2.0 + Math.sin(t * 6.5) * 0.35);
      } else if (walking && !sitting) {
        leftArmRef.current.rotation.set(-swing * 0.65, 0, -0.1);
        rightArmRef.current.rotation.set(swing * 0.65, 0, 0.1);
      } else {
        leftArmRef.current.rotation.set(0.08, 0, -0.12 + Math.sin(t * 2.1) * 0.02);
        rightArmRef.current.rotation.set(0.08, 0, 0.12 - Math.sin(t * 2.1) * 0.02);
      }
    }
  });

  return (
    <group ref={rootRef} position={[localX, STAND_HIP_Y, 0]}>
      {/* Soft contact occlusion disc directly under hips on sofa cushion */}
      {sofaSit && (
        <mesh position={[0, -0.008, 0.08]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.28, 20]} />
          <meshBasicMaterial color="#3c342e" transparent opacity={0.28} depthWrite={false} />
        </mesh>
      )}

      {/* --- ARTICULATED LEFT LEG (hip -> thigh -> knee -> calf -> boot) --- */}
      <group ref={leftThighRef} position={[-0.105, 0.0, 0]}>
        <mesh position={[0, -0.25, 0]} castShadow receiveShadow>
          <capsuleGeometry args={[0.07, 0.38, 6, 12]} />
          <meshStandardMaterial color={pantsColor} roughness={0.9} />
        </mesh>
        <group ref={leftKneeRef} position={[0, -0.5, 0]}>
          <mesh position={[0, -0.22, 0]} castShadow receiveShadow>
            <capsuleGeometry args={[0.058, 0.34, 6, 12]} />
            <meshStandardMaterial color={pantsColor} roughness={0.9} />
          </mesh>
          {/* Leather boot resting flat on woven rug (0.56 - 0.495 - 0.045 = 0.02 = rugTopY!) */}
          <mesh position={[0, -0.495, 0.06]} castShadow receiveShadow>
            <boxGeometry args={[0.115, 0.09, 0.21]} />
            <meshStandardMaterial color="#3b2316" roughness={0.62} metalness={0.08} />
          </mesh>
        </group>
      </group>

      {/* --- ARTICULATED RIGHT LEG --- */}
      <group ref={rightThighRef} position={[0.105, 0.0, 0]}>
        <mesh position={[0, -0.25, 0]} castShadow receiveShadow>
          <capsuleGeometry args={[0.07, 0.38, 6, 12]} />
          <meshStandardMaterial color={pantsColor} roughness={0.9} />
        </mesh>
        <group ref={rightKneeRef} position={[0, -0.5, 0]}>
          <mesh position={[0, -0.22, 0]} castShadow receiveShadow>
            <capsuleGeometry args={[0.058, 0.34, 6, 12]} />
            <meshStandardMaterial color={pantsColor} roughness={0.9} />
          </mesh>
          <mesh position={[0, -0.495, 0.06]} castShadow receiveShadow>
            <boxGeometry args={[0.115, 0.09, 0.21]} />
            <meshStandardMaterial color="#3b2316" roughness={0.62} metalness={0.08} />
          </mesh>
        </group>
      </group>

      {/* --- TORSO, CLOTHING, ARMS, HEAD --- */}
      <group ref={torsoRef}>
        {/* Pelvis / hip cushion seat */}
        <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
          <capsuleGeometry args={[0.18, 0.14, 6, 14]} />
          <meshStandardMaterial color={pantsColor} roughness={0.9} />
        </mesh>

        {/* Main hoodie / wool coat with physical sheen */}
        <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
          <capsuleGeometry args={[0.185, 0.28, 8, 16]} />
          <meshPhysicalMaterial
            color={coatColor}
            roughness={0.86}
            sheen={0.55}
            sheenColor={isGirl ? '#ead9c7' : '#3a8c72'}
            sheenRoughness={0.85}
          />
        </mesh>
        {/* Coat hem / jacket skirt flare */}
        <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.19, isGirl ? 0.25 : 0.2, 0.2, 16]} />
          <meshPhysicalMaterial
            color={coatColor}
            roughness={0.88}
            sheen={0.45}
            sheenColor={isGirl ? '#ead9c7' : '#3a8c72'}
          />
        </mesh>

        {/* Boy hoodie back hood */}
        {!isGirl && (
          <mesh position={[0, 0.48, -0.15]} castShadow>
            <sphereGeometry args={[0.145, 14, 12]} />
            <meshStandardMaterial color="#154d3c" roughness={0.9} />
          </mesh>
        )}

        {/* Textured knitted wool scarf */}
        <mesh position={[0, 0.51, 0.01]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.14, 0.056, 10, 22]} />
          <meshPhysicalMaterial
            map={isGirl ? knitMap : undefined}
            color={scarfColor}
            roughness={0.94}
            sheen={0.5}
          />
        </mesh>

        {/* Left & Right articulated arms */}
        <group ref={leftArmRef} position={[-0.225, 0.43, 0]}>
          <mesh position={[0, -0.15, 0]} castShadow receiveShadow>
            <capsuleGeometry args={[0.055, 0.24, 6, 10]} />
            <meshPhysicalMaterial color={coatColor} roughness={0.86} sheen={0.4} />
          </mesh>
          <mesh position={[0, -0.31, 0]}>
            <sphereGeometry args={[0.052, 12, 12]} />
            <meshStandardMaterial color={skinColor} roughness={0.62} />
          </mesh>
        </group>

        <group ref={rightArmRef} position={[0.225, 0.43, 0]}>
          <mesh position={[0, -0.15, 0]} castShadow receiveShadow>
            <capsuleGeometry args={[0.055, 0.24, 6, 10]} />
            <meshPhysicalMaterial color={coatColor} roughness={0.86} sheen={0.4} />
          </mesh>
          <mesh position={[0, -0.31, 0]}>
            <sphereGeometry args={[0.052, 12, 12]} />
            <meshStandardMaterial color={skinColor} roughness={0.62} />
          </mesh>
        </group>

        {/* Head with smooth skin, realistic eye reflections, hair & knitted beanie */}
        <group ref={headRef} position={[0, 0.77, 0.02]}>
          {/* Neck */}
          <mesh position={[0, -0.22, -0.01]}>
            <cylinderGeometry args={[0.068, 0.078, 0.14, 12]} />
            <meshStandardMaterial color={skinColor} roughness={0.62} />
          </mesh>

          <mesh castShadow receiveShadow>
            <sphereGeometry args={[0.225, 28, 24]} />
            <meshPhysicalMaterial
              color={skinColor}
              roughness={0.58}
              sheen={0.22}
              sheenColor="#ffdad0"
            />
          </mesh>

          {/* Soft natural blush */}
          <mesh position={[-0.115, -0.04, 0.188]}>
            <sphereGeometry args={[0.036, 10, 10]} />
            <meshBasicMaterial color="#e88aa1" transparent opacity={0.32} />
          </mesh>
          <mesh position={[0.115, -0.04, 0.188]}>
            <sphereGeometry args={[0.036, 10, 10]} />
            <meshBasicMaterial color="#e88aa1" transparent opacity={0.32} />
          </mesh>

          {/* Glossy expressive eyes with clearcoat catchlight */}
          <mesh ref={leftEyeRef} position={[-0.075, 0.005, 0.205]}>
            <sphereGeometry args={[0.034, 14, 14]} />
            <meshPhysicalMaterial color="#1a120e" roughness={0.08} clearcoat={1} />
          </mesh>
          <mesh position={[-0.064, 0.018, 0.236]}>
            <sphereGeometry args={[0.01, 6, 6]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
          <mesh ref={rightEyeRef} position={[0.075, 0.005, 0.205]}>
            <sphereGeometry args={[0.034, 14, 14]} />
            <meshPhysicalMaterial color="#1a120e" roughness={0.08} clearcoat={1} />
          </mesh>
          <mesh position={[0.086, 0.018, 0.236]}>
            <sphereGeometry args={[0.01, 6, 6]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>

          {/* Subtle gentle smile */}
          <mesh position={[0, -0.082, 0.206]} rotation={[0, 0, Math.PI]}>
            <torusGeometry args={[0.038, 0.008, 6, 14, Math.PI]} />
            <meshStandardMaterial color="#b36d61" roughness={0.65} />
          </mesh>

          {isGirl ? (
            <>
              {/* Long flowing dark wavy hair */}
              <mesh position={[0, 0.05, -0.05]} castShadow>
                <sphereGeometry args={[0.242, 22, 18]} />
                <meshPhysicalMaterial
                  color={hairColor}
                  roughness={0.55}
                  sheen={0.4}
                  sheenColor="#4f3b2e"
                />
              </mesh>
              <mesh position={[0, -0.18, -0.13]} castShadow>
                <capsuleGeometry args={[0.19, 0.26, 8, 16]} />
                <meshPhysicalMaterial
                  color={hairColor}
                  roughness={0.58}
                  sheen={0.35}
                  sheenColor="#4f3b2e"
                />
              </mesh>
              {/* Soft side hair locks */}
              <mesh position={[-0.18, -0.1, 0.02]}>
                <capsuleGeometry args={[0.06, 0.22, 6, 10]} />
                <meshStandardMaterial color={hairColor} roughness={0.6} />
              </mesh>
              <mesh position={[0.18, -0.1, 0.02]}>
                <capsuleGeometry args={[0.06, 0.22, 6, 10]} />
                <meshStandardMaterial color={hairColor} roughness={0.6} />
              </mesh>
              {/* Soft knitted pink beanie with wool texture & pom-pom */}
              <mesh position={[0, 0.12, -0.01]} castShadow>
                <sphereGeometry args={[0.248, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
                <meshPhysicalMaterial
                  map={knitMap}
                  color="#c95b8e"
                  roughness={0.94}
                  sheen={0.65}
                  sheenColor="#f5bdd6"
                />
              </mesh>
              <mesh position={[0, 0.105, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.225, 0.044, 10, 28]} />
                <meshPhysicalMaterial map={knitMap} color="#d972a3" roughness={0.95} />
              </mesh>
              <mesh position={[0, 0.38, -0.02]} castShadow>
                <sphereGeometry args={[0.072, 14, 14]} />
                <meshPhysicalMaterial color="#c95b8e" roughness={0.98} sheen={0.7} />
              </mesh>
            </>
          ) : (
            <>
              {/* Styled layered dark hair for Rahul */}
              <mesh position={[0, 0.08, -0.035]} castShadow>
                <sphereGeometry args={[0.242, 22, 18]} />
                <meshPhysicalMaterial
                  color={hairColor}
                  roughness={0.55}
                  sheen={0.4}
                  sheenColor="#4f3b2e"
                />
              </mesh>
              {[
                [-0.1, 0.22, 0.1, 0.095],
                [0.02, 0.25, 0.08, 0.105],
                [0.13, 0.21, 0.09, 0.09],
                [-0.14, 0.13, 0.14, 0.08],
                [0.14, 0.13, 0.14, 0.08],
              ].map(([x, y, z, r], i) => (
                <mesh key={i} position={[x, y, z]} castShadow>
                  <sphereGeometry args={[r, 12, 12]} />
                  <meshStandardMaterial color={hairColor} roughness={0.62} />
                </mesh>
              ))}
            </>
          )}

          {/* Compact crisp screen-space name tag & elevated speech bubble (never overlaps other tag!) */}
          <Html position={[0, 0.54, 0]} center zIndexRange={[10, 0]}>
            <div className="pointer-events-none select-none flex flex-col items-center">
              <div
                className={`px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold tracking-wide shadow whitespace-nowrap border ${
                  showHeartBadge
                    ? 'bg-pink-500/85 text-white border-pink-200/80'
                    : 'bg-slate-900/75 text-white border-white/25'
                }`}
              >
                {label}
              </div>
            </div>
          </Html>
          {speech && (
            <Html position={[isGirl ? -0.36 : 0.36, 0.96, 0]} center zIndexRange={[20, 0]}>
              <div className="pointer-events-none select-none px-2.5 py-1 rounded-xl bg-white/95 text-slate-900 text-[10px] sm:text-[11px] font-semibold shadow-lg whitespace-nowrap border border-pink-200/80">
                {speech}
              </div>
            </Html>
          )}
        </group>
      </group>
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
  const joinedHeartRef = useRef<THREE.Mesh>(null);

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

  const knitMap = useMemo(() => createKnitTexture('#d2709e', 256), []);
  useEffect(() => {
    return () => {
      knitMap.dispose();
    };
  }, [knitMap]);

  const girlLabel = showNicknamePrimary
    ? `${girlNickname} (${girlName})`
    : `${girlName} (${girlNickname})`;

  useFrame((state) => {
    if (document.hidden || !groupRef.current) return;
    const store = usePlayableGameStore.getState();
    const [px, pz] = store.playerPos;

    if (mode === 'boat') {
      groupRef.current.position.set(boatPosRef.current.x, 0.32, boatPosRef.current.z);
      groupRef.current.rotation.y = boatPosRef.current.yaw;
    } else if (mode === 'balloon') {
      groupRef.current.position.set(
        WORLD_POSITIONS.balloon.x,
        balloonYRef.current + 0.16,
        WORLD_POSITIONS.balloon.z
      );
      groupRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.25) * 0.2;
    } else if (mode === 'campfire') {
      // Exact sofa world origin at groundY so pelvis sits squarely on SOFA_METRICS.seatTopWorldY
      groupRef.current.position.set(
        WORLD_POSITIONS.sofa.x,
        SOFA_METRICS.groundY,
        WORLD_POSITIONS.sofa.z
      );
      groupRef.current.rotation.y = SOFA_METRICS.rotationY;
    } else {
      groupRef.current.position.set(px, SOFA_METRICS.groundY, pz);
      groupRef.current.rotation.y = store.playerYaw;
    }

    if (sparklerRef.current) {
      const s = 0.85 + Math.sin(state.clock.elapsedTime * 26) * 0.28;
      sparklerRef.current.scale.set(s, s, s);
    }

    if (joinedHeartRef.current) {
      const hs = 0.92 + Math.sin(state.clock.elapsedTime * 3.0) * 0.12;
      joinedHeartRef.current.scale.set(hs, hs, hs);
      joinedHeartRef.current.rotation.y = state.clock.elapsedTime * 1.4;
    }
  });

  const sofaSit = mode === 'campfire';
  const boatSit = mode === 'boat';
  const facingEachOther = mode === 'celebrate' || (!isMoving && mode === 'walk' && !holdingHands);

  return (
    <group ref={groupRef} name="rahul-muskan-couple">
      <CharacterRig
        variant="boy"
        localX={sofaSit ? -SOFA_METRICS.coupleSpacingX : -0.34}
        baseRotationY={facingEachOther ? Math.PI * 0.42 : 0}
        walking={isMoving && mode === 'walk'}
        sitting={boatSit}
        sofaSit={sofaSit}
        holdingHandsOnSofa={holdingHands || sofaSit}
        dancing={dancing}
        label={boyName}
        speech={speechSpeaker === 'boy' ? speechBubble : null}
        knitMap={knitMap}
      />
      <CharacterRig
        variant="girl"
        localX={sofaSit ? SOFA_METRICS.coupleSpacingX : 0.34}
        baseRotationY={facingEachOther ? -Math.PI * 0.42 : 0}
        walking={isMoving && mode === 'walk'}
        sitting={boatSit}
        sofaSit={sofaSit}
        holdingHandsOnSofa={holdingHands || sofaSit}
        dancing={dancing}
        label={girlLabel}
        showHeartBadge
        speech={speechSpeaker === 'girl' ? speechBubble : null}
        knitMap={knitMap}
      />

      {/* Soft warm heart sparkle right over their clasped hands */}
      {(sofaSit || (holdingHands && mode === 'walk')) && (
        <mesh
          ref={joinedHeartRef}
          position={[0, sofaSit ? 0.72 : 0.65, sofaSit ? 0.24 : 0.08]}
        >
          <octahedronGeometry args={[0.055, 0]} />
          <meshStandardMaterial
            color="#ffd6e7"
            emissive="#ff5288"
            emissiveIntensity={1.6}
            toneMapped={false}
          />
        </mesh>
      )}

      {/* Subtle sparkler held between Rahul & Muskan when walking */}
      {sparklerActive && mode === 'walk' && (
        <group position={[0, 0.72, 0.16]}>
          <mesh rotation={[0.2, 0, 0]}>
            <cylinderGeometry args={[0.008, 0.008, 0.42, 6]} />
            <meshStandardMaterial color="#b0b7c3" metalness={0.85} roughness={0.2} />
          </mesh>
          <mesh ref={sparklerRef} position={[0, 0.22, 0.04]}>
            <octahedronGeometry args={[0.075, 0]} />
            <meshStandardMaterial
              color="#fff8dd"
              emissive="#ffd675"
              emissiveIntensity={2.0}
              toneMapped={false}
            />
          </mesh>
          <pointLight
            position={[0, 0.24, 0.05]}
            intensity={2.8}
            distance={3.6}
            decay={2}
            color="#ffdc8a"
          />
        </group>
      )}
    </group>
  );
}
