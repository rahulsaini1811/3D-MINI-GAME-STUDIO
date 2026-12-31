import * as THREE from 'three';
import { createSeededRandom } from '@/utils/device';

export interface PBRMapSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
}

function configureTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isColor: boolean
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  return tex;
}

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

/**
 * Woven off-white linen/bouclé sofa fabric PBR maps with soft stitching warmth.
 */
export function createSofaFabricPBR(size: number, repeat = 3): PBRMapSet {
  const rng = createSeededRandom(101);
  const [colC, colCtx] = makeCanvas(size);
  const [bmpC, bmpCtx] = makeCanvas(size);
  const [rghC, rghCtx] = makeCanvas(size);

  colCtx.fillStyle = '#ede8e0';
  colCtx.fillRect(0, 0, size, size);
  bmpCtx.fillStyle = '#808080';
  bmpCtx.fillRect(0, 0, size, size);
  rghCtx.fillStyle = '#dcdcdc'; // ~0.86 roughness
  rghCtx.fillRect(0, 0, size, size);

  const step = Math.max(2, Math.floor(size / 64));
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const checker = ((x / step + y / step) & 1) === 0;
      const noise = (rng() - 0.5) * 14;
      const base = checker ? 236 : 223;
      const r = Math.min(255, Math.max(0, base + noise));
      const g = Math.min(255, Math.max(0, base - 4 + noise));
      const b = Math.min(255, Math.max(0, base - 10 + noise));
      colCtx.fillStyle = `rgb(${r},${g},${b})`;
      colCtx.fillRect(x, y, step, step);

      const bv = checker ? 156 : 102;
      bmpCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bmpCtx.fillRect(x, y, step, step);

      const rv = checker ? 218 : 235;
      rghCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rghCtx.fillRect(x, y, step, step);
    }
  }

  const map = configureTexture(colC, repeat, repeat, true);
  const bumpMap = configureTexture(bmpC, repeat, repeat, false);
  const roughnessMap = configureTexture(rghC, repeat, repeat, false);
  return {
    map,
    bumpMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
}

/**
 * Detailed beach sand PBR texture with subtle wind ripples and mineral grains.
 */
