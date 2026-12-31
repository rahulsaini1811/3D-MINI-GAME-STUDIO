import { create } from 'zustand';
import {
  type GameMode,
  type JoystickInput,
  LOVE_MESSAGES,
  type SofaPose,
  type UploadedMemory,
  type ZoneId,
} from './types';
import { WORLD_POSITIONS } from './worldLayout';

export const DEFAULT_SONGS = [
  { id: 'song-1', title: 'Tuta Jo Kabhi Tara', src: './audio/song-1.m4a' },
  { id: 'song-2', title: 'Kaagaz Ke Phool (Tere Liye)', src: './audio/song-2.m4a' },
  { id: 'song-3', title: 'Tu Agar Meri (Gehra Hua)', src: './audio/song-3.m4a' },
] as const;

export const DEFAULT_TARGET_DATE = '2027-01-01T00:00';

const DEFAULT_MEMORIES: UploadedMemory[] = [
  { id: 'mem-1', url: './memories/mem-1.jpg', caption: 'Rahul ✨' },
  { id: 'mem-2', url: './memories/mem-2.jpg', caption: 'My Cute Bubu 💕' },
  { id: 'mem-3', url: './memories/mem-3.jpg', caption: 'Silly Bubu 🐶' },
  { id: 'mem-4', url: './memories/mem-4.jpg', caption: 'Rahul & Muskan <3' },
  { id: 'mem-5', url: './memories/mem-5.jpg', caption: 'Late Night Vibes' },
  { id: 'mem-6', url: './memories/mem-6.jpg', caption: 'Rider Rahul 🏍️' },
  { id: 'mem-7', url: './memories/mem-7.jpg', caption: 'Flowers For Bubu 🌸' },
  { id: 'mem-8', url: './memories/mem-8.jpg', caption: 'Lakeside Muskan 🌊' },
  { id: 'mem-9', url: './memories/mem-9.jpg', caption: 'Golden Memories' },
];

interface PlayableGameState {
  // Character personalization
  boyName: string;
  girlName: string;
  girlNickname: string;
  showNicknamePrimary: boolean;

  // Date & New Year countdown (default: 2026 counting down to 12:00 AM, 1 Jan 2027)
  currentYearLabel: string;
  targetYearLabel: string;
  countdownTarget: string;
  isNewYearArrived: boolean;

  // Player state
  playerPos: [number, number];
  playerYaw: number;
  isMoving: boolean;
  holdingHands: boolean;
  hugging: boolean;
  hugSequenceId: number;
  hugStatus: 'idle' | 'approach' | 'embrace' | 'hold' | 'release';
  dancing: boolean;
  mode: GameMode;
  sofaPose: SofaPose;
  vehicleSeated: boolean;
  joystick: JoystickInput;

  // Interactive world state
  nearbyZone: ZoneId | null;

  // Social & celebration state
  speechBubble: string | null;
  speechSpeaker: 'boy' | 'girl';
  messageIndex: number;
  heartBurstId: number;
  fireworkId: number;
  sparklerActive: boolean;

  // Audio playlist state
  soundEnabled: boolean;
  isMusicPlaying: boolean;
  musicPlayTrigger: number;
  currentSongIndex: number;

  // Camera & UI
  customizerOpen: boolean;
  cameraZoom: number;
  cameraResetId: number;
  snapshotRequestId: number;

  // Real couple photos
  memories: UploadedMemory[];

  // Actions
  setBoyName: (name: string) => void;
  setGirlName: (name: string) => void;
  setGirlNickname: (nick: string) => void;
  setShowNicknamePrimary: (show: boolean) => void;

  setCurrentYearLabel: (year: string) => void;
  setTargetYearLabel: (year: string) => void;
  setCountdownTarget: (isoLocal: string) => void;
  setNewYearArrived: (arrived: boolean) => void;
  resetDateToNewYear: () => void;

  setPlayerTransform: (x: number, z: number, yaw: number, moving: boolean) => void;
  teleportTo: (x: number, z: number, yaw?: number) => void;
  setJoystick: (x: number, y: number) => void;
  setNearbyZone: (zone: ZoneId | null) => void;
  setMode: (mode: GameMode) => void;
  setSofaPose: (pose: SofaPose) => void;
  setVehicleSeated: (seated: boolean) => void;
  toggleVehicleSeated: () => void;
  toggleHoldingHands: () => void;
  toggleHugging: () => void;
  setHugStatus: (status: 'idle' | 'approach' | 'embrace' | 'hold' | 'release') => void;
  finishHugSequence: () => void;
  toggleDancing: () => void;

  interactWithZone: (zone: ZoneId) => void;
  exitActivity: () => void;

