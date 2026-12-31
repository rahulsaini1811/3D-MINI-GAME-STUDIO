import { useEffect, useMemo, useRef } from 'react';
import { Text } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { QualitySettings } from '@/config/sceneConfig';
import { createSeededRandom } from '@/utils/device';
import {
  createBeachSandPBR,
  createGrassPBR,
  createPalmBarkPBR,
  createPalmFrondTexture,
} from '../pbrTextures';
import { usePlayableGameStore } from '../usePlayableGameStore';
import { ISLAND_RADIUS, LAMP_POSITIONS, PALM_POSITIONS, WORLD_POSITIONS } from '../worldLayout';

interface RealisticPalmProps {
  pos: [number, number, number];
  scale: number;
  barkPBR: ReturnType<typeof createPalmBarkPBR>;
  frondTex: THREE.CanvasTexture;
}

function RealisticPalm({ pos, scale, barkPBR, frondTex }: RealisticPalmProps) {
  const crownRef = useRef<THREE.Group>(null);
  const offset = pos[0] * 0.7 + pos[2] * 0.4;

  // Gently arched curved frond geometry (disposed once cleanly)
  const frondGeo = useMemo(() => {
    const g = new THREE.PlaneGeometry(1.5, 2.75, 4, 8);
    g.translate(0, 1.375, 0);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      const t = y / 2.75;
      p.setZ(i, -t * t * 1.15); // graceful downward palm arch
    }
    g.computeVertexNormals();
    return g;
  }, []);

  useEffect(() => {
    return () => {
      frondGeo.dispose();
    };
  }, [frondGeo]);

  useFrame((state) => {
    if (document.hidden || !crownRef.current) return;
    crownRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.75 + offset) * 0.04;
    crownRef.current.rotation.x = Math.cos(state.clock.elapsedTime * 0.6 + offset) * 0.03;
  });

  return (
    <group position={pos} scale={scale}>
      {/* Segmented curved ringed palm trunk */}
      <mesh position={[0, 1.35, 0]} rotation={[0.04, 0, -0.05]} castShadow receiveShadow>
        <cylinderGeometry args={[0.14, 0.25, 2.7, 12]} />
        <meshStandardMaterial
          map={barkPBR.map}
          bumpMap={barkPBR.bumpMap}
          bumpScale={0.055}
          roughnessMap={barkPBR.roughnessMap}
        />
      </mesh>
      <mesh position={[0.1, 3.2, 0.05]} rotation={[0.05, 0, -0.12]} castShadow>
        <cylinderGeometry args={[0.1, 0.14, 1.45, 12]} />
        <meshStandardMaterial
          map={barkPBR.map}
          bumpMap={barkPBR.bumpMap}
          bumpScale={0.055}
          roughnessMap={barkPBR.roughnessMap}
        />
      </mesh>

      {/* Crown coconuts & arched pinnate feathery fronds */}
      <group ref={crownRef} position={[0.2, 3.85, 0.08]}>
        {[0, 1, 2].map((i) => (
          <mesh
            key={`coco-${i}`}
            position={[Math.cos(i * 2.1) * 0.15, -0.14, Math.sin(i * 2.1) * 0.15]}
          >
            <sphereGeometry args={[0.1, 10, 10]} />
            <meshStandardMaterial color="#593c23" roughness={0.85} />
          </mesh>
        ))}

        {Array.from({ length: 8 }, (_, i) => {
          const a = (i / 8) * Math.PI * 2;
          const droop = i % 2 === 0 ? 1.05 : 1.32;
          return (
            <group key={i} rotation={[0, a, 0]}>
              <mesh
                geometry={frondGeo}
                rotation={[droop, 0, 0]}
                castShadow={i % 2 === 0}
              >
                <meshStandardMaterial
                  map={frondTex}
                  alphaTest={0.42}
                  side={THREE.DoubleSide}
                  roughness={0.78}
                  color={i % 2 === 0 ? '#d8e8c8' : '#b7d4a8'}
                />
              </mesh>
            </group>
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
        <cylinderGeometry args={[0.042, 0.068, 2.5, 10]} />
        <meshStandardMaterial color="#2a3140" metalness={0.7} roughness={0.38} />
      </mesh>
      {/* Frosted warm globe (balanced emissive — zero blinding glare) */}
      <mesh position={[0, 2.6, 0]}>
        <sphereGeometry args={[0.17, 16, 16]} />
        <meshStandardMaterial
          color="#fff4db"
          emissive="#ffcf80"
          emissiveIntensity={1.45}
          roughness={0.28}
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
        <meshStandardMaterial color={wallColor} roughness={0.86} />
      </mesh>
      <mesh position={[0, 2.85, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[2.35, 1.35, 4]} />
        <meshStandardMaterial color={roofColor} roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.72, 1.22]}>
        <boxGeometry args={[0.68, 1.35, 0.08]} />
        <meshStandardMaterial color="#4e3120" roughness={0.82} />
      </mesh>
      {[-0.82, 0.82].map((x) => (
        <mesh key={x} position={[x, 1.35, 1.22]}>
          <boxGeometry args={[0.56, 0.56, 0.08]} />
          <meshStandardMaterial
            color="#fff0c4"
            emissive="#ffc96e"
            emissiveIntensity={1.0}
            roughness={0.2}
          />
        </mesh>
      ))}
    </group>
  );
}

function BalloonArch() {
  const interactWithZone = usePlayableGameStore((s) => s.interactWithZone);
  const currentYearLabel = usePlayableGameStore((s) => s.currentYearLabel);
  const targetYearLabel = usePlayableGameStore((s) => s.targetYearLabel);
  const isNewYearArrived = usePlayableGameStore((s) => s.isNewYearArrived);
  const colors = ['#cf3c54', '#e3b043', '#2e9db5', '#8754b0', '#3d9966', '#f2e8dc'];

  const balloons = useMemo(() => {
    const rng = createSeededRandom(2027);
    const arr: Array<{ x: number; y: number; z: number; r: number; c: string }> = [];
    for (let i = 0; i < 28; i++) {
      const t = i / 27;
      const angle = t * Math.PI;
      const baseX = Math.cos(angle) * 2.55;
      const baseY = Math.sin(angle) * 3.1 + 0.35;
      arr.push({
        x: baseX + (rng() - 0.5) * 0.4,
        y: baseY + (rng() - 0.5) * 0.36,
        z: (rng() - 0.5) * 0.48,
        r: 0.26 + rng() * 0.14,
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
      {[-2.55, 2.55].map((x) => (
        <mesh key={x} position={[x, 1.5, 0]} castShadow>
          <cylinderGeometry args={[0.09, 0.12, 3.0, 12]} />
          <meshStandardMaterial color="#e8e4dc" roughness={0.55} />
        </mesh>
      ))}
      {balloons.map((b, i) => (
        <mesh key={i} position={[b.x, b.y, b.z]} castShadow>
          <sphereGeometry args={[b.r, 20, 18]} />
          <meshPhysicalMaterial
            color={b.c}
            roughness={0.22}
            clearcoat={0.85}
            clearcoatRoughness={0.18}
          />
        </mesh>
      ))}
      <Text
        position={[0, 3.55, 0.25]}
        fontSize={0.58}
        color="#fff8dc"
        outlineWidth={0.03}
        outlineColor="#b83254"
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
      <mesh position={[0, 0.12, 0]} receiveShadow>
        <boxGeometry args={[3.2, 0.24, 2.0]} />
        <meshStandardMaterial color="#ece7de" roughness={0.78} />
      </mesh>
      <mesh position={[0, 1.65, -0.75]} castShadow>
        <boxGeometry args={[2.9, 2.8, 0.16]} />
        <meshPhysicalMaterial color="#8f2d56" roughness={0.88} sheen={0.55} />
      </mesh>
      <Text position={[0, 2.45, -0.62]} fontSize={0.48} color="#fff7ed" anchorX="center">
        {targetYearLabel}
      </Text>
      {[
        [-1.35, 1.2, -0.55, '#d9a436'],
        [-1.25, 1.7, -0.55, '#2d8db8'],
        [1.35, 1.2, -0.55, '#cf5e8c'],
        [1.25, 1.7, -0.55, '#3b9663'],
      ].map(([x, y, z, col], i) => (
        <mesh key={i} position={[x as number, y as number, z as number]}>
          <sphereGeometry args={[0.25, 18, 16]} />
          <meshPhysicalMaterial color={col as string} roughness={0.22} clearcoat={0.8} />
        </mesh>
      ))}
      <mesh position={[0, 0.85, 0.72]}>
        <cylinderGeometry args={[0.04, 0.04, 1.25, 8]} />
        <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh position={[0, 1.48, 0.72]}>
        <boxGeometry args={[0.36, 0.24, 0.22]} />
        <meshStandardMaterial color="#0f172a" metalness={0.65} roughness={0.3} />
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
      speed: 0.22 + rng() * 0.3,
      phase: rng() * Math.PI * 2,
    }));
  }, []);

  useFrame((state, delta) => {
    if (document.hidden) return;
    seeds.forEach((s, i) => {
      const m = refs.current[i];
      if (!m) return;
      s.y += s.speed * Math.min(delta, 0.05);
      if (s.y > 22) s.y = 4;
      m.position.set(s.x + Math.sin(state.clock.elapsedTime * 0.38 + s.phase) * 0.8, s.y, s.z);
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
          <cylinderGeometry args={[0.17, 0.13, 0.32, 10]} />
          <meshStandardMaterial color="#ffebd1" emissive="#ffa84c" emissiveIntensity={1.5} />
        </mesh>
      ))}
    </group>
  );
}

interface IslandWorldProps {
  settings: QualitySettings;
}

export function IslandWorld({ settings }: IslandWorldProps) {
  const cobbleRef = useRef<THREE.InstancedMesh>(null);
  const rocksRef = useRef<THREE.InstancedMesh>(null);

  const sandPBR = useMemo(() => createBeachSandPBR(settings.textureSize, 7), [settings.textureSize]);
  const grassPBR = useMemo(() => createGrassPBR(settings.textureSize, 6), [settings.textureSize]);
  const barkPBR = useMemo(() => createPalmBarkPBR(settings.textureSize), [settings.textureSize]);
  const frondTex = useMemo(() => createPalmFrondTexture(), []);

  useEffect(() => {
    return () => {
      sandPBR.dispose();
      grassPBR.dispose();
      barkPBR.dispose();
      frondTex.dispose();
    };
  }, [sandPBR, grassPBR, barkPBR, frondTex]);

  // Populate 75 cobblestones using 1 InstancedMesh (saves 74 draw calls!)
  useEffect(() => {
    if (!cobbleRef.current) return;
    const rng = createSeededRandom(551);
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let row = 0; row < 15; row++) {
      const z = 12.6 - row * 0.72;
      for (let col = -2; col <= 2; col++) {
        dummy.position.set(
          col * 0.62 + (row % 2 === 0 ? 0.16 : -0.16) + (rng() - 0.5) * 0.1,
          0.4,
          z + (rng() - 0.5) * 0.08
        );
        dummy.rotation.set(0, (rng() - 0.5) * 0.16, 0);
        dummy.scale.set(0.5 + rng() * 0.1, 0.055, 0.54 + rng() * 0.1);
        dummy.updateMatrix();
        cobbleRef.current.setMatrixAt(idx++, dummy.matrix);
      }
    }
    cobbleRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  // Populate irregular coastal boulders using 1 InstancedMesh
  useEffect(() => {
    if (!rocksRef.current) return;
    const placements: Array<[number, number, number, number]> = [
      [-13.8, 0.28, 9.2, 1.0],
      [-11.8, 0.22, 12.2, 0.72],
      [12.4, 0.26, -10.4, 0.9],
      [14.5, 0.26, -2.5, 0.8],
      [-14.8, 0.24, -6.2, 0.88],
      [7.2, 0.22, 14.0, 0.75],
      [-5.2, 0.2, 14.6, 0.56],
      [10.4, 0.18, 12.1, 0.48],
    ];
    const dummy = new THREE.Object3D();
    placements.forEach(([x, y, z, s], i) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(i * 0.4, i * 1.1, i * 0.25);
      dummy.scale.set(s * 1.15, s * 0.7, s);
      dummy.updateMatrix();
      rocksRef.current?.setMatrixAt(i, dummy.matrix);
    });
    rocksRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  const bushes = useMemo(() => {
    const rng = createSeededRandom(774);
    return Array.from({ length: 16 }, (_, i) => {
      const a = (i / 16) * Math.PI * 2 + rng() * 0.25;
      const r = 6.5 + rng() * 4.4;
      return {
        x: Math.cos(a) * r,
        z: Math.sin(a) * r,
        s: 0.52 + rng() * 0.32,
        c: i % 3 === 0 ? '#d88fa8' : i % 3 === 1 ? '#d9c468' : '#e0b8c9',
      };
    });
  }, []);

  return (
    <group name="island-world">
      {/* Main sandy beach island with realistic PBR sand */}
      <mesh position={[0, -0.35, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[ISLAND_RADIUS, ISLAND_RADIUS + 2.4, 1.4, 56]} />
        <meshStandardMaterial
          map={sandPBR.map}
          bumpMap={sandPBR.bumpMap}
          bumpScale={0.045}
          roughnessMap={sandPBR.roughnessMap}
        />
      </mesh>

      {/* Lush coastal meadow grass interior */}
      <mesh position={[0, 0.26, -1.0]} receiveShadow>
        <cylinderGeometry args={[12.8, 13.6, 0.24, 48]} />
        <meshStandardMaterial
          map={grassPBR.map}
          bumpMap={grassPBR.bumpMap}
          bumpScale={0.035}
          roughnessMap={grassPBR.roughnessMap}
        />
      </mesh>

      {/* InstancedMesh cobblestone walkway (1 draw call!) */}
      <instancedMesh ref={cobbleRef} args={[undefined, undefined, 75]} receiveShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#cdc4b6" roughness={0.92} />
      </instancedMesh>

      <BalloonArch />

      <Cottage
        position={[WORLD_POSITIONS.cottageLeft.x, 0.36, WORLD_POSITIONS.cottageLeft.z]}
        rotationY={0.55}
        wallColor="#e6d2d9"
        roofColor="#8a2c38"
      />
      <Cottage
        position={[WORLD_POSITIONS.cottageRight.x, 0.36, WORLD_POSITIONS.cottageRight.z]}
        rotationY={-0.35}
        wallColor="#dfd8e8"
        roofColor="#1c615b"
      />

      <PhotoBooth />

      {/* Realistic palm trees with curved trunks & pinnate feathery fronds */}
      {PALM_POSITIONS.map(([x, y, z, s], i) => (
        <RealisticPalm key={i} pos={[x, y, z]} scale={s} barkPBR={barkPBR} frondTex={frondTex} />
      ))}

      {/* Soft rounded garden shrubs */}
      {bushes.map((b, i) => (
        <group key={i} position={[b.x, 0.42, b.z]} scale={b.s}>
          <mesh position={[0, 0.3, 0]} castShadow>
            <sphereGeometry args={[0.52, 14, 12]} />
            <meshStandardMaterial
              map={grassPBR.map}
              color="#7da677"
              roughness={0.92}
            />
          </mesh>
          <mesh position={[0.22, 0.54, 0.18]}>
            <sphereGeometry args={[0.1, 8, 8]} />
            <meshStandardMaterial color={b.c} roughness={0.75} />
          </mesh>
          <mesh position={[-0.2, 0.48, -0.08]}>
            <sphereGeometry args={[0.085, 8, 8]} />
            <meshStandardMaterial color={b.c} roughness={0.75} />
          </mesh>
        </group>
      ))}

      {LAMP_POSITIONS.map((pos, i) => (
        <StreetLamp key={i} position={pos} />
      ))}

      {/* InstancedMesh coastal boulders */}
      <instancedMesh ref={rocksRef} args={[undefined, undefined, 8]} castShadow receiveShadow>
        <icosahedronGeometry args={[0.9, 1]} />
        <meshStandardMaterial color="#5c626d" roughness={0.95} />
      </instancedMesh>

      <SkyLanterns />
    </group>
  );
}