export function createBeachSandPBR(size: number, repeat = 7): PBRMapSet {
  const rng = createSeededRandom(202);
  const [colC, colCtx] = makeCanvas(size);
  const [bmpC, bmpCtx] = makeCanvas(size);
  const [rghC, rghCtx] = makeCanvas(size);

  colCtx.fillStyle = '#c8ae82';
  colCtx.fillRect(0, 0, size, size);
  bmpCtx.fillStyle = '#808080';
  bmpCtx.fillRect(0, 0, size, size);
  rghCtx.fillStyle = '#eaeaea';
  rghCtx.fillRect(0, 0, size, size);

  // Subtle wind-blown ripple bands
  for (let y = 0; y < size; y += 2) {
    const ripple = Math.sin((y / size) * Math.PI * 16) * 8;
    const tone = Math.round(128 + ripple * 2.4);
    bmpCtx.fillStyle = `rgb(${tone},${tone},${tone})`;
    bmpCtx.fillRect(0, y, size, 2);

    const rr = Math.min(255, Math.max(0, 198 + ripple));
    const rg = Math.min(255, Math.max(0, 173 + ripple * 0.9));
    const rb = Math.min(255, Math.max(0, 132 + ripple * 0.7));
    colCtx.fillStyle = `rgb(${rr},${rg},${rb})`;
    colCtx.fillRect(0, y, size, 2);
  }

  // Fine mineral grain speckles
  const specks = Math.min(18000, size * 24);
  for (let i = 0; i < specks; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const bright = rng() > 0.5;
    colCtx.fillStyle = bright ? 'rgba(244, 229, 196, 0.28)' : 'rgba(128, 102, 70, 0.25)';
    colCtx.fillRect(x, y, 2, 2);
    bmpCtx.fillStyle = bright ? 'rgba(215,215,215,0.22)' : 'rgba(65,65,65,0.22)';
    bmpCtx.fillRect(x, y, 2, 2);
    rghCtx.fillStyle = bright ? 'rgba(255,255,255,0.18)' : 'rgba(210,210,210,0.18)';
    rghCtx.fillRect(x, y, 2, 2);
  }

  const map = configureTexture(colC, repeat, repeat, true);
  const bumpMap = configureTexture(bmpC, repeat, repeat, false);
  const roughnessMap = configureTexture(rghC, repeat, repeat, false);
  return {
    map,
    bumpMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
}

/**
 * Rich organic coastal meadow grass PBR texture.
 */
export function createGrassPBR(size: number, repeat = 6): PBRMapSet {
  const rng = createSeededRandom(303);
  const [colC, colCtx] = makeCanvas(size);
  const [bmpC, bmpCtx] = makeCanvas(size);
  const [rghC, rghCtx] = makeCanvas(size);

  colCtx.fillStyle = '#385c37';
  colCtx.fillRect(0, 0, size, size);
  bmpCtx.fillStyle = '#7c7c7c';
  bmpCtx.fillRect(0, 0, size, size);
  rghCtx.fillStyle = '#e5e5e5';
  rghCtx.fillRect(0, 0, size, size);

  const strokes = Math.min(12000, size * 18);
  const shades = ['#2e4d2e', '#3e6638', '#4a723d', '#2b4528', '#52733e'];
  for (let i = 0; i < strokes; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const len = 3 + rng() * 7;
    const ang = (rng() - 0.5) * 0.7;
    colCtx.strokeStyle = shades[Math.floor(rng() * shades.length)];
    colCtx.lineWidth = 1.4;
    colCtx.beginPath();
    colCtx.moveTo(x, y);
    colCtx.lineTo(x + Math.sin(ang) * len, y - Math.cos(ang) * len);
    colCtx.stroke();

    const bv = 90 + Math.floor(rng() * 120);
    bmpCtx.strokeStyle = `rgb(${bv},${bv},${bv})`;
    bmpCtx.beginPath();
    bmpCtx.moveTo(x, y);
    bmpCtx.lineTo(x + Math.sin(ang) * len, y - Math.cos(ang) * len);
    bmpCtx.stroke();
  }

  const map = configureTexture(colC, repeat, repeat, true);
  const bumpMap = configureTexture(bmpC, repeat, repeat, false);
  const roughnessMap = configureTexture(rghC, repeat, repeat, false);
  return {
    map,
    bumpMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
}

/**
 * Ringed fibrous palm bark PBR maps.
 */
export function createPalmBarkPBR(size: number): PBRMapSet {
  const rng = createSeededRandom(404);
  const [colC, colCtx] = makeCanvas(size);
  const [bmpC, bmpCtx] = makeCanvas(size);
  const [rghC, rghCtx] = makeCanvas(size);

  colCtx.fillStyle = '#5c422c';
  colCtx.fillRect(0, 0, size, size);
  bmpCtx.fillStyle = '#808080';
  bmpCtx.fillRect(0, 0, size, size);
  rghCtx.fillStyle = '#ededed';
  rghCtx.fillRect(0, 0, size, size);

  const rings = 24;
  for (let i = 0; i < rings; i++) {
    const y = (i / rings) * size;
    const h = size / rings;
    const shade = 70 + Math.floor(rng() * 34);
    colCtx.fillStyle = `rgb(${shade + 18}, ${shade - 2}, ${shade - 24})`;
    colCtx.fillRect(0, y, size, h * 0.72);
    colCtx.fillStyle = 'rgba(34, 21, 12, 0.58)';
    colCtx.fillRect(0, y + h * 0.72, size, h * 0.28);

    bmpCtx.fillStyle = 'rgb(185,185,185)';
    bmpCtx.fillRect(0, y, size, h * 0.65);
    bmpCtx.fillStyle = 'rgb(52,52,52)';
    bmpCtx.fillRect(0, y + h * 0.65, size, h * 0.35);
  }

  // Vertical bark fissures
  for (let i = 0; i < 180; i++) {
    const x = rng() * size;
    colCtx.fillStyle = 'rgba(38, 26, 16, 0.3)';
    colCtx.fillRect(x, 0, 1.5, size);
  }

  const map = configureTexture(colC, 1, 2, true);
  const bumpMap = configureTexture(bmpC, 1, 2, false);
  const roughnessMap = configureTexture(rghC, 1, 2, false);
  return {
    map,
    bumpMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
}

/**
 * Alpha-tested feathery palm frond leaflet texture so palms look natural instead of flat cones.
 */
export function createPalmFrondTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512);
  ctx.clearRect(0, 0, 512, 512);

  // Central spine stem
  ctx.strokeStyle = '#3d6e2e';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(256, 505);
  ctx.lineTo(256, 18);
  ctx.stroke();

  const rng = createSeededRandom(505);
  const pairs = 28;
  for (let i = 0; i < pairs; i++) {
    const t = i / (pairs - 1);
    const y = 485 - t * 445;
    const taper = Math.sin(Math.pow(t, 0.72) * Math.PI);
    const len = 34 + taper * 195;

    for (const side of [-1, 1]) {
      const green = 78 + Math.floor(rng() * 38 + t * 24);
      ctx.fillStyle = `rgb(${44 + Math.floor(rng() * 18)}, ${green}, ${34 + Math.floor(rng() * 12)})`;
      ctx.beginPath();
      ctx.moveTo(256, y);
      ctx.quadraticCurveTo(256 + side * len * 0.55, y - 16, 256 + side * len, y - 34);
      ctx.quadraticCurveTo(256 + side * len * 0.5, y + 6, 256, y + 10);
      ctx.closePath();
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Soft woven wool knit texture for Muskan's beanie & scarf and cozy blankets.
 */
export function createKnitTexture(baseHex: string, size = 256): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(size);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  const cols = 16;
  const rows = 16;
  const cw = size / cols;
  const ch = size / rows;
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const x = col * cw;
      const y = r * ch;
      ctx.beginPath();
      ctx.moveTo(x + 2, y + 2);
      ctx.lineTo(x + cw / 2, y + ch - 2);
      ctx.lineTo(x + cw - 2, y + 2);
      ctx.stroke();
    }
  }
  return configureTexture(c, 3, 2, true);
}

/**
 * Natural weathered firewood / cedar log bark texture.
 */
export function createWoodLogPBR(size: number): PBRMapSet {
  const rng = createSeededRandom(606);
  const [colC, colCtx] = makeCanvas(size);
  const [bmpC, bmpCtx] = makeCanvas(size);
  const [rghC, rghCtx] = makeCanvas(size);

  colCtx.fillStyle = '#4e3524';
  colCtx.fillRect(0, 0, size, size);
  bmpCtx.fillStyle = '#808080';
  bmpCtx.fillRect(0, 0, size, size);
  rghCtx.fillStyle = '#f0f0f0';
  rghCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 240; i++) {
    const x = rng() * size;
    const w = 1 + rng() * 5;
    const v = 42 + Math.floor(rng() * 44);
    colCtx.fillStyle = `rgb(${v + 24}, ${v + 4}, ${v - 14})`;
    colCtx.fillRect(x, 0, w, size);
    const b = 55 + Math.floor(rng() * 145);
    bmpCtx.fillStyle = `rgb(${b},${b},${b})`;
    bmpCtx.fillRect(x, 0, w, size);
  }

  const map = configureTexture(colC, 1, 1, true);
  const bumpMap = configureTexture(bmpC, 1, 1, false);
  const roughnessMap = configureTexture(rghC, 1, 1, false);
  return {
    map,
    bumpMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
}

/**
 * Cozy woven bohemian throw rug under the white sofa.
 */
export function createWovenRugTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512);
  ctx.fillStyle = '#d9cbb8';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle woven horizontal stripes
  for (let y = 0; y < 512; y += 8) {
    ctx.fillStyle = y % 16 === 0 ? 'rgba(255,250,242,0.4)' : 'rgba(130,108,86,0.16)';
    ctx.fillRect(0, y, 512, 4);
  }
  // Soft border bands
  ctx.strokeStyle = '#9f6b56';
  ctx.lineWidth = 14;
  ctx.strokeRect(28, 28, 456, 456);
  ctx.strokeStyle = '#c4a484';
  ctx.lineWidth = 6;
  ctx.strokeRect(52, 52, 408, 408);

  // Subtle center diamond pattern
  ctx.strokeStyle = 'rgba(120, 82, 66, 0.35)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 4; i++) {
    const cx = 140 + i * 76;
    ctx.beginPath();
    ctx.moveTo(cx, 224);
    ctx.lineTo(cx + 28, 256);
    ctx.lineTo(cx, 288);
    ctx.lineTo(cx - 28, 256);
    ctx.closePath();
    ctx.stroke();
  }

  return configureTexture(c, 1, 1, true);
}