  sayLoveMessage: (custom?: string) => void;
  clearSpeechBubble: () => void;
  triggerHeartBurst: () => void;
  triggerFirework: () => void;
  toggleSparkler: () => void;

  setSoundEnabled: (enabled: boolean) => void;
  setMusicPlaying: (playing: boolean) => void;
  requestMusicPlay: () => void;
  toggleSound: () => void;
  nextSong: () => void;
  prevSong: () => void;
  setSongIndex: (idx: number) => void;

  setCustomizerOpen: (open: boolean) => void;
  toggleCustomizer: () => void;
  adjustCameraZoom: (delta: number) => void;
  resetCameraView: () => void;
  requestSnapshot: () => void;

  addMemoryPhoto: (url: string, caption?: string) => void;
  removeMemoryPhoto: (id: string) => void;
}

export const usePlayableGameStore = create<PlayableGameState>((set, get) => ({
  boyName: 'Rahul',
  girlName: 'Muskan',
  girlNickname: 'Bubu',
  showNicknamePrimary: false,

  currentYearLabel: '2026',
  targetYearLabel: '2027',
  countdownTarget: DEFAULT_TARGET_DATE,
  isNewYearArrived: false,

  playerPos: [0, 10.6],
  playerYaw: Math.PI,
  isMoving: false,
  holdingHands: true,
  hugging: false,
  hugSequenceId: 0,
  hugStatus: 'idle',
  dancing: false,
  mode: 'walk',
  sofaPose: 'sit',
  vehicleSeated: true,
  joystick: { x: 0, y: 0 },

  nearbyZone: null,

  speechBubble: 'I love you Bubu ❤️',
  speechSpeaker: 'boy',
  messageIndex: 0,
  heartBurstId: 1,
  fireworkId: 0,
  sparklerActive: true,

  soundEnabled: true,
  isMusicPlaying: false,
  musicPlayTrigger: 0,
  currentSongIndex: 0,

  customizerOpen: false,
  cameraZoom: 1,
  cameraResetId: 0,
  snapshotRequestId: 0,

  memories: DEFAULT_MEMORIES,

  setBoyName: (boyName) => set({ boyName }),
  setGirlName: (girlName) => set({ girlName }),
  setGirlNickname: (girlNickname) => set({ girlNickname }),
  setShowNicknamePrimary: (showNicknamePrimary) => set({ showNicknamePrimary }),

  setCurrentYearLabel: (currentYearLabel) => set({ currentYearLabel }),
  setTargetYearLabel: (targetYearLabel) => set({ targetYearLabel }),
  setCountdownTarget: (countdownTarget) => set({ countdownTarget, isNewYearArrived: false }),
  setNewYearArrived: (isNewYearArrived) =>
    set((s) => ({
      isNewYearArrived,
      fireworkId: isNewYearArrived && !s.isNewYearArrived ? s.fireworkId + 1 : s.fireworkId,
      heartBurstId: isNewYearArrived && !s.isNewYearArrived ? s.heartBurstId + 1 : s.heartBurstId,
      speechBubble:
        isNewYearArrived && !s.isNewYearArrived
          ? `Happy New Year ${s.targetYearLabel}, ${s.girlNickname}! 💖`
          : s.speechBubble,
    })),
  resetDateToNewYear: () =>
    set({
      currentYearLabel: '2026',
      targetYearLabel: '2027',
      countdownTarget: DEFAULT_TARGET_DATE,
      isNewYearArrived: false,
    }),

  setPlayerTransform: (x, z, yaw, isMoving) => set({ playerPos: [x, z], playerYaw: yaw, isMoving }),
  teleportTo: (x, z, yaw) =>
    set((s) => ({
      mode: 'walk',
      dancing: false,
      playerPos: [x, z],
      playerYaw: yaw ?? s.playerYaw,
    })),
  setJoystick: (x, y) => set({ joystick: { x, y } }),
  setNearbyZone: (nearbyZone) => set({ nearbyZone }),
  setMode: (mode) => set({ mode, dancing: false }),
  setVehicleSeated: (vehicleSeated) => set({ vehicleSeated }),
  toggleVehicleSeated: () =>
    set((s) => {
      if (s.hugStatus !== 'idle') return s;
      return {
        vehicleSeated: !s.vehicleSeated,
        speechBubble: !s.vehicleSeated
          ? `Sitting comfortably together, ${s.girlNickname} 💕`
          : `Standing up to enjoy the view! ✨`,
        speechSpeaker: !s.vehicleSeated ? 'girl' : 'boy',
      };
    }),
  setSofaPose: (sofaPose) =>
    set((s) => {
      // Prevent conflicting pose snaps mid-hug
      if (s.hugStatus !== 'idle' && sofaPose !== 'hug') return s;
      if (sofaPose === 'hug') {
        if (s.hugStatus !== 'idle') return s;
        return {
          sofaPose: 'hug',
          hugging: true,
          hugSequenceId: s.hugSequenceId + 1,
          hugStatus: 'approach',
          mode: 'campfire',
          holdingHands: true,
          speechBubble: "Some hugs say what words can't. ❤️",
          speechSpeaker: 'girl',
          heartBurstId: s.heartBurstId + 1,
        };
      }
      const messages: Record<Exclude<SofaPose, 'hug'>, string> = {
        sit: 'Warmest night holding your hand ❤️🔥',
        kiss: `Forever yours, ${s.girlNickname} 💋✨`,
        lap: `Right here on my lap, ${s.girlNickname} 💕`,
        laying: `Under the moon with you, ${s.girlNickname} 🌙❤️`,
      };
      return {
        sofaPose,
        hugging: false,
        mode: 'campfire',
        holdingHands: true,
        speechBubble: messages[sofaPose],
        speechSpeaker: sofaPose === 'lap' ? 'boy' : 'girl',
        heartBurstId: s.heartBurstId + 1,
      };
    }),
  toggleHoldingHands: () =>
    set((s) => {
      if (s.hugStatus !== 'idle') return s;
      return {
        holdingHands: !s.holdingHands,
        speechBubble: !s.holdingHands ? 'Holding your hand forever 💕' : 'Right beside you!',
        speechSpeaker: 'girl',
      };
    }),
  toggleHugging: () =>
    set((s) => {
      // Prevent overlapping/broken hug sequences on repeated clicks
      if (s.hugStatus !== 'idle') return s;
      return {
        hugging: true,
        hugSequenceId: s.hugSequenceId + 1,
        hugStatus: 'approach',
        dancing: false,
        sofaPose: s.mode === 'campfire' ? 'hug' : s.sofaPose,
        heartBurstId: s.heartBurstId + 1,
        speechBubble: "Some hugs say what words can't. ❤️",
        speechSpeaker: 'girl',
      };
    }),
  setHugStatus: (hugStatus) => set({ hugStatus }),
  finishHugSequence: () =>
    set((s) => ({
      hugging: false,
      hugStatus: 'idle',
      sofaPose: s.sofaPose === 'hug' ? 'sit' : s.sofaPose,
      speechBubble: null,
    })),
  toggleDancing: () =>
    set((s) => {
      if (s.hugStatus !== 'idle') return s;
      return {
        dancing: !s.dancing,
        mode: 'walk',
        heartBurstId: !s.dancing ? s.heartBurstId + 1 : s.heartBurstId,
        speechBubble: !s.dancing ? `Dance with me ${s.girlNickname}! 🎶` : null,
        speechSpeaker: 'boy',
      };
    }),

  interactWithZone: (zone) => {
    const s = get();
    if (zone === 'arch') {
      set({
        speechBubble: `Counting down to ${s.targetYearLabel}, ${s.girlNickname}! 🎉`,
        speechSpeaker: 'boy',
        heartBurstId: s.heartBurstId + 1,
        fireworkId: s.fireworkId + 1,
      });
    } else if (zone === 'photoBooth') {
      set({
        speechBubble: `Smile ${s.girlNickname}! Best memory ever 📸`,
        speechSpeaker: 'girl',
        heartBurstId: s.heartBurstId + 1,
        snapshotRequestId: s.snapshotRequestId + 1,
      });
    } else if (zone === 'clockTower') {
      set({
        mode: 'celebrate',
        speechBubble: `Happy New Year ${s.targetYearLabel}, ${s.girlName} (${s.girlNickname})! 💖`,
        speechSpeaker: 'boy',
        heartBurstId: s.heartBurstId + 1,
        fireworkId: s.fireworkId + 1,
      });
    } else if (zone === 'balloon') {
      set({
        mode: 'balloon',
        vehicleSeated: true,
        speechBubble: 'Look how tiny the island is! 🎈',
        speechSpeaker: 'girl',
        heartBurstId: s.heartBurstId + 1,
      });
    } else if (zone === 'ferris') {
      set({
        mode: 'ferris',
        vehicleSeated: true,
        speechBubble: `Top of the Ferris wheel with you, ${s.girlName} (${s.girlNickname})! 🎡✨`,
        speechSpeaker: 'boy',
        heartBurstId: s.heartBurstId + 1,
      });
    } else if (zone === 'boat') {
      set({
        mode: 'boat',
        vehicleSeated: true,
        speechBubble: `Moonlit boat ride with my ${s.girlNickname} 🌙`,
        speechSpeaker: 'boy',
        heartBurstId: s.heartBurstId + 1,
      });
    } else if (zone === 'campfire') {
      set({
        mode: 'campfire',
        holdingHands: true,
        speechBubble: 'Warmest night holding your hand ❤️🔥',
        speechSpeaker: 'girl',
        heartBurstId: s.heartBurstId + 1,
      });
    }
  },

  exitActivity: () => {
    const s = get();
    if (s.mode === 'boat') {
      set({
        mode: 'walk',
        hugging: false,
        hugStatus: 'idle',
        playerPos: [WORLD_POSITIONS.boatDock.x - 1.2, WORLD_POSITIONS.boatDock.z],
        playerYaw: -Math.PI / 2,
      });
    } else if (s.mode === 'balloon') {
      set({
        mode: 'walk',
        hugging: false,
        hugStatus: 'idle',
        playerPos: [WORLD_POSITIONS.balloon.x + 2.2, WORLD_POSITIONS.balloon.z + 1.5],
        playerYaw: 0.8,
      });
    } else if (s.mode === 'ferris') {
      set({
        mode: 'walk',
        hugging: false,
        hugStatus: 'idle',
        playerPos: [WORLD_POSITIONS.ferrisWheel.x - 2.4, WORLD_POSITIONS.ferrisWheel.z + 2.2],
        playerYaw: -0.6,
      });
    } else if (s.mode === 'campfire') {
      set({
        mode: 'walk',
        hugging: false,
        hugStatus: 'idle',
        sofaPose: 'sit',
        playerPos: [WORLD_POSITIONS.sofa.x - 2.2, WORLD_POSITIONS.sofa.z + 1.4],
        playerYaw: -0.6,
      });
    } else {
      set({ mode: 'walk', hugging: false, hugStatus: 'idle' });
    }
  },

  sayLoveMessage: (custom) => {
    const s = get();
    const nextIdx = (s.messageIndex + 1) % LOVE_MESSAGES.length;
    const raw = custom?.trim() || LOVE_MESSAGES[nextIdx];
    const personalized = raw
      .replaceAll('Bubu', s.girlNickname || 'Bubu')
      .replaceAll('Muskan', s.girlName || 'Muskan')
      .replaceAll('Rahul', s.boyName || 'Rahul')
      .replaceAll('2027', s.targetYearLabel || '2027');
    set({
      messageIndex: nextIdx,
      speechBubble: personalized,
      speechSpeaker: s.speechSpeaker === 'boy' ? 'girl' : 'boy',
      heartBurstId: s.heartBurstId + 1,
    });
  },

  clearSpeechBubble: () => set({ speechBubble: null }),
  triggerHeartBurst: () => set((s) => ({ heartBurstId: s.heartBurstId + 1 })),
  triggerFirework: () =>
    set((s) => ({ fireworkId: s.fireworkId + 1, heartBurstId: s.heartBurstId + 1 })),
  toggleSparkler: () => set((s) => ({ sparklerActive: !s.sparklerActive })),

  setSoundEnabled: (soundEnabled) => set({ soundEnabled }),
  setMusicPlaying: (isMusicPlaying) => set({ isMusicPlaying }),
  requestMusicPlay: () =>
    set((s) => ({ soundEnabled: true, musicPlayTrigger: s.musicPlayTrigger + 1 })),
  toggleSound: () =>
    set((s) => {
      // If browser autoplay blocked playback (soundEnabled was true but not actually playing),
      // 1 single click starts playing immediately instead of flipping to false!
      if (!s.isMusicPlaying) {
        return { soundEnabled: true, musicPlayTrigger: s.musicPlayTrigger + 1 };
      }
      return { soundEnabled: false };
    }),
  nextSong: () =>
    set((s) => ({ currentSongIndex: (s.currentSongIndex + 1) % DEFAULT_SONGS.length })),
  prevSong: () =>
    set((s) => ({
      currentSongIndex: (s.currentSongIndex - 1 + DEFAULT_SONGS.length) % DEFAULT_SONGS.length,
    })),
  setSongIndex: (currentSongIndex) => set({ currentSongIndex }),

  setCustomizerOpen: (customizerOpen) => set({ customizerOpen }),
  toggleCustomizer: () => set((s) => ({ customizerOpen: !s.customizerOpen })),
  adjustCameraZoom: (delta) =>
    set((s) => ({ cameraZoom: Math.min(1.75, Math.max(0.55, s.cameraZoom + delta)) })),
  resetCameraView: () => set((s) => ({ cameraResetId: s.cameraResetId + 1, cameraZoom: 1 })),
  requestSnapshot: () => set((s) => ({ snapshotRequestId: s.snapshotRequestId + 1 })),

  addMemoryPhoto: (url, caption = 'Rahul & Bubu ❤️') =>
    set((s) => ({
      memories: [
        ...s.memories,
        { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, url, caption },
      ],
    })),
  removeMemoryPhoto: (id) =>
    set((s) => ({ memories: s.memories.filter((m) => m.id !== id) })),
}));
