import { Bench } from '@/components/Environment/Bench';
import { Island } from '@/components/Environment/Island';
import { NightSky } from '@/components/Environment/NightSky';
import { TreesAndFlowers } from '@/components/Environment/TreesAndFlowers';
import { CoupleCharacters } from '@/components/Characters/CoupleCharacters';
import { AmbientParticles } from '@/components/Effects/AmbientParticles';
import { PostFX } from '@/components/Effects/PostFX';
import { SceneLighting } from '@/components/Lighting/SceneLighting';
import type { QualitySettings } from '@/config/sceneConfig';
import { useGameStore } from '@/store/useGameStore';

interface SceneProps {
  settings: QualitySettings;
}

export default function RomanticPark({ settings }: SceneProps) {
  const coupleWaveTrigger = useGameStore((s) => s.coupleWaveTrigger);
  const triggerCoupleWave = useGameStore((s) => s.triggerCoupleWave);

  return (
    <>
      <color attach="background" args={['#0d0a1f']} />
      <fog attach="fog" args={['#1a1333', 18, 70]} />

      <SceneLighting
        shadows={settings.shadows}
        shadowMapSize={settings.shadowMapSize}
        moonPosition={[-16, 16, -38]}
      />
      <NightSky
        starCount={settings.starCount}
        moonPosition={[-16, 16, -38]}
        topColor="#0b061d"
        horizonColor="#331d47"
      />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[120, 120]} />
        <meshStandardMaterial color="#1f4d3b" roughness={0.95} />
      </mesh>

      <Island sandColor="#315e48" grassColor="#2d6a4f" />
      <TreesAndFlowers />
      <Bench />
      <CoupleCharacters waveTrigger={coupleWaveTrigger} onClick={triggerCoupleWave} />
      <AmbientParticles count={settings.fireflyCount} color="#ffb3d1" radius={6} height={4.2} />

      <PostFX enabled={settings.bloom} />
    </>
  );
}
