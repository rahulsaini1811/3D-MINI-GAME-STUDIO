import { useEffect, useRef } from 'react';
import { DEFAULT_SONGS, usePlayableGameStore } from '../usePlayableGameStore';

/**
 * Plays the user's 3 uploaded romantic songs continuously on repeat (1 -> 2 -> 3 -> 1).
 * Handles browser autoplay policies cleanly by unlocking playback on the first click/tap/key.
 */
export function PlaylistPlayer() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const soundEnabled = usePlayableGameStore((s) => s.soundEnabled);
  const currentSongIndex = usePlayableGameStore((s) => s.currentSongIndex);
  const nextSong = usePlayableGameStore((s) => s.nextSong);

  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'auto';
    audio.volume = 0.65;
    audioRef.current = audio;

    const onEnded = () => {
      usePlayableGameStore.getState().nextSong();
    };
    audio.addEventListener('ended', onEnded);

    return () => {
      audio.removeEventListener('ended', onEnded);
      audio.pause();
      audioRef.current = null;
    };
  }, [nextSong]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const track = DEFAULT_SONGS[currentSongIndex];
    if (!track) return;

    const cleanRel = track.src.replace(/^\.\//, '');
    if (!audio.src.endsWith(cleanRel)) {
      audio.src = track.src;
      audio.load();
    }

    if (soundEnabled) {
      const playPromise = audio.play();
      if (playPromise) {
        playPromise.catch(() => {
          // Browser blocked autoplay; will unlock on first user interaction below
        });
      }
    } else {
      audio.pause();
    }
  }, [soundEnabled, currentSongIndex]);

  useEffect(() => {
    const unlock = () => {
      const audio = audioRef.current;
      const enabled = usePlayableGameStore.getState().soundEnabled;
      if (audio && enabled && audio.paused) {
        void audio.play().catch(() => {
          // Ignore if still blocked
        });
      }
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  return null;
}
