import { useEffect } from 'react';
import { useAudio } from '@/hooks/useAudio';
import { useGameStore } from '@/store/useGameStore';

interface MusicPlayerProps {
  musicSrc?: string;
}

/**
 * Headless audio manager synchronized with the Zustand store.
 * Drop an MP3/OGG into src/assets/audio/ and pass its path via `musicSrc`
 * to switch from the built-in Web Audio ambient pad to custom music.
 */
export function MusicPlayer({ musicSrc }: MusicPlayerProps) {
  const musicEnabled = useGameStore((s) => s.musicEnabled);
  const fireworkBurstCount = useGameStore((s) => s.fireworkBurstCount);
  const { playSparkleChime } = useAudio({ musicSrc, enabled: musicEnabled });

  useEffect(() => {
    if (fireworkBurstCount > 0 && musicEnabled) {
      playSparkleChime();
    }
  }, [fireworkBurstCount, musicEnabled, playSparkleChime]);

  return null;
}
