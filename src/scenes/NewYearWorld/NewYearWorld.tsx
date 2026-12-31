import { Bench } from '@/components/Environment/Bench';
import { Island } from '@/components/Environment/Island';
import { NightSky } from '@/components/Environment/NightSky';
import { Ocean } from '@/components/Environment/Ocean';
import { TreesAndFlowers } from '@/components/Environment/TreesAndFlowers';
import { CoupleCharacters } from '@/components/Characters/CoupleCharacters';
import { AmbientParticles } from '@/components/Effects/AmbientParticles';
import { Fireworks } from '@/components/Effects/Fireworks';
import { PostFX } from '@/components/Effects/PostFX';
import { SceneLighting } from '@/components/Lighting/SceneLighting';
import { CustomText3D } from '@/components/UI/CustomText3D';
import type { QualitySettings } from '@/config/sceneConfig';
import { useGameStore } from '@/store/useGameStore';

interface SceneProps {
  settings: QualitySettings;
}

export default function NewYearWorld({ settings }: SceneProps) {
  const autoFireworks = useGameStore((s) => s.autoFireworks);
  const fireworkBurstCount = useGameStore((s) => s.fireworkBurstCount);
  const coupleWaveTrigger = useGameStore((s) => s.coupleWaveTrigger);
  const triggerCoupleWave = useGameStore((s) => s.triggerCoupleWave);
  const triggerFirework = useGameStore((s) => s.triggerFirework);
  const year = useGameStore((s) => s.year);

  return (
    <>
      <color attach="background" args={['#050816']} />
      <fog attach="fog" args={['#0c1636', 24, 90]} />

      <SceneLighting shadows={settings.shadows} shadowMapSize={settings.shadowMapSize} />
      <NightSky starCount={settings.starCount} />

      <Ocean segments={settings.oceanSegments} />
      <Island />
      <TreesAndFlowers />
      <Bench />
      <CoupleCharacters
        waveTrigger={coupleWaveTrigger}
        onClick={() => {
          triggerCoupleWave();
          triggerFirework();
        }}
      />

      <CustomText3D text={year || '2027'} position={[0, 3.35, -1.05]} fontSize={0.72} />

      <AmbientParticles count={settings.fireflyCount} color="#ffe599" />
      <Fireworks
        autoPlay={autoFireworks}
        triggerCount={fireworkBurstCount}
        particlesPerBurst={settings.fireworkParticles}
      />

      <PostFX enabled={settings.bloom} />
    </>
  );
}
