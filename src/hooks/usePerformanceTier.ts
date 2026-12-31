import { useMemo } from 'react';
import { QUALITY_PRESETS, type QualitySettings, type ResolvedQuality } from '@/config/sceneConfig';
import { useGameStore } from '@/store/useGameStore';
import { detectQualityTier } from '@/utils/device';

export function usePerformanceTier(): {
  resolvedTier: ResolvedQuality;
  settings: QualitySettings;
} {
  const qualityTier = useGameStore((s) => s.qualityTier);

  const resolvedTier = useMemo<ResolvedQuality>(() => {
    if (qualityTier === 'auto') {
      return detectQualityTier();
    }
    return qualityTier;
  }, [qualityTier]);

  return {
    resolvedTier,
    settings: QUALITY_PRESETS[resolvedTier],
  };
}
