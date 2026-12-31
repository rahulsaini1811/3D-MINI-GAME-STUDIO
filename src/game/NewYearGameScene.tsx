import { useEffect, useRef } from 'react';
import { ContactShadows } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { AmbientParticles } from '@/components/Effects/AmbientParticles';
import { Fireworks } from '@/components/Effects/Fireworks';
import { PostFX } from '@/components/Effects/PostFX';
import { NightSky } from '@/components/Environment/NightSky';
import { Ocean } from '@/components/Environment/Ocean';
import type { QualitySettings } from '@/config/sceneConfig';
import { ChibiCouple } from './components/ChibiCouple';
import { ClockTowerPlaza } from './components/ClockTowerPlaza';
import { FerrisWheel } from './components/FerrisWheel';
import { FollowCamera } from './components/FollowCamera';
import { InteractiveRides } from './components/InteractiveRides';
import { IslandWorld } from './components/IslandWorld';
import { RomanticEffects } from './components/RomanticEffects';
import { usePlayableGameStore } from './usePlayableGameStore';
import {
  cameraBasis,
  clampToIsland,
  INTERACTABLE_ZONES,
  type VehicleTransform,
  WORLD_POSITIONS,
} from './worldLayout';

interface NewYearGameSceneProps {
  settings: QualitySettings;
}

