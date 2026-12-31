import type * as THREE from 'three';
import type { ResolvedQuality } from '@/config/sceneConfig';

export function isMobileDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const coarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  return /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || (coarsePointer && window.innerWidth < 1024);
}

export function detectQualityTier(): ResolvedQuality {
  if (typeof window === 'undefined') return 'medium';
  if (isMobileDevice()) {
    return window.devicePixelRatio >= 2 && navigator.hardwareConcurrency >= 6 ? 'medium' : 'low';
  }
  const cores = navigator.hardwareConcurrency ?? 4;
  if (cores >= 8) return 'high';
  return 'medium';
}

export function checkWebGLSupport(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    return Boolean(gl);
  } catch {
    return false;
  }
}

export function disposeObject3D(object: THREE.Object3D): void {
  object.traverse((child) => {
    if ('geometry' in child && child.geometry) {
      (child.geometry as THREE.BufferGeometry).dispose();
    }
    if ('material' in child && child.material) {
      const mat = child.material as THREE.Material | THREE.Material[];
      if (Array.isArray(mat)) {
        mat.forEach((m) => m.dispose());
      } else {
        mat.dispose();
      }
    }
  });
}

export function randomRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

/** Deterministic PRNG (Mulberry32) safe to call inside React useMemo/render. */
export function createSeededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
