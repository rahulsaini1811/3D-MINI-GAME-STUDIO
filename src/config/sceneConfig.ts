export type SceneId = 'newYear' | 'romanticPark' | 'tropicalIsland';
export type QualityTier = 'auto' | 'high' | 'medium' | 'low';
export type ResolvedQuality = 'high' | 'medium' | 'low';
export type CameraPresetId = 'orbit' | 'island' | 'couple' | 'fireworks';

export interface CameraPreset {
  id: CameraPresetId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

export interface QualitySettings {
  dpr: [number, number];
  shadows: boolean;
  shadowMapSize: number;
  starCount: number;
  fireflyCount: number;
  fireworkParticles: number;
  oceanSegments: number;
  bloom: boolean;
  antialias: boolean;
}

export const QUALITY_PRESETS: Record<ResolvedQuality, QualitySettings> = {
  high: {
    dpr: [1, 2],
    shadows: true,
    shadowMapSize: 2048,
    starCount: 2200,
    fireflyCount: 90,
    fireworkParticles: 110,
    oceanSegments: 96,
    bloom: true,
    antialias: true,
  },
  medium: {
    dpr: [1, 1.5],
    shadows: true,
    shadowMapSize: 1024,
    starCount: 1200,
    fireflyCount: 55,
    fireworkParticles: 75,
    oceanSegments: 64,
    bloom: true,
    antialias: true,
  },
  low: {
    dpr: [1, 1.25],
    shadows: false,
    shadowMapSize: 512,
    starCount: 650,
    fireflyCount: 30,
    fireworkParticles: 45,
    oceanSegments: 40,
    bloom: false,
    antialias: false,
  },
};

export const CAMERA_PRESETS: Record<CameraPresetId, CameraPreset> = {
  orbit: {
    id: 'orbit',
    label: 'Cinematic',
    position: [0, 6.2, 16.5],
    target: [0, 1.8, 0],
  },
  island: {
    id: 'island',
    label: 'Island',
    position: [7.5, 4.2, 9.2],
    target: [0, 1.2, 0],
  },
  couple: {
    id: 'couple',
    label: 'Bench',
    position: [2.2, 2.2, 5.4],
    target: [0, 1.35, -0.3],
  },
  fireworks: {
    id: 'fireworks',
    label: 'Sky View',
    position: [0, 2.4, 15],
    target: [0, 5.6, -6],
  },
};

export const SCENE_OPTIONS: Array<{ id: SceneId; label: string; description: string }> = [
  {
    id: 'newYear',
    label: 'New Year Island',
    description: 'Moonlit ocean, lanterns, couple & fireworks',
  },
  {
    id: 'romanticPark',
    label: 'Romantic Park',
    description: 'Glowing garden lamps, bench & drifting petals',
  },
  {
    id: 'tropicalIsland',
    label: 'Tropical Cove',
    description: 'Twilight palms, calm turquoise waves & stars',
  },
];

export const DEFAULT_PERSONALIZATION = {
  headline: 'Happy New Year',
  year: '2027',
  recipientName: 'My Love',
  message: 'May every wave, star, and moment together shine brighter than ever.',
};
