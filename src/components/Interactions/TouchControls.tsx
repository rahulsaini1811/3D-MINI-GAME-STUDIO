import {
  Compass,
  Heart,
  Music,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  VolumeX,
} from 'lucide-react';
import { InteractiveButton } from '@/components/UI/InteractiveButton';
import { useGameStore } from '@/store/useGameStore';

export function TouchControls() {
  const triggerFirework = useGameStore((s) => s.triggerFirework);
  const triggerCoupleWave = useGameStore((s) => s.triggerCoupleWave);
  const musicEnabled = useGameStore((s) => s.musicEnabled);
  const toggleMusic = useGameStore((s) => s.toggleMusic);
  const togglePanel = useGameStore((s) => s.togglePanel);
  const setCameraPreset = useGameStore((s) => s.setCameraPreset);
  const cameraPreset = useGameStore((s) => s.cameraPreset);

  const cycleCamera = () => {
    const order = ['orbit', 'island', 'couple', 'fireworks'] as const;
    const next = order[(order.indexOf(cameraPreset) + 1) % order.length];
    setCameraPreset(next);
  };

  return (
    <div
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 px-3 py-2 rounded-full glass-panel max-w-[95vw] overflow-x-auto"
      aria-label="Interactive controls"
    >
      <InteractiveButton
        label="Firework"
        icon={<Sparkles className="w-4 h-4 text-amber-300" />}
        onClick={triggerFirework}
        variant="primary"
      />
      <InteractiveButton
        label="Wave"
        icon={<Heart className="w-4 h-4 text-pink-300" />}
        onClick={triggerCoupleWave}
      />
      <InteractiveButton
        label="Angle"
        icon={<Compass className="w-4 h-4 text-sky-300" />}
        onClick={cycleCamera}
      />
      <InteractiveButton
        label="Reset"
        icon={<RotateCcw className="w-4 h-4 text-slate-200" />}
        onClick={() => setCameraPreset('orbit')}
        compactOnMobile
      />
      <InteractiveButton
        label={musicEnabled ? 'Sound On' : 'Music'}
        icon={
          musicEnabled ? (
            <Music className="w-4 h-4 text-emerald-300" />
          ) : (
            <VolumeX className="w-4 h-4 text-slate-300" />
          )
        }
        onClick={toggleMusic}
      />
      <InteractiveButton
        label="Customize"
        icon={<SlidersHorizontal className="w-4 h-4 text-violet-300" />}
        onClick={togglePanel}
      />
    </div>
  );
}
