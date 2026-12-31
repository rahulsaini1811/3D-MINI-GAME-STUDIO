import { useCallback, useEffect, useRef } from 'react';
import { Howl } from 'howler';

interface UseAudioOptions {
  musicSrc?: string;
  enabled: boolean;
}

/**
 * Reusable audio hook powered by Howler.js for custom audio assets,
 * with a gentle built-in Web Audio ambient fallback so sound works
 * immediately out of the box before MP3/OGG files are added.
 */
export function useAudio({ musicSrc, enabled }: UseAudioOptions) {
  const howlRef = useRef<Howl | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const oscNodesRef = useRef<OscillatorNode[]>([]);

  const stopSynth = useCallback(() => {
    oscNodesRef.current.forEach((osc) => {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // Already stopped
      }
    });
    oscNodesRef.current = [];
    if (ctxRef.current) {
      void ctxRef.current.close();
      ctxRef.current = null;
    }
    gainRef.current = null;
  }, []);

  const startSynthAmbient = useCallback(() => {
    if (typeof window === 'undefined' || ctxRef.current) return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.001, ctx.currentTime);
    masterGain.gain.exponentialRampToValueAtTime(0.045, ctx.currentTime + 1.8);
    masterGain.connect(ctx.destination);

    // Warm dreamy major-7th ambient pad (C4, E4, G4, B4)
    const freqs = [261.63, 329.63, 392.0, 493.88];
    const oscs = freqs.map((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);

      const nodeGain = ctx.createGain();
      nodeGain.gain.setValueAtTime(idx === 0 ? 0.35 : 0.2, ctx.currentTime);

      osc.connect(nodeGain);
      nodeGain.connect(masterGain);
      osc.start();
      return osc;
    });

    ctxRef.current = ctx;
    gainRef.current = masterGain;
    oscNodesRef.current = oscs;
  }, []);

  useEffect(() => {
    if (musicSrc) {
      if (!howlRef.current) {
        howlRef.current = new Howl({
          src: [musicSrc],
          loop: true,
          volume: 0.45,
          html5: true,
        });
      }
      if (enabled) {
        howlRef.current.play();
      } else {
        howlRef.current.pause();
      }
      return () => {
        howlRef.current?.pause();
      };
    }

    if (enabled) {
      startSynthAmbient();
    } else {
      stopSynth();
    }
    return undefined;
  }, [enabled, musicSrc, startSynthAmbient, stopSynth]);

  useEffect(() => {
    return () => {
      howlRef.current?.unload();
      howlRef.current = null;
      stopSynth();
    };
  }, [stopSynth]);

  const playSparkleChime = useCallback(() => {
    if (!enabled || typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = ctxRef.current ?? new AudioCtx();
    const shouldClose = !ctxRef.current;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const now = ctx.currentTime;
    osc.frequency.setValueAtTime(520 + Math.random() * 480, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.38);

    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.45);

    if (shouldClose) {
      setTimeout(() => void ctx.close(), 500);
    }
  }, [enabled]);

  return { playSparkleChime };
}
