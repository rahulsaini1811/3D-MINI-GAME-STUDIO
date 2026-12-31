import { useEffect, useRef } from 'react';
import { DEFAULT_SONGS, usePlayableGameStore } from '../usePlayableGameStore';

/**
 * Plays the user's 3 uploaded romantic songs (first 10s trimmed) continuously on repeat.
 * Starts automatically on load whenever the browser permits autoplay, and unlocks on the
 * very first tap/click/key with zero double-click race condition on the sound button.
 */
export function PlaylistPlayer() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const soundEnabled = usePlayableGameStore((s) => s.soundEnabled);
  const currentSongIndex = usePlayableGameStore((s) => s.currentSongIndex);
  const musicPlayTrigger = usePlayableGameStore((s) => s.musicPlayTrigger);

  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'auto';
    audio.volume = 0.65;
    audio.setAttribute('playsinline', '');
    audioRef.current = audio;

    const onEnded = () => {
      usePlayableGameStore.getState().nextSong();
    };
    const onPlay = () => {
      usePlayableGameStore.getState().setMusicPlaying(true);
    };
    const onPause = () => {
      usePlayableGameStore.getState().setMusicPlaying(false);
    };

    audio.addEventListener('ended', onEnded);
    audio.addEventListener('playing', onPlay);
    audio.addEventListener('pause', onPause);

    return () => {
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('playing', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.pause();
      audioRef.current = null;
      usePlayableGameStore.getState().setMusicPlaying(false);
    };
  }, []);

  // Load current track and immediately attempt playback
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
      void audio.play().catch(() => {
        // Autoplay blocked by browser policy; first user interaction unlocks below
      });
    } else {
      audio.pause();
    }
  }, [soundEnabled, currentSongIndex, musicPlayTrigger]);

  // Unlock autoplay on the very first interaction anywhere on screen
  useEffect(() => {
    const unlock = (e: Event) => {
      const target = e.target as HTMLElement | null;
      // Let the Music toggle button manage its own play/pause via onClick (no double-fire race!)
      if (target?.closest('[data-music-toggle]')) return;

      const audio = audioRef.current;
      const state = usePlayableGameStore.getState();
      if (audio && state.soundEnabled && audio.paused) {
        void audio.play().catch(() => {
          // Will retry on next user gesture
        });
      }
    };

    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('touchend', unlock, { passive: true });
    window.addEventListener('click', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('touchend', unlock);
      window.removeEventListener('click', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  return null;
}