/**
 * Cratered lunar surface texture so the big moon looks atmospheric and photographic instead of flat.
 */
export function createMoonTexture(): THREE.CanvasTexture {
  const rng = createSeededRandom(707);
  const [c, ctx] = makeCanvas(512);

  const base = ctx.createRadialGradient(230, 210, 40, 256, 256, 256);
  base.addColorStop(0, '#fffdf5');
  base.addColorStop(0.65, '#f2e8cf');
  base.addColorStop(1, '#d6ccb4');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);

  // Soft lunar maria (darker smooth plains)
  for (let i = 0; i < 14; i++) {
    const x = 90 + rng() * 332;
    const y = 90 + rng() * 332;
    const r = 28 + rng() * 68;
    const grad = ctx.createRadialGradient(x, y, 4, x, y, r);
    grad.addColorStop(0, 'rgba(148, 140, 128, 0.32)');
    grad.addColorStop(1, 'rgba(148, 140, 128, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine craters
  for (let i = 0; i < 65; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const r = 4 + rng() * 18;
    ctx.fillStyle = 'rgba(165, 155, 138, 0.2)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 252, 240, 0.28)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Hand-woven rattan wicker basket PBR maps (color + bump + roughness) for the hot air balloon basket.
 */
export function createWickerBasketPBR(size: number): PBRMapSet {
  const rng = createSeededRandom(808);
  const [colC, colCtx] = makeCanvas(size);
  const [bmpC, bmpCtx] = makeCanvas(size);
  const [rghC, rghCtx] = makeCanvas(size);

  colCtx.fillStyle = '#5c3c22';
  colCtx.fillRect(0, 0, size, size);
  bmpCtx.fillStyle = '#404040';
  bmpCtx.fillRect(0, 0, size, size);
  rghCtx.fillStyle = '#d8d8d8';
  rghCtx.fillRect(0, 0, size, size);

  const cols = 12;
  const rows = 16;
  const cw = size / cols;
  const ch = size / rows;

  // Vertical wicker ribs
  for (let c = 0; c < cols; c++) {
    const shade = 108 + Math.floor(rng() * 24);
    colCtx.fillStyle = `rgb(${shade + 26}, ${shade - 4}, ${shade - 36})`;
    colCtx.fillRect(c * cw + cw * 0.14, 0, cw * 0.72, size);
    bmpCtx.fillStyle = 'rgb(165,165,165)';
    bmpCtx.fillRect(c * cw + cw * 0.14, 0, cw * 0.72, size);
  }

  // Horizontal woven strands alternating over/under
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const over = (r + c) % 2 === 0;
      const shade = over ? 148 + Math.floor(rng() * 26) : 112 + Math.floor(rng() * 20);
      colCtx.fillStyle = `rgb(${shade + 28}, ${shade - 6}, ${shade - 44})`;
      colCtx.fillRect(c * cw, r * ch + ch * 0.15, cw, ch * 0.7);
      // Soft shadow crease between rows
      colCtx.fillStyle = 'rgba(32, 18, 8, 0.45)';
      colCtx.fillRect(c * cw, r * ch + ch * 0.85, cw, ch * 0.15);

      const bv = over ? 225 : 105;
      bmpCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bmpCtx.fillRect(c * cw, r * ch + ch * 0.15, cw, ch * 0.7);
      rghCtx.fillStyle = over ? 'rgb(205,205,205)' : 'rgb(238,238,238)';
      rghCtx.fillRect(c * cw, r * ch + ch * 0.15, cw, ch * 0.7);
    }
  }

  const map = configureTexture(colC, 2, 1, true);
  const bumpMap = configureTexture(bmpC, 2, 1, false);
  const roughnessMap = configureTexture(rghC, 2, 1, false);
  return {
    map,
    bumpMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
}

/**
 * Classic warm honey-amber clinker plank wooden rowboat PBR maps matching the user's reference boat.
 */
export function createBoatWoodPlanksPBR(size: number): PBRMapSet {
  const rng = createSeededRandom(909);
  const [colC, colCtx] = makeCanvas(size);
  const [bmpC, bmpCtx] = makeCanvas(size);
  const [rghC, rghCtx] = makeCanvas(size);

  colCtx.fillStyle = '#c47a32';
  colCtx.fillRect(0, 0, size, size);
  bmpCtx.fillStyle = '#909090';
  bmpCtx.fillRect(0, 0, size, size);
  rghCtx.fillStyle = '#a8a8a8';
  rghCtx.fillRect(0, 0, size, size);

  const planks = 6;
  const ph = size / planks;
  const baseColors = ['#d9893e', '#cc7c32', '#df9247', '#c2712c', '#d4843a', '#ba6a28'];

  for (let i = 0; i < planks; i++) {
    const y = i * ph;
    const grad = colCtx.createLinearGradient(0, y, 0, y + ph);
    grad.addColorStop(0, baseColors[i % baseColors.length]);
    grad.addColorStop(0.84, '#b86826');
    grad.addColorStop(1, '#7c3f14');
    colCtx.fillStyle = grad;
    colCtx.fillRect(0, y, size, ph);

    // Subtle horizontal wood grain streaks
    for (let g = 0; g < 18; g++) {
      const gy = y + rng() * (ph - 4);
      colCtx.fillStyle = rng() > 0.5 ? 'rgba(255, 210, 150, 0.14)' : 'rgba(92, 46, 16, 0.16)';
      colCtx.fillRect(0, gy, size, 1.5);
    }

    // Raised lapstrake plank edge in bump map
    const bGrad = bmpCtx.createLinearGradient(0, y, 0, y + ph);
    bGrad.addColorStop(0, '#c8c8c8');
    bGrad.addColorStop(0.88, '#929292');
    bGrad.addColorStop(1, '#282828');
    bmpCtx.fillStyle = bGrad;
    bmpCtx.fillRect(0, y, size, ph);

    // Dark plank seam line
    colCtx.fillStyle = 'rgba(72, 34, 10, 0.72)';
    colCtx.fillRect(0, y + ph - 3, size, 3);
  }

  const map = configureTexture(colC, 2, 1, true);
  const bumpMap = configureTexture(bmpC, 2, 1, false);
  const roughnessMap = configureTexture(rghC, 2, 1, false);
  return {
    map,
    bumpMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
}

/**
 * Soft radial alpha sprite for smoke wisps and glowing embers.
 */
export function createSoftGlowSprite(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128);
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.55)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}
