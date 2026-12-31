import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';

interface PostFXProps {
  enabled?: boolean;
}

export function PostFX({ enabled = true }: PostFXProps) {
  if (!enabled) return null;

  return (
    <EffectComposer multisampling={0}>
      <Bloom mipmapBlur luminanceThreshold={1.05} intensity={0.62} radius={0.68} />
      <Vignette eskil={false} offset={0.28} darkness={0.42} />
    </EffectComposer>
  );
}
