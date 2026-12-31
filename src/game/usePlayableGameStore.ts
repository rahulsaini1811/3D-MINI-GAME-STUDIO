import { create } from 'zustand';
import {
  type GameMode,
  type JoystickInput,
  LOVE_MESSAGES,
  type UploadedMemory,
  type ZoneId,
} from './types';
import { WORLD_POSITIONS } from './worldLayout';

interface PlayableGameState {
  // Character personalization (exact user request)
  boyName: string;
  girlName: string;
  girlNickname: string;
  showNicknamePrimary: boolean;

  // Player state
  playerPos: [number, number];
  playerYaw: number;
  isMoving: boolean;
  holdingHands: boolean;
  dancing: boolean;
  mode: GameMode;
  joystick: JoystickInput;

  // Interactive world state
  nearbyZone: ZoneId | null;
  visitedMemories: ZoneId[];
  triedRides: ZoneId[];
  playActions: string[];

  // Social & celebration state
  speechBubble: string | null;
  speechSpeaker: 'boy' | 'girl';
  messageIndex: number;
  heartBurstId: number;
  fireworkId: number;
  showSky2027: boolean;
  sparklerActive: boolean;

  // Camera & UI
  customizerOpen: boolean;
  soundEnabled: boolean;
  cameraZoom: number;
  snapshotRequestId: number;

  // User-uploaded photos for the 3D memory globe & polaroids
  memories: UploadedMemory[];

  // Actions
  setBoyName: (name: string) => void;
  setGirlName: (name: string) => void;
  setGirlNickname: (nick: string) => void;
  setShowNicknamePrimary: (show: boolean) => void;

  setPlayerTransform: (x: number, z: number, yaw: number, moving: boolean) => void;
  teleportTo: (x: number, z: number, yaw?: number) => void;
  setJoystick: (x: number, y: number) => void;
  setNearbyZone: (zone: ZoneId | null) => void;
  setMode: (mode: GameMode) => void;
  toggleHoldingHands: () => void;
  toggleDancing: () => void;

  interactWithZone: (zone: ZoneId) => void;
  exitActivity: () => void;

  sayLoveMessage: (custom?: string) => void;
  clearSpeechBubble: () => void;
  triggerHeartBurst: () => void;
  triggerFirework: () => void;
  toggleSky2027: () => void;
  toggleSparkler: () => void;

  setCustomizerOpen: (open: boolean) => void;
  toggleCustomizer: () => void;
  toggleSound: () => void;
  adjustCameraZoom: (delta: number) => void;
  requestSnapshot: () => void;

  addMemoryPhoto: (url: string, caption?: string) => void;
  removeMemoryPhoto: (id: string) => void;
}

const addUnique = <T extends string>(arr: T[], item: T): T[] =>
  arr.includes(item) ? arr : [...arr, item];

