import { useEffect, useMemo, useRef, useState } from 'react';
import { Text } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createSeededRandom } from '@/utils/device';
import { createMemoryCardTexture } from '../memoryTextures';
import { usePlayableGameStore } from '../usePlayableGameStore';
import { WORLD_POSITIONS } from '../worldLayout';

function PolaroidFrame({
  index,
  photoUrl,
  orbitRadius,
  baseY,
  angleOffset,
}: {
  index: number;
  photoUrl?: string;
  orbitRadius: number;
  baseY: number;
  angleOffset: number;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const [uploadedTex, setUploadedTex] = useState<THREE.Texture | null>(null);
  const fallbackTex = useMemo(() => createMemoryCardTexture(index), [index]);

  useEffect(() => {
    if (!photoUrl) return;
    const loader = new THREE.TextureLoader();
    let active = true;
    loader.load(photoUrl, (tex) => {
      if (!active) {
        tex.dispose();
        return;
      }
      tex.colorSpace = THREE.SRGBColorSpace;
      setUploadedTex(tex);
    });
    return () => {
      active = false;
    };
  }, [photoUrl]);

  useEffect(() => {
    return () => {
      fallbackTex.dispose();
    };
  }, [fallbackTex]);

  useFrame((state) => {
    if (!meshRef.current) return;
    const t = state.clock.elapsedTime * 0.22 + angleOffset;
    meshRef.current.position.set(
      WORLD_POSITIONS.clockTower.x + Math.cos(t) * orbitRadius,
      baseY + Math.sin(state.clock.elapsedTime * 1.1 + index) * 0.35,
      WORLD_POSITIONS.clockTower.z + Math.sin(t) * orbitRadius * 0.65
    );
    meshRef.current.lookAt(state.camera.position);
  });

  return (
    <mesh ref={meshRef}>
      <planeGeometry args={[1.45, 1.45]} />
      <meshBasicMaterial
        map={photoUrl && uploadedTex ? uploadedTex : fallbackTex}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

function FloatingHearts() {
  const heartBurstId = usePlayableGameStore((s) => s.heartBurstId);
  const mode = usePlayableGameStore((s) => s.mode);
  const lastBurstRef = useRef(heartBurstId);
  const refs = useRef<Array<THREE.Mesh | null>>([]);

  const heartGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0.22);
    s.bezierCurveTo(0, 0.34, -0.25, 0.34, -0.25, 0.12);
    s.bezierCurveTo(-0.25, -0.08, 0, -0.18, 0, -0.32);
    s.bezierCurveTo(0, -0.18, 0.25, -0.08, 0.25, 0.12);
    s.bezierCurveTo(0.25, 0.34, 0, 0.34, 0, 0.22);
    return new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false });
  }, []);

  const hearts = useMemo(() => {
    const rng = createSeededRandom(321);
    return Array.from({ length: 16 }, () => ({
      active: true,
      x: (rng() - 0.5) * 6,
      y: 1.5 + rng() * 6,
      z: (rng() - 0.5) * 6,
      speed: 0.65 + rng() * 0.9,
      phase: rng() * Math.PI * 2,
      scale: 0.55 + rng() * 0.55,
    }));
  }, []);

  useEffect(() => {
    return () => {
      heartGeo.dispose();
    };
  }, [heartGeo]);

  useFrame((state, delta) => {
    const store = usePlayableGameStore.getState();
    const [px, pz] =
      mode === 'campfire'
        ? [WORLD_POSITIONS.campfire.x - 1.5, WORLD_POSITIONS.campfire.z + 1.0]
        : mode === 'balloon'
          ? [WORLD_POSITIONS.balloon.x, WORLD_POSITIONS.balloon.z]
          : store.playerPos;

    if (heartBurstId !== lastBurstRef.current) {
      lastBurstRef.current = heartBurstId;
      hearts.forEach((h, i) => {
        h.x = px + Math.sin(i * 2.1) * 1.1;
        h.y = mode === 'balloon' ? 12.2 : 1.4 + (i % 4) * 0.35;
        h.z = pz + Math.cos(i * 2.1) * 1.1;
      });
    }

    hearts.forEach((h, i) => {
      const mesh = refs.current[i];
      if (!mesh) return;
      h.y += h.speed * delta;
      if (h.y > (mode === 'balloon' ? 18 : 7.5)) {
        h.y = mode === 'balloon' ? 11.5 : 1.2;
        h.x = px + Math.sin(state.clock.elapsedTime + i) * 1.6;
        h.z = pz + Math.cos(state.clock.elapsedTime + i) * 1.6;
      }
      mesh.position.set(h.x + Math.sin(state.clock.elapsedTime * 1.4 + h.phase) * 0.25, h.y, h.z);
      mesh.rotation.y = state.clock.elapsedTime * 0.9 + h.phase;
      const sc = h.scale * (0.85 + Math.sin(state.clock.elapsedTime * 3 + h.phase) * 0.15);
      mesh.scale.set(sc, sc, sc);
    });
  });

  return (
    <group name="floating-pink-hearts">
      {hearts.map((_, i) => (
        <mesh
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          geometry={heartGeo}
        >
          <meshStandardMaterial
            color="#ffb3d1"
            emissive="#ff70a6"
            emissiveIntensity={1.2}
            transparent
            opacity={0.78}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}

function HeartFireworks() {
  const fireworkId = usePlayableGameStore((s) => s.fireworkId);
  const lastIdRef = useRef(fireworkId);
  const pointsRef = useRef<THREE.Points>(null);
  const ageRef = useRef(99);

  const { geometry, baseDirs } = useMemo(() => {
    const count = 90;
    const positions = new Float32Array(count * 3);
    const dirs = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const t = (i / count) * Math.PI * 2;
      // Classic parametric heart outline
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      dirs[i * 3] = hx * 0.16;
      dirs[i * 3 + 1] = hy * 0.16;
      dirs[i * 3 + 2] = Math.sin(t * 3) * 0.25;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return { geometry: geo, baseDirs: dirs };
  }, []);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useFrame((_, delta) => {
    if (fireworkId !== lastIdRef.current) {
      lastIdRef.current = fireworkId;
      ageRef.current = 0;
    }

    if (!pointsRef.current) return;
    const mat = pointsRef.current.material as THREE.PointsMaterial;
    ageRef.current += delta;

    if (ageRef.current > 3.2) {
      mat.opacity = 0;
      return;
    }

    const p = ageRef.current / 3.2;
    const spread = 0.2 + Math.pow(p, 0.55) * 2.2;
    const pos = pointsRef.current.geometry.attributes.position as THREE.BufferAttribute;
    const arr = pos.array as Float32Array;
    for (let i = 0; i < arr.length / 3; i++) {
      arr[i * 3] = WORLD_POSITIONS.clockTower.x + baseDirs[i * 3] * spread;
      arr[i * 3 + 1] = 9.5 + baseDirs[i * 3 + 1] * spread - p * 0.9;
      arr[i * 3 + 2] = WORLD_POSITIONS.clockTower.z - 2.5 + baseDirs[i * 3 + 2] * spread;
    }
    pos.needsUpdate = true;
    mat.opacity = Math.max(0, 1 - Math.pow(p, 1.4));
  });

  return (
    <points ref={pointsRef} geometry={geometry} name="heart-firework">
      <pointsMaterial
        color="#ff7aa2"
        size={0.34}
        transparent
        opacity={0}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

export function RomanticEffects() {
  const showSky2027 = usePlayableGameStore((s) => s.showSky2027);
  const memories = usePlayableGameStore((s) => s.memories);

  const slots = useMemo(
    () =>
      Array.from({ length: 8 }, (_, i) => ({
        index: i,
        angleOffset: (i / 8) * Math.PI * 2,
        orbitRadius: i % 2 === 0 ? 5.6 : 4.2,
        baseY: 5.8 + (i % 3) * 1.45,
      })),
    []
  );

  return (
    <group name="romantic-effects">
      {showSky2027 && (
        <group position={[WORLD_POSITIONS.clockTower.x, 10.6, WORLD_POSITIONS.clockTower.z]}>
          <Text
            fontSize={2.4}
            color="#fffbe6"
            outlineWidth={0.09}
            outlineColor="#ff9ebb"
            anchorX="center"
            anchorY="middle"
            letterSpacing={0.14}
          >
            2027
          </Text>
        </group>
      )}

      {/* Orbiting 3D Polaroid Memories around the Clock Tower */}
      {slots.map((slot) => (
        <PolaroidFrame
          key={slot.index}
          index={slot.index}
          photoUrl={memories[slot.index % Math.max(1, memories.length)]?.url}
          orbitRadius={slot.orbitRadius}
          baseY={slot.baseY}
          angleOffset={slot.angleOffset}
        />
      ))}

      <FloatingHearts />
      <HeartFireworks />
    </group>
  );
}
