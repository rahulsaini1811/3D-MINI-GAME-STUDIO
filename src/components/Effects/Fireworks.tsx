import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { randomRange } from '@/utils/device';

interface FireworksProps {
  autoPlay?: boolean;
  triggerCount?: number;
  particlesPerBurst?: number;
  onBurst?: () => void;
}

interface BurstRuntime {
  active: boolean;
  age: number;
  duration: number;
  velocities: Float32Array;
  origin: THREE.Vector3;
}

const MAX_BURSTS = 5;
const COLORS = ['#ffd166', '#ff6b9d', '#70e1ff', '#c77dff', '#ff9f1c', '#a8ff78'];

export function Fireworks({
  autoPlay = true,
  triggerCount = 0,
  particlesPerBurst = 90,
  onBurst,
}: FireworksProps) {
  const timerRef = useRef(0.6);
  const nextIndexRef = useRef(0);
  const lastTriggerRef = useRef(triggerCount);
  const pointsRefs = useRef<
    Array<THREE.Points<THREE.BufferGeometry<THREE.NormalOrGLBufferAttributes>> | null>
  >([]);
  const runtimeRef = useRef<BurstRuntime[]>([]);

  const geometriesAndMaterials = useMemo(() => {
    return Array.from({ length: MAX_BURSTS }, () => {
      const geo = new THREE.BufferGeometry();
      const positions = new Float32Array(particlesPerBurst * 3);
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

      const mat = new THREE.PointsMaterial({
        size: 0.24,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        color: '#ffd166',
      });

      return { geometry: geo, material: mat };
    });
  }, [particlesPerBurst]);

  useEffect(() => {
    runtimeRef.current = Array.from({ length: MAX_BURSTS }, () => ({
      active: false,
      age: 0,
      duration: 2.2,
      velocities: new Float32Array(particlesPerBurst * 3),
      origin: new THREE.Vector3(0, 6, -8),
    }));
  }, [particlesPerBurst]);

  const spawnBurst = useCallback(() => {
    const idx = nextIndexRef.current % MAX_BURSTS;
    nextIndexRef.current += 1;

    const runtime = runtimeRef.current[idx];
    const mesh = pointsRefs.current[idx];
    if (!runtime || !mesh) return;

    runtime.active = true;
    runtime.age = 0;
    runtime.duration = randomRange(1.8, 2.5);
    runtime.origin.set(randomRange(-7.5, 7.5), randomRange(5.6, 9.6), randomRange(-13, -5.5));

    const mat = mesh.material as THREE.PointsMaterial;
    mat.color.set(COLORS[Math.floor(Math.random() * COLORS.length)]);
    mat.opacity = 1;

    const pos = mesh.geometry.attributes.position as THREE.BufferAttribute;
    const posArr = pos.array as Float32Array;
    for (let i = 0; i < particlesPerBurst; i++) {
      posArr[i * 3] = runtime.origin.x;
      posArr[i * 3 + 1] = runtime.origin.y;
      posArr[i * 3 + 2] = runtime.origin.z;

      const u = Math.random();
      const v = Math.random();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      const speed = randomRange(2.4, 5.2);

      runtime.velocities[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
      runtime.velocities[i * 3 + 1] = Math.cos(phi) * speed;
      runtime.velocities[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;
    }
    pos.needsUpdate = true;
    onBurst?.();
  }, [particlesPerBurst, onBurst]);

  useEffect(() => {
    if (triggerCount !== lastTriggerRef.current) {
      lastTriggerRef.current = triggerCount;
      spawnBurst();
    }
  }, [triggerCount, spawnBurst]);

  useEffect(() => {
    return () => {
      geometriesAndMaterials.forEach((item) => {
        item.geometry.dispose();
        item.material.dispose();
      });
    };
  }, [geometriesAndMaterials]);

  useFrame((_, delta) => {
    if (document.hidden) return;
    const dt = Math.min(delta, 0.05);

    if (autoPlay) {
      timerRef.current -= dt;
      if (timerRef.current <= 0) {
        spawnBurst();
        timerRef.current = randomRange(1.4, 2.8);
      }
    }

    for (let bIdx = 0; bIdx < runtimeRef.current.length; bIdx++) {
      const runtime = runtimeRef.current[bIdx];
      const mesh = pointsRefs.current[bIdx];
      if (!runtime || !mesh || !runtime.active) continue;

      const mat = mesh.material as THREE.PointsMaterial;
      runtime.age += dt;
      const progress = runtime.age / runtime.duration;
      if (progress >= 1) {
        runtime.active = false;
        mat.opacity = 0;
        continue;
      }

      const pos = mesh.geometry.attributes.position as THREE.BufferAttribute;
      const arr = pos.array as Float32Array;
      const drag = Math.pow(0.96, dt * 60);

      for (let i = 0; i < particlesPerBurst; i++) {
        const vx = runtime.velocities[i * 3] * drag;
        const vy = runtime.velocities[i * 3 + 1] * drag - 1.85 * dt;
        const vz = runtime.velocities[i * 3 + 2] * drag;

        runtime.velocities[i * 3] = vx;
        runtime.velocities[i * 3 + 1] = vy;
        runtime.velocities[i * 3 + 2] = vz;

        arr[i * 3] += vx * dt;
        arr[i * 3 + 1] += vy * dt;
        arr[i * 3 + 2] += vz * dt;
      }

      pos.needsUpdate = true;
      mat.opacity = Math.max(0, 1 - Math.pow(progress, 1.55));
    }
  });

  return (
    <group name="fireworks-system">
      {geometriesAndMaterials.map((item, idx) => (
        <points
          key={idx}
          ref={(el) => {
            pointsRefs.current[idx] = el;
          }}
          geometry={item.geometry}
          material={item.material}
        />
      ))}
    </group>
  );
}