export const usePlayableGameStore = create<PlayableGameState>((set, get) => ({
  boyName: 'Rahul',
  girlName: 'Muskan',
  girlNickname: 'Bubu',
  showNicknamePrimary: true,

  playerPos: [0, 10.6],
  playerYaw: Math.PI,
  isMoving: false,
  holdingHands: true,
  dancing: false,
  mode: 'walk',
  joystick: { x: 0, y: 0 },

  nearbyZone: null,
  visitedMemories: [],
  triedRides: [],
  playActions: [],

  speechBubble: 'I love you Bubu ❤️',
  speechSpeaker: 'boy',
  messageIndex: 0,
  heartBurstId: 1,
  fireworkId: 0,
  showSky2027: true,
  sparklerActive: true,

  customizerOpen: false,
  soundEnabled: false,
  cameraZoom: 1,
  snapshotRequestId: 0,

  memories: [],

  setBoyName: (boyName) => set({ boyName }),
  setGirlName: (girlName) => set({ girlName }),
  setGirlNickname: (girlNickname) => set({ girlNickname }),
  setShowNicknamePrimary: (showNicknamePrimary) => set({ showNicknamePrimary }),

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
  toggleHoldingHands: () =>
    set((s) => ({
      holdingHands: !s.holdingHands,
      playActions: addUnique(s.playActions, 'hands'),
      speechBubble: !s.holdingHands ? 'Holding your hand forever 💕' : 'Right beside you!',
      speechSpeaker: 'girl',
    })),
  toggleDancing: () =>
    set((s) => ({
      dancing: !s.dancing,
      mode: 'walk',
      heartBurstId: !s.dancing ? s.heartBurstId + 1 : s.heartBurstId,
      playActions: addUnique(s.playActions, 'dance'),
      speechBubble: !s.dancing ? 'Dance with me Bubu! 🎶' : null,
      speechSpeaker: 'boy',
    })),

  interactWithZone: (zone) => {
    const s = get();
    if (zone === 'arch') {
      set({
        visitedMemories: addUnique(s.visitedMemories, 'arch'),
        playActions: addUnique(s.playActions, 'arch'),
        speechBubble: `Welcome to 2027, ${s.girlNickname}! 🎉`,
        speechSpeaker: 'boy',
        heartBurstId: s.heartBurstId + 1,
        fireworkId: s.fireworkId + 1,
      });
    } else if (zone === 'photoBooth') {
      set({
        visitedMemories: addUnique(s.visitedMemories, 'photoBooth'),
        playActions: addUnique(s.playActions, 'photo'),
        speechBubble: 'Smile Bubu! Best memory ever 📸',
        speechSpeaker: 'girl',
        heartBurstId: s.heartBurstId + 1,
        snapshotRequestId: s.snapshotRequestId + 1,
      });
    } else if (zone === 'clockTower') {
      set({
        mode: 'celebrate',
        showSky2027: true,
        visitedMemories: addUnique(s.visitedMemories, 'clockTower'),
        playActions: addUnique(s.playActions, 'celebrate'),
        speechBubble: `Happy New Year 2027, ${s.girlName} (${s.girlNickname})! 💖`,
        speechSpeaker: 'boy',
        heartBurstId: s.heartBurstId + 1,
        fireworkId: s.fireworkId + 1,
      });
    } else if (zone === 'balloon') {
      set({
        mode: 'balloon',
        triedRides: addUnique(s.triedRides, 'balloon'),
        playActions: addUnique(s.playActions, 'balloon'),
        speechBubble: 'Look how tiny the island is! 🎈',
        speechSpeaker: 'girl',
        heartBurstId: s.heartBurstId + 1,
      });
    } else if (zone === 'boat') {
      set({
        mode: 'boat',
        triedRides: addUnique(s.triedRides, 'boat'),
        playActions: addUnique(s.playActions, 'boat'),
        speechBubble: 'Moonlit boat ride with my Bubu 🌙',
        speechSpeaker: 'boy',
        heartBurstId: s.heartBurstId + 1,
      });
    } else if (zone === 'campfire') {
      set({
        mode: 'campfire',
        playActions: addUnique(s.playActions, 'campfire'),
        speechBubble: 'Warmest night with you ❤️🔥',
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
        playerPos: [WORLD_POSITIONS.boatDock.x - 1.2, WORLD_POSITIONS.boatDock.z],
        playerYaw: -Math.PI / 2,
      });
    } else if (s.mode === 'balloon') {
      set({
        mode: 'walk',
        playerPos: [WORLD_POSITIONS.balloon.x + 2.2, WORLD_POSITIONS.balloon.z + 1.5],
        playerYaw: 0.8,
      });
    } else if (s.mode === 'campfire') {
      set({
        mode: 'walk',
        playerPos: [WORLD_POSITIONS.campfire.x - 2.1, WORLD_POSITIONS.campfire.z + 1.2],
        playerYaw: -0.6,
      });
    } else {
      set({ mode: 'walk' });
    }
  },

  sayLoveMessage: (custom) => {
    const s = get();
    const nextIdx = (s.messageIndex + 1) % LOVE_MESSAGES.length;
    const raw = custom?.trim() || LOVE_MESSAGES[nextIdx];
    const personalized = raw
      .replaceAll('Bubu', s.girlNickname || 'Bubu')
      .replaceAll('Muskan', s.girlName || 'Muskan')
      .replaceAll('Rahul', s.boyName || 'Rahul');
    set({
      messageIndex: nextIdx,
      speechBubble: personalized,
      speechSpeaker: s.speechSpeaker === 'boy' ? 'girl' : 'boy',
      heartBurstId: s.heartBurstId + 1,
      playActions: addUnique(s.playActions, 'love'),
    });
  },

  clearSpeechBubble: () => set({ speechBubble: null }),
  triggerHeartBurst: () => set((s) => ({ heartBurstId: s.heartBurstId + 1 })),
  triggerFirework: () =>
    set((s) => ({
      fireworkId: s.fireworkId + 1,
      heartBurstId: s.heartBurstId + 1,
      playActions: addUnique(s.playActions, 'firework'),
    })),
  toggleSky2027: () => set((s) => ({ showSky2027: !s.showSky2027 })),
  toggleSparkler: () => set((s) => ({ sparklerActive: !s.sparklerActive })),

  setCustomizerOpen: (customizerOpen) => set({ customizerOpen }),
  toggleCustomizer: () => set((s) => ({ customizerOpen: !s.customizerOpen })),
  toggleSound: () => set((s) => ({ soundEnabled: !s.soundEnabled })),
  adjustCameraZoom: (delta) =>
    set((s) => ({ cameraZoom: Math.min(1.85, Math.max(0.55, s.cameraZoom + delta)) })),
  requestSnapshot: () => set((s) => ({ snapshotRequestId: s.snapshotRequestId + 1 })),

  addMemoryPhoto: (url, caption = 'Rahul & Bubu ❤️') =>
    set((s) => ({
      memories: [
        ...s.memories,
        { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, url, caption },
      ],
    })),
  removeMemoryPhoto: (id) => set((s) => ({ memories: s.memories.filter((m) => m.id !== id) })),
}));
