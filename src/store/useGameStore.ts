import { create } from 'zustand';
import {
  type CameraPresetId,
  DEFAULT_PERSONALIZATION,
  type QualityTier,
  type SceneId,
} from '@/config/sceneConfig';

interface GameState {
  activeScene: SceneId;
  qualityTier: QualityTier;
  cameraPreset: CameraPresetId;
  cameraTransitionId: number;
  autoRotate: boolean;

  headline: string;
  year: string;
  recipientName: string;
  message: string;

  autoFireworks: boolean;
  fireworkBurstCount: number;

  musicEnabled: boolean;
  panelOpen: boolean;
  coupleWaveTrigger: number;

  setActiveScene: (scene: SceneId) => void;
  setQualityTier: (tier: QualityTier) => void;
  setCameraPreset: (preset: CameraPresetId) => void;
  setAutoRotate: (enabled: boolean) => void;

  setHeadline: (headline: string) => void;
  setYear: (year: string) => void;
  setRecipientName: (name: string) => void;
  setMessage: (message: string) => void;

  setAutoFireworks: (enabled: boolean) => void;
  triggerFirework: () => void;

  setMusicEnabled: (enabled: boolean) => void;
  toggleMusic: () => void;
  setPanelOpen: (open: boolean) => void;
  togglePanel: () => void;
  triggerCoupleWave: () => void;
  resetPersonalization: () => void;
}

export const useGameStore = create<GameState>((set) => ({
  activeScene: 'newYear',
  qualityTier: 'auto',
  cameraPreset: 'orbit',
  cameraTransitionId: 0,
  autoRotate: true,

  headline: DEFAULT_PERSONALIZATION.headline,
  year: DEFAULT_PERSONALIZATION.year,
  recipientName: DEFAULT_PERSONALIZATION.recipientName,
  message: DEFAULT_PERSONALIZATION.message,

  autoFireworks: true,
  fireworkBurstCount: 0,

  musicEnabled: false,
  panelOpen: false,
  coupleWaveTrigger: 0,

  setActiveScene: (activeScene) => set({ activeScene }),
  setQualityTier: (qualityTier) => set({ qualityTier }),
  setCameraPreset: (cameraPreset) =>
    set((s) => ({ cameraPreset, cameraTransitionId: s.cameraTransitionId + 1 })),
  setAutoRotate: (autoRotate) => set({ autoRotate }),

  setHeadline: (headline) => set({ headline }),
  setYear: (year) => set({ year }),
  setRecipientName: (recipientName) => set({ recipientName }),
  setMessage: (message) => set({ message }),

  setAutoFireworks: (autoFireworks) => set({ autoFireworks }),
  triggerFirework: () => set((s) => ({ fireworkBurstCount: s.fireworkBurstCount + 1 })),

  setMusicEnabled: (musicEnabled) => set({ musicEnabled }),
  toggleMusic: () => set((s) => ({ musicEnabled: !s.musicEnabled })),
  setPanelOpen: (panelOpen) => set({ panelOpen }),
  togglePanel: () => set((s) => ({ panelOpen: !s.panelOpen })),
  triggerCoupleWave: () => set((s) => ({ coupleWaveTrigger: s.coupleWaveTrigger + 1 })),
  resetPersonalization: () => set({ ...DEFAULT_PERSONALIZATION }),
}));
