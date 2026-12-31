import type { InteractableZone } from './types';

export const ISLAND_RADIUS = 16.5;
export const WALK_RADIUS = 14.2;

/** Shared mutable camera yaw so WASD/Joystick always move relative to camera without React re-renders. */
export const cameraBasis = { yaw: 0 };

/**
 * Single source of truth for ground, woven rug, sofa cushions, and sitting contact math.
 * Both InteractiveRides (sofa mesh) and ChibiCouple (articulated legs/feet/hips) read these exact values.
 */
export const SOFA_METRICS = {
  groundY: 0.38, // Grass top surface
  rugTopY: 0.4, // Woven throw rug top surface where feet rest
  seatWidth: 2.95,
  seatDepth: 0.8,
  seatHeightFromGround: 0.56, // Base + plush cushion compressed contact height
  get seatTopWorldY() {
    return this.groundY + this.seatHeightFromGround; // 0.94
  },
  cushionFrontLocalZ: 0.34,
  backrestFrontLocalZ: -0.32,
  coupleSeatLocalZ: -0.02, // Hips seated squarely on middle of cushion
  coupleSpacingX: 0.36, // Cozy hand-holding closeness
  rotationY: Math.PI * 0.75, // Facing campfire
} as const;

/**
 * Single source of truth for Hot Air Balloon wicker basket & passenger seats (balloon-local coords).
 * Leg math: hip -> knee (0.50 fwd), knee -> boot sole (0.54 down).
 * Therefore seatTopY - floorY = 0.68 - 0.14 = 0.54 (boot soles flush on basket floor!).
 */
export const BALLOON_METRICS = {
  width: 2.2,
  depth: 2.0,
  wallHeight: 0.86,
  floorY: 0.14,
  seatTopY: 0.68,
  seatZ: -0.36,
  cushionFrontZ: -0.02, // Knees bend at +0.14 -> crisp 0.16 clearance in front of cushion!
  backrestZ: -0.66,
  leftSeatX: -0.45,
  rightSeatX: 0.45,
  standHipY: 0.7, // 0.14 floor + 0.56 standing hip height
  standZ: 0.22,
} as const;

/**
 * Single source of truth for Fairy Boat deck & two individual upholstered seats (boat-local coords).
 * seatTopY - floorY = 0.78 - 0.24 = 0.54 (boot soles flush on wooden boat deck!).
 */
export const BOAT_METRICS = {
  floorY: 0.24,
  seatTopY: 0.78,
  seatZ: -0.32,
  cushionFrontZ: 0.02, // Knees bend at +0.18 -> crisp 0.16 clearance in front of cushion!
  backrestZ: -0.62,
  leftSeatX: -0.44,
  rightSeatX: 0.44,
  standHipY: 0.8, // 0.24 floor + 0.56 standing hip height
  standZ: 0.26,
} as const;

export const FERRIS_METRICS = {
  centerY: 5.5,
  radius: 4.1,
  gondolaCount: 8,
  gondolaFloorY: -0.68,
  gondolaSeatTopY: -0.14, // -0.68 + 0.54 = boot soles flush on gondola floor!
  gondolaSeatZ: -0.22,
  leftSeatX: -0.36,
  rightSeatX: 0.36,
  rotationY: -0.45,
} as const;

export interface VehicleTransform {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
}

export const WORLD_POSITIONS = {
  arch: { x: 0, z: 8.6 },
  clockTower: { x: 0, z: -2.2 },
  plazaCenter: { x: 0, z: -0.6 },
  photoBooth: { x: 6.2, z: -7.2 },
  ferrisWheel: { x: 10.6, z: -2.8 },
  balloon: { x: -8.6, z: -3.2 },
  boatDock: { x: 12.6, z: 6.2 },
  boatRest: { x: 15.6, z: 8.6 },
  campfire: { x: 7.4, z: 6.2 },
  sofa: { x: 6.0, z: 7.6 },
  cottageLeft: { x: -7.8, z: -9.8 },
  cottageRight: { x: 1.8, z: -11.2 },
  cottageMarket: { x: -4.2, z: -8.6 },
} as const;

