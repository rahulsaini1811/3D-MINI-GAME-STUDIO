import { useMemo, useRef } from 'react';
import { Text } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';
import { createSeededRandom } from '@/utils/device';
import { usePlayableGameStore } from '../usePlayableGameStore';
import { ISLAND_RADIUS, LAMP_POSITIONS, PALM_POSITIONS, WORLD_POSITIONS } from '../worldLayout';

function StylizedPalm({ pos, scale }: { pos: [number, number, number]; scale: number }) {
  const crownRef = useRef<THREE.Group>(null);
  const offset = pos[0] * 0.7 + pos[2] * 0.4;

  useFrame((state) => {
    if (!crownRef.current) return;
    crownRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.9 + offset) * 0.05;
  });

  return (
    <group position={pos} scale={scale}>
      <mesh position={[0, 1.35, 0]} rotation={[0.04, 0, -0.06]} castShadow>
        <cylinderGeometry args={[0.14, 0.24, 2.7, 7]} />
        <meshStandardMaterial color="#755033" roughness={0.95} flatShading />
      </mesh>
      <mesh position={[0.12, 3.25, 0.05]} rotation={[0.05, 0, -0.14]} castShadow>
        <cylinderGeometry args={[0.1, 0.14, 1.5, 7]} />
        <meshStandardMaterial color="#835939" roughness={0.95} flatShading />
      </mesh>
      <group ref={crownRef} position={[0.24, 3.95, 0.1]}>
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const a = (i / 6) * Math.PI * 2;
          return (
            <mesh
              key={i}
              rotation={[0.52, a, 0]}
              position={[Math.sin(a) * 0.92, -0.1, Math.cos(a) * 0.92]}
              scale={[0.48, 0.1, 1.38]}
              castShadow
            >
              <coneGeometry args={[0.75, 1.65, 5]} />
              <meshStandardMaterial color={i % 2 === 0 ? '#2f8f46' : '#57ab3d'} flatShading />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

function StreetLamp({ position }: { position: [number, number] }) {
  return (
    <group position={[position[0], 0.36, position[1]]}>
      <mesh position={[0, 1.25, 0]} castShadow>
        <cylinderGeometry args={[0.045, 0.07, 2.5, 6]} />
        <meshStandardMaterial color="#2a3140" metalness={0.65} roughness={0.4} />
      </mesh>
      <mesh position={[0, 2.62, 0]}>
        <sphereGeometry args={[0.2, 12, 12]} />
        <meshStandardMaterial
          color="#fff9e6"
          emissive="#ffdf9e"
          emissiveIntensity={2.1}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

function Cottage({
  position,
  rotationY = 0,
  wallColor,
  roofColor,
}: {
  position: [number, number, number];
  rotationY?: number;
  wallColor: string;
  roofColor: string;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 1.15, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.8, 2.3, 2.4]} />
        <meshStandardMaterial color={wallColor} roughness={0.85} />
      </mesh>
      <mesh position={[0, 2.85, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[2.35, 1.35, 4]} />
        <meshStandardMaterial color={roofColor} roughness={0.78} flatShading />
      </mesh>
      <mesh position={[0, 0.72, 1.22]}>
        <boxGeometry args={[0.68, 1.35, 0.08]} />
        <meshStandardMaterial color="#5e3a24" />
      </mesh>
      <mesh position={[-0.82, 1.35, 1.22]}>
        <boxGeometry args={[0.56, 0.56, 0.08]} />
        <meshStandardMaterial
          color="#fff3c4"
          emissive="#ffcf70"
          emissiveIntensity={1.25}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0.82, 1.35, 1.22]}>
        <boxGeometry args={[0.56, 0.56, 0.08]} />
        <meshStandardMaterial
          color="#fff3c4"
          emissive="#ffcf70"
          emissiveIntensity={1.25}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

function BalloonArch() {
  const interactWithZone = usePlayableGameStore((s) => s.interactWithZone);
  const currentYearLabel = usePlayableGameStore((s) => s.currentYearLabel);
  const targetYearLabel = usePlayableGameStore((s) => s.targetYearLabel);
  const isNewYearArrived = usePlayableGameStore((s) => s.isNewYearArrived);
  const colors = ['#f43f5e', '#fbbf24', '#22d3ee', '#a855f7', '#4ade80', '#fff7ed'];

  const balloons = useMemo(() => {
    const rng = createSeededRandom(2027);
    const arr: Array<{ x: number; y: number; z: number; r: number; c: string }> = [];
    for (let i = 0; i < 28; i++) {
      const t = i / 27;
      const angle = t * Math.PI;
      const baseX = Math.cos(angle) * 2.55;
      const baseY = Math.sin(angle) * 3.1 + 0.35;
      arr.push({
        x: baseX + (rng() - 0.5) * 0.45,
        y: baseY + (rng() - 0.5) * 0.4,
        z: (rng() - 0.5) * 0.55,
        r: 0.28 + rng() * 0.16,
        c: colors[i % colors.length],
      });
    }
    return arr;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <group
      position={[WORLD_POSITIONS.arch.x, 0.36, WORLD_POSITIONS.arch.z]}
      onClick={(e) => {
        e.stopPropagation();
        interactWithZone('arch');
      }}
      name="balloon-arch"
    >
      <mesh position={[-2.55, 1.5, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.14, 3.0, 8]} />
        <meshStandardMaterial color="#f8fafc" />
      </mesh>
      <mesh position={[2.55, 1.5, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.14, 3.0, 8]} />
        <meshStandardMaterial color="#f8fafc" />
      </mesh>
      {balloons.map((b, i) => (
        <mesh key={i} position={[b.x, b.y, b.z]} castShadow>
          <sphereGeometry args={[b.r, 12, 12]} />
          <meshStandardMaterial color={b.c} roughness={0.35} />
        </mesh>
      ))}
      <Text
        position={[0, 3.55, 0.25]}
        fontSize={0.58}
        color="#fff8dc"
        outlineWidth={0.03}
        outlineColor="#e11d48"
        anchorX="center"
        anchorY="middle"
      >
        {isNewYearArrived ? targetYearLabel : `${currentYearLabel} → ${targetYearLabel}`}
      </Text>
    </group>
  );
}

function PhotoBooth() {
  const interactWithZone = usePlayableGameStore((s) => s.interactWithZone);
  const targetYearLabel = usePlayableGameStore((s) => s.targetYearLabel);
  return (
    <group
      position={[WORLD_POSITIONS.photoBooth.x, 0.4, WORLD_POSITIONS.photoBooth.z]}
      rotation={[0, -0.55, 0]}
      onClick={(e) => {
        e.stopPropagation();
        interactWithZone('photoBooth');
      }}
      name="photo-booth"
    >
      {/* Platform */}
      <mesh position={[0, 0.12, 0]} receiveShadow>
        <boxGeometry args={[3.2, 0.24, 2.0]} />
        <meshStandardMaterial color="#f8fafc" />
      </mesh>
      {/* Pink curtain backdrop */}
      <mesh position={[0, 1.65, -0.75]} castShadow>
        <boxGeometry args={[2.9, 2.8, 0.16]} />
        <meshStandardMaterial color="#be3c6f" roughness={0.8} />
      </mesh>
      <Text position={[0, 2.45, -0.62]} fontSize={0.48} color="#fff7ed" anchorX="center">
        {targetYearLabel}
      </Text>
      {/* Cute side balloons */}
      {[
        [-1.35, 1.2, -0.55, '#fbbf24'],
        [-1.25, 1.7, -0.55, '#38bdf8'],
        [1.35, 1.2, -0.55, '#f472b6'],
        [1.25, 1.7, -0.55, '#4ade80'],
      ].map(([x, y, z, col], i) => (
        <mesh key={i} position={[x as number, y as number, z as number]}>
          <sphereGeometry args={[0.26, 12, 12]} />
          <meshStandardMaterial color={col as string} roughness={0.35} />
        </mesh>
      ))}
      {/* Camera on tripod */}
      <mesh position={[0, 0.85, 0.72]}>
        <cylinderGeometry args={[0.04, 0.04, 1.25, 6]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>
      <mesh position={[0, 1.48, 0.72]}>
        <boxGeometry args={[0.36, 0.24, 0.22]} />
        <meshStandardMaterial color="#0f172a" metalness={0.5} />
      </mesh>
    </group>
  );
}

function SkyLanterns() {
  const refs = useRef<Array<THREE.Mesh | null>>([]);
  const seeds = useMemo(() => {
    const rng = createSeededRandom(998);
    return Array.from({ length: 12 }, () => ({
      x: (rng() - 0.5) * 34,
      y: 4 + rng() * 14,
      z: -6 - rng() * 22,
      speed: 0.25 + rng() * 0.35,
      phase: rng() * Math.PI * 2,
    }));
  }, []);

  useFrame((state, delta) => {
    seeds.forEach((s, i) => {
      const m = refs.current[i];
      if (!m) return;
      s.y += s.speed * delta;
      if (s.y > 22) s.y = 4;
      m.position.set(s.x + Math.sin(state.clock.elapsedTime * 0.4 + s.phase) * 0.8, s.y, s.z);
    });
  });

  return (
    <group name="sky-lanterns">
      {seeds.map((_, i) => (
        <mesh
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
        >
          <cylinderGeometry args={[0.18, 0.14, 0.34, 8]} />
          <meshStandardMaterial
            color="#fff3d6"
            emissive="#ffaa44"
            emissiveIntensity={2.2}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}

export function IslandWorld() {
  const cobbles = useMemo(() => {
    const rng = createSeededRandom(551);
    const items: Array<{ x: number; z: number; sx: number; sz: number; ry: number }> = [];
    for (let row = 0; row < 15; row++) {
      const z = 12.6 - row * 0.72;
      for (let col = -2; col <= 2; col++) {
        items.push({
          x: col * 0.62 + (row % 2 === 0 ? 0.16 : -0.16) + (rng() - 0.5) * 0.12,
          z: z + (rng() - 0.5) * 0.1,
          sx: 0.48 + rng() * 0.12,
          sz: 0.52 + rng() * 0.12,
          ry: (rng() - 0.5) * 0.18,
        });
      }
    }
    return items;
  }, []);

  const bushes = useMemo(() => {
    const rng = createSeededRandom(774);
    return Array.from({ length: 18 }, (_, i) => {
      const a = (i / 18) * Math.PI * 2 + rng() * 0.25;
      const r = 6.2 + rng() * 4.8;
      return {
        x: Math.cos(a) * r,
        z: Math.sin(a) * r,
        s: 0.55 + rng() * 0.35,
        c: i % 3 === 0 ? '#ff8fab' : i % 3 === 1 ? '#fde047' : '#fbcfe8',
      };
    });
  }, []);

  return (
    <group name="island-world">
      {/* Main sandy beach island */}
      <mesh position={[0, -0.35, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[ISLAND_RADIUS, ISLAND_RADIUS + 2.4, 1.4, 48]} />
        <meshStandardMaterial color="#e4cc9f" roughness={0.94} />
      </mesh>

      {/* Lush green grass interior */}
      <mesh position={[0, 0.26, -1.0]} receiveShadow>
        <cylinderGeometry args={[12.8, 13.6, 0.24, 40]} />
        <meshStandardMaterial color="#5ca65a" roughness={0.92} />
      </mesh>

      {/* Cobblestone walkway leading from beach through arch to clock tower */}
      {cobbles.map((c, i) => (
        <mesh
          key={i}
          position={[c.x, 0.41, c.z]}
          rotation={[0, c.ry, 0]}
          scale={[c.sx, 0.06, c.sz]}
          receiveShadow
        >
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color={i % 3 === 0 ? '#dcd4c6' : '#e6dfd3'} roughness={0.9} />
        </mesh>
      ))}

      {/* Balloon Arch at entrance */}
      <BalloonArch />

      {/* Cute cottages / stalls */}
      <Cottage
        position={[WORLD_POSITIONS.cottageLeft.x, 0.36, WORLD_POSITIONS.cottageLeft.z]}
        rotationY={0.55}
        wallColor="#f2d3e0"
        roofColor="#b91c1c"
      />
      <Cottage
        position={[WORLD_POSITIONS.cottageRight.x, 0.36, WORLD_POSITIONS.cottageRight.z]}
        rotationY={-0.35}
        wallColor="#e9d8f4"
        roofColor="#0f766e"
      />

      {/* 2027 Photo Booth */}
      <PhotoBooth />

      {/* Swaying palm trees */}
      {PALM_POSITIONS.map(([x, y, z, s], i) => (
        <StylizedPalm key={i} pos={[x, y, z]} scale={s} />
      ))}

      {/* Flowering shrubs */}
      {bushes.map((b, i) => (
        <group key={i} position={[b.x, 0.42, b.z]} scale={b.s}>
          <mesh position={[0, 0.32, 0]} castShadow>
            <dodecahedronGeometry args={[0.55, 0]} />
            <meshStandardMaterial color="#3c7a47" flatShading roughness={0.9} />
          </mesh>
          <mesh position={[0.22, 0.56, 0.2]}>
            <sphereGeometry args={[0.12, 8, 8]} />
            <meshStandardMaterial color={b.c} emissive={b.c} emissiveIntensity={0.25} />
          </mesh>
          <mesh position={[-0.2, 0.5, -0.1]}>
            <sphereGeometry args={[0.1, 8, 8]} />
            <meshStandardMaterial color={b.c} emissive={b.c} emissiveIntensity={0.25} />
          </mesh>
        </group>
      ))}

      {/* Warm streetlamp posts */}
      {LAMP_POSITIONS.map((pos, i) => (
        <StreetLamp key={i} position={pos} />
      ))}

      {/* Shoreline rocks */}
      {[
        [-13.8, 0.35, 9.2, 1.0],
        [-11.8, 0.28, 12.2, 0.72],
        [12.4, 0.3, -10.4, 0.9],
        [14.5, 0.32, -2.5, 0.8],
        [-14.8, 0.3, -6.2, 0.88],
        [7.2, 0.28, 14.0, 0.75],
      ].map(([x, y, z, s], i) => (
        <mesh key={i} position={[x, y, z]} scale={s} castShadow receiveShadow>
          <dodecahedronGeometry args={[0.9, 0]} />
          <meshStandardMaterial color="#64748b" flatShading roughness={0.95} />
        </mesh>
      ))}

      {/* Floating sky lanterns */}
      <SkyLanterns />
    </group>
  );
}
