import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { AmbientParticles } from '@/components/Effects/AmbientParticles';
import { Fireworks } from '@/components/Effects/Fireworks';
import { PostFX } from '@/components/Effects/PostFX';
import { NightSky } from '@/components/Environment/NightSky';
import { Ocean } from '@/components/Environment/Ocean';
import { SceneLighting } from '@/components/Lighting/SceneLighting';
import type { QualitySettings } from '@/config/sceneConfig';
import { ChibiCouple } from './components/ChibiCouple';
import { ClockTowerPlaza } from './components/ClockTowerPlaza';
import { FollowCamera } from './components/FollowCamera';
import { InteractiveRides } from './components/InteractiveRides';
import { IslandWorld } from './components/IslandWorld';
import { RomanticEffects } from './components/RomanticEffects';
import { usePlayableGameStore } from './usePlayableGameStore';
import {
  cameraBasis,
  clampToIsland,
  INTERACTABLE_ZONES,
  WORLD_POSITIONS,
} from './worldLayout';

interface NewYearGameSceneProps {
  settings: QualitySettings;
}

export function NewYearGameScene({ settings }: NewYearGameSceneProps) {
  const { gl } = useThree();
  const keysRef = useRef<Set<string>>(new Set());
  const boatPosRef = useRef({
    x: WORLD_POSITIONS.boatRest.x,
    z: WORLD_POSITIONS.boatRest.z,
    yaw: -0.6,
  });
  const balloonYRef = useRef(1.15);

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
      <color attach="background" args={['#090f28']} />
      <fog attach="fog" args={['#141e44', 32, 110]} />

      <SceneLighting
        shadows={settings.shadows}
        shadowMapSize={settings.shadowMapSize}
        moonPosition={[12, 24, -44]}
      />
      <ambientLight intensity={0.42} color="#dbeafe" />
      <NightSky
        starCount={settings.starCount}
        moonPosition={[12, 22, -52]}
        moonRadius={8.2}
        topColor="#05081a"
        horizonColor="#232c61"
      />

      <Ocean
        segments={settings.oceanSegments}
        size={180}
        shallowColor="#1d7d96"
        deepColor="#072242"
      />
      <IslandWorld />
      <ClockTowerPlaza />
      <InteractiveRides boatPosRef={boatPosRef} balloonYRef={balloonYRef} />
      <ChibiCouple boatPosRef={boatPosRef} balloonYRef={balloonYRef} />
      <RomanticEffects />

      <AmbientParticles count={settings.fireflyCount} color="#ffe599" radius={12} height={6} />
      <Fireworks
        autoPlay
        triggerCount={fireworkId}
        particlesPerBurst={settings.fireworkParticles}
      />

      <FollowCamera boatPosRef={boatPosRef} balloonYRef={balloonYRef} />
      <PostFX enabled={settings.bloom} />
    </>
  );
}

export default NewYearGameScene;
