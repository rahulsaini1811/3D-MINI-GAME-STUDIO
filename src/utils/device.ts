import type * as THREE from 'three';
import type { ResolvedQuality } from '@/config/sceneConfig';

export function isMobileDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const coarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  return /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || (coarsePointer && window.innerWidth < 1024);
}

/**
 * Inspects actual WebGL GPU renderer string (not only UA), devicePixelRatio,
 * hardwareConcurrency, and viewport size to pick an appropriate initial profile.
 */
export function detectQualityTier(): ResolvedQuality {
  if (typeof window === 'undefined') return 'medium';

  const mobile = isMobileDevice();
  const cores = navigator.hardwareConcurrency ?? 4;
  let rendererStr = '';

  try {
    const canvas = document.createElement('canvas');
    const gl = (canvas.getContext('webgl2') ||
      canvas.getContext('webgl')) as WebGLRenderingContext | null;
    if (gl) {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      if (dbg) {
        rendererStr = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '').toLowerCase();
      }
      // Dispose temporary context quickly
      const lose = gl.getExtension('WEBGL_lose_context');
      lose?.loseContext();
    }
  } catch {
    rendererStr = '';
  }

  const isSoftware = /swiftshader|llvmpipe|software/.test(rendererStr);
  const isDiscreteGPU = /rtx|gtx|radeon rx|arc a|apple m[1-9]|metal/.test(rendererStr);
  const isLowMobileGPU = /mali-g5|mali-g3|adreno [45]|powervr|intel hd|intel uhd 6/.test(
    rendererStr
  );

  if (isSoftware) return 'medium';
  if (isDiscreteGPU && !mobile) return 'high';
  if (mobile) {
    if (isLowMobileGPU || cores <= 4) return 'low';
    return window.devicePixelRatio >= 2 && cores >= 6 ? 'medium' : 'low';
  }
  if (isLowMobileGPU) return 'medium';
  return cores >= 8 ? 'high' : 'medium';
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
