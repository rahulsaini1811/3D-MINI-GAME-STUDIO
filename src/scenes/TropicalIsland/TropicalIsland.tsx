import { Island } from '@/components/Environment/Island';
import { NightSky } from '@/components/Environment/NightSky';
import { Ocean } from '@/components/Environment/Ocean';
import { TreesAndFlowers } from '@/components/Environment/TreesAndFlowers';
import { AmbientParticles } from '@/components/Effects/AmbientParticles';
import { PostFX } from '@/components/Effects/PostFX';
import { SceneLighting } from '@/components/Lighting/SceneLighting';
import type { QualitySettings } from '@/config/sceneConfig';

interface SceneProps {
  settings: QualitySettings;
}

export default function TropicalIsland({ settings }: SceneProps) {
  return (
    <>
      <color attach="background" args={['#061a2e']} />
      <fog attach="fog" args={['#0d3b5c', 22, 85]} />

      <SceneLighting
        shadows={settings.shadows}
        shadowMapSize={settings.shadowMapSize}
        moonPosition={[12, 19, -40]}
      />
      <NightSky
        starCount={settings.starCount}
        moonPosition={[12, 19, -40]}
        topColor="#04182b"
        horizonColor="#18607e"
      />
      <Ocean
        segments={settings.oceanSegments}
        deepColor="#032b43"
        shallowColor="#179ca8"
        moonColor="#d9fffc"
      />
      <Island sandColor="#e7c995" grassColor="#3a8a52" />
      <TreesAndFlowers />
      <AmbientParticles count={settings.fireflyCount} color="#a8fff5" radius={5} height={3.5} />

      <PostFX enabled={settings.bloom} />
    </>
  );
}