export function NewYearGameScene({ settings }: NewYearGameSceneProps) {
  const { gl } = useThree();
  const keysRef = useRef<Set<string>>(new Set());
  const boatTransformRef = useRef<VehicleTransform>({
    x: WORLD_POSITIONS.boatRest.x,
    y: 0.1,
    z: WORLD_POSITIONS.boatRest.z,
    rx: 0,
    ry: -0.6,
    rz: 0,
  });
  const balloonTransformRef = useRef<VehicleTransform>({
    x: WORLD_POSITIONS.balloon.x,
    y: 0.72,
    z: WORLD_POSITIONS.balloon.z,
    rx: 0,
    ry: 0,
    rz: 0,
  });
  const ferrisGondolaTransformRef = useRef<VehicleTransform>({
    x: WORLD_POSITIONS.ferrisWheel.x,
    y: 1.5,
    z: WORLD_POSITIONS.ferrisWheel.z,
    rx: 0,
    ry: 0,
    rz: 0,
  });

  const fireworkId = usePlayableGameStore((s) => s.fireworkId);
  const snapshotRequestId = usePlayableGameStore((s) => s.snapshotRequestId);
  const lastSnapRef = useRef(snapshotRequestId);

  // Snapshot capture handler
  useEffect(() => {
    if (snapshotRequestId === lastSnapRef.current) return;
    lastSnapRef.current = snapshotRequestId;
    try {
      const link = document.createElement('a');
      link.download = 'rahul-muskan-bubu-2027.png';
      link.href = gl.domElement.toDataURL('image/png');
      link.click();
    } catch {
      // Ignore snapshot failures in restricted contexts
    }
  }, [snapshotRequestId, gl]);

  // Keyboard controls (WASD / Arrows to walk, E to interact, Space to celebrate)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      const key = e.key.toLowerCase();
      keysRef.current.add(key);

      const s = usePlayableGameStore.getState();
      if (key === 'e') {
        if (s.mode !== 'walk') {
          s.exitActivity();
        } else if (s.nearbyZone) {
          s.interactWithZone(s.nearbyZone);
        }
      } else if (key === ' ') {
        s.triggerFirework();
      } else if (key === 'escape' && s.mode !== 'walk') {
        s.exitActivity();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // Movement & zone proximity loop
  useFrame((_, delta) => {
    if (document.hidden) return;
    const dt = Math.min(delta, 0.05);
    const s = usePlayableGameStore.getState();
    if (s.mode !== 'walk') {
      if (s.nearbyZone !== null) s.setNearbyZone(null);
      return;
    }

    let ix = s.joystick.x;
    let iy = s.joystick.y;
    const keys = keysRef.current;
    if (keys.has('a') || keys.has('arrowleft')) ix -= 1;
    if (keys.has('d') || keys.has('arrowright')) ix += 1;
    if (keys.has('w') || keys.has('arrowup')) iy -= 1;
    if (keys.has('s') || keys.has('arrowdown')) iy += 1;

    const mag = Math.hypot(ix, iy);
    if (mag > 0.08) {
      const rawX = ix / Math.max(1, mag);
      const rawZ = iy / Math.max(1, mag);
      // Rotate movement input by current camera yaw so W is always "forward"
      const cosY = Math.cos(cameraBasis.yaw);
      const sinY = Math.sin(cameraBasis.yaw);
      const nx = rawX * cosY + rawZ * sinY;
      const nz = -rawX * sinY + rawZ * cosY;
      const speed = 5.4;
      const clamped = clampToIsland(
        s.playerPos[0] + nx * speed * dt,
        s.playerPos[1] + nz * speed * dt
      );
      const yaw = Math.atan2(nx, nz);
      s.setPlayerTransform(clamped.x, clamped.z, yaw, true);
    } else if (s.isMoving) {
      s.setPlayerTransform(s.playerPos[0], s.playerPos[1], s.playerYaw, false);
    }

    // Check closest interactable spot
    const [px, pz] = s.playerPos;
    let closest: (typeof INTERACTABLE_ZONES)[number] | null = null;
    let bestDist = Infinity;
    for (const z of INTERACTABLE_ZONES) {
      const d = Math.hypot(px - z.x, pz - z.z);
      if (d <= z.radius && d < bestDist) {
        bestDist = d;
        closest = z;
      }
    }
    const nextZone = closest?.id ?? null;
    if (nextZone !== s.nearbyZone) {
      s.setNearbyZone(nextZone);
    }
  });

  return (
    <>
      <color attach="background" args={['#060a1c']} />
      <fog attach="fog" args={['#121b38', 34, 118]} />

      {/* Balanced semi-realistic moonlight & coastal ambient lighting */}
      <hemisphereLight args={['#8fb2e6', '#2b241c', 0.62]} />
      <ambientLight intensity={0.22} color="#b4c8e8" />
      <directionalLight
        position={[12, 22, -46]}
        intensity={1.35}
        color="#f5e6c8"
        castShadow={settings.shadows}
        shadow-mapSize-width={settings.shadowMapSize}
        shadow-mapSize-height={settings.shadowMapSize}
        shadow-camera-near={10}
        shadow-camera-far={95}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
      />
      {/* Gentle cool-front fill so characters & white sofa remain readable from the front-3/4 view */}
      <directionalLight position={[-10, 11, 22]} intensity={0.58} color="#c7d8f5" />

      <NightSky
        starCount={settings.starCount}
        moonPosition={[12, 22, -52]}
        moonRadius={8.0}
        topColor="#040714"
        horizonColor="#1a2448"
      />

      <Ocean
        segments={settings.oceanSegments}
        size={180}
        shallowColor="#144c63"
        deepColor="#061a33"
      />
      <IslandWorld settings={settings} />
      <ClockTowerPlaza />
      <FerrisWheel ferrisGondolaTransformRef={ferrisGondolaTransformRef} />
      <InteractiveRides
        boatTransformRef={boatTransformRef}
        balloonTransformRef={balloonTransformRef}
        settings={settings}
      />
      <ChibiCouple
        boatTransformRef={boatTransformRef}
        balloonTransformRef={balloonTransformRef}
        ferrisGondolaTransformRef={ferrisGondolaTransformRef}
      />
      <RomanticEffects />

      {settings.contactShadows && (
        <ContactShadows
          position={[WORLD_POSITIONS.sofa.x, 0.405, WORLD_POSITIONS.sofa.z]}
          opacity={0.48}
          scale={8.5}
          blur={2.2}
          far={3.5}
          frames={1}
          resolution={256}
          color="#1a1410"
        />
      )}

      <AmbientParticles count={settings.fireflyCount} color="#ffd98a" radius={12} height={6} />
      <Fireworks
        autoPlay
        triggerCount={fireworkId}
        particlesPerBurst={settings.fireworkParticles}
      />

      <FollowCamera
        boatTransformRef={boatTransformRef}
        balloonTransformRef={balloonTransformRef}
        ferrisGondolaTransformRef={ferrisGondolaTransformRef}
      />
      <PostFX enabled={settings.bloom} />
    </>
  );
}

export default NewYearGameScene;
