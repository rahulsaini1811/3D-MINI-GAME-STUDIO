import { Bloom, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';

interface PostFXProps {
  enabled?: boolean;
}

export function PostFX({ enabled = true }: PostFXProps) {
  if (!enabled) return null;

  return (
    <EffectComposer multisampling={0}>
      <Bloom mipmapBlur luminanceThreshold={1.25} intensity={0.34} radius={0.52} />
      <Vignette eskil={false} offset={0.32} darkness={0.36} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
}
