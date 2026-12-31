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
  textureSize: 256 | 512 | 1024;
  starCount: number;
  fireflyCount: number;
  emberCount: number;
  smokeCount: number;
  fireworkParticles: number;
  oceanSegments: number;
  bloom: boolean;
  contactShadows: boolean;
  antialias: boolean;
  maxLights: number;
}

export const QUALITY_PRESETS: Record<ResolvedQuality, QualitySettings> = {
  high: {
    dpr: [1, 2],
    shadows: true,
    shadowMapSize: 2048,
    textureSize: 1024,
    starCount: 2200,
    fireflyCount: 85,
    emberCount: 55,
    smokeCount: 22,
    fireworkParticles: 110,
    oceanSegments: 96,
    bloom: true,
    contactShadows: true,
    antialias: true,
    maxLights: 6,
  },
  medium: {
    dpr: [0.85, 1.25],
    shadows: true,
    shadowMapSize: 512,
    textureSize: 512,
    starCount: 1000,
    fireflyCount: 40,
    emberCount: 28,
    smokeCount: 10,
    fireworkParticles: 65,
    oceanSegments: 48,
    bloom: true,
    contactShadows: false,
    antialias: true,
    maxLights: 4,
  },
  low: {
    dpr: [0.75, 1.0],
    shadows: false,
    shadowMapSize: 256,
    textureSize: 256,
    starCount: 480,
    fireflyCount: 18,
    emberCount: 12,
    smokeCount: 0,
    fireworkParticles: 34,
    oceanSegments: 28,
    bloom: false,
    contactShadows: false,
    antialias: false,
    maxLights: 2,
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
