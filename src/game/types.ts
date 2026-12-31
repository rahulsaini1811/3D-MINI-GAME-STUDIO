export type GameMode = 'walk' | 'boat' | 'balloon' | 'ferris' | 'campfire' | 'celebrate';
export type SofaPose = 'sit' | 'hug' | 'kiss' | 'lap' | 'laying';

export type ZoneId =
  | 'arch'
  | 'clockTower'
  | 'photoBooth'
  | 'balloon'
  | 'ferris'
  | 'boat'
  | 'campfire';

export interface InteractableZone {
  id: ZoneId;
  label: string;
  actionLabel: string;
  x: number;
  z: number;
  radius: number;
  icon: 'arch' | 'tower' | 'photo' | 'balloon' | 'ferris' | 'boat' | 'fire';
  color: string;
}

export interface JoystickInput {
  x: number;
  y: number;
}

export interface UploadedMemory {
  id: string;
  url: string;
  caption: string;
}

export const LOVE_MESSAGES = [
  'I love you Bubu ❤️',
  'Happy New Year 2027! ✨',
  'Muskan, you are my favorite place 💕',
  'Always holding your hand — Rahul & Bubu',
  'Let’s ride the boat together! 🛶',
  'Look at the sky lanterns, Bubu! 🏮',
  'Every memory with you shines 🌟',
];