export const INTERACTABLE_ZONES: InteractableZone[] = [
  {
    id: 'arch',
    label: '2026–2027 Arch',
    actionLabel: 'Admire Balloon Arch',
    x: WORLD_POSITIONS.arch.x,
    z: WORLD_POSITIONS.arch.z,
    radius: 3.1,
    icon: 'arch',
    color: '#ff9ebb',
  },
  {
    id: 'clockTower',
    label: 'Clock Tower',
    actionLabel: 'Start 2027 Celebration!',
    x: WORLD_POSITIONS.clockTower.x,
    z: WORLD_POSITIONS.clockTower.z + 2.2,
    radius: 3.4,
    icon: 'tower',
    color: '#ffd166',
  },
  {
    id: 'photoBooth',
    label: '2027 Photo Booth',
    actionLabel: 'Take Memory Photo',
    x: WORLD_POSITIONS.photoBooth.x,
    z: WORLD_POSITIONS.photoBooth.z,
    radius: 3.2,
    icon: 'photo',
    color: '#c77dff',
  },
  {
    id: 'balloon',
    label: 'Hot Air Balloon',
    actionLabel: 'Ride Hot Air Balloon',
    x: WORLD_POSITIONS.balloon.x,
    z: WORLD_POSITIONS.balloon.z,
    radius: 3.4,
    icon: 'balloon',
    color: '#70e1ff',
  },
  {
    id: 'ferris',
    label: 'Ferris Wheel',
    actionLabel: 'Ride Ferris Wheel',
    x: WORLD_POSITIONS.ferrisWheel.x - 1.2,
    z: WORLD_POSITIONS.ferrisWheel.z + 1.8,
    radius: 3.8,
    icon: 'ferris',
    color: '#f472b6',
  },
  {
    id: 'boat',
    label: 'Fairy Boat',
    actionLabel: 'Sail Moonlit Boat',
    x: WORLD_POSITIONS.boatDock.x,
    z: WORLD_POSITIONS.boatDock.z,
    radius: 3.8,
    icon: 'boat',
    color: '#34d399',
  },
  {
    id: 'campfire',
    label: 'Campfire Sofa',
    actionLabel: 'Sit on Sofa by Campfire',
    x: WORLD_POSITIONS.campfire.x,
    z: WORLD_POSITIONS.campfire.z,
    radius: 3.4,
    icon: 'fire',
    color: '#ff9f1c',
  },
];

export const PALM_POSITIONS: Array<[number, number, number, number]> = [
  [-11.8, 0.35, 3.8, 1.08],
  [-12.2, 0.35, -1.8, 0.96],
  [-10.4, 0.35, -8.5, 1.1],
  [-5.2, 0.35, -12.4, 0.95],
  [5.4, 0.35, -11.6, 1.02],
  [10.8, 0.35, -6.5, 1.08],
  [11.4, 0.35, -1.2, 0.92],
  [10.2, 0.35, 10.2, 1.04],
  [-8.6, 0.35, 10.0, 0.94],
  [4.8, 0.35, 11.4, 0.88],
];

export const LAMP_POSITIONS: Array<[number, number]> = [
  [-2.4, 6.2],
  [2.4, 6.2],
  [-3.8, 1.8],
  [3.8, 1.8],
  [-5.8, -5.2],
  [5.4, -4.4],
  [-9.8, -0.4],
  [9.8, 2.2],
  [2.6, 10.6],
  [-5.4, 7.6],
];

export function clampToIsland(x: number, z: number): { x: number; z: number } {
  // Keep outside the clock tower footprint
  const towerDx = x - WORLD_POSITIONS.clockTower.x;
  const towerDz = z - WORLD_POSITIONS.clockTower.z;
  const towerDist = Math.hypot(towerDx, towerDz);
  const towerMin = 2.05;
  if (towerDist < towerMin) {
    const nx = towerDist > 0.001 ? towerDx / towerDist : 0;
    const nz = towerDist > 0.001 ? towerDz / towerDist : 1;
    x = WORLD_POSITIONS.clockTower.x + nx * towerMin;
    z = WORLD_POSITIONS.clockTower.z + nz * towerMin;
  }

  // Keep inside sandy island radius
  const dist = Math.hypot(x, z);
  if (dist > WALK_RADIUS) {
    const scale = WALK_RADIUS / dist;
    x *= scale;
    z *= scale;
  }
  return { x, z };
}
