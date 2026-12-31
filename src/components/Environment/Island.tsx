import { useMemo } from 'react';
import { randomRange } from '@/utils/device';

interface LanternPostProps {
  position: [number, number, number];
  glowColor?: string;
}

function LanternPost({ position, glowColor = '#ffd085' }: LanternPostProps) {
  return (
    <group position={position}>
      <mesh position={[0, 0.72, 0]} castShadow>
        <cylinderGeometry args={[0.04, 0.06, 1.44, 6]} />
        <meshStandardMaterial color="#272b38" metalness={0.6} roughness={0.45} />
      </mesh>
      <mesh position={[0, 1.48, 0]}>
        <dodecahedronGeometry args={[0.16, 0]} />
        <meshStandardMaterial
          color="#fff4d6"
          emissive={glowColor}
          emissiveIntensity={2.1}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0, 1.66, 0]}>
        <coneGeometry args={[0.2, 0.14, 6]} />
        <meshStandardMaterial color="#1f2430" metalness={0.5} roughness={0.5} />
      </mesh>
    </group>
  );
}

interface IslandProps {
  sandColor?: string;
  grassColor?: string;
}

export function Island({ sandColor = '#d8b784', grassColor = '#2d6a4f' }: IslandProps) {
  const stones = useMemo(() => {
    return Array.from({ length: 6 }, (_, i) => ({
      position: [Math.sin(i * 0.55) * 0.3, 0.56, 0.45 + i * 0.48] as [number, number, number],
      scale: [0.32 + (i % 2) * 0.06, 0.05, 0.24] as [number, number, number],
      rotationY: randomRange(-0.25, 0.25),
    }));
  }, []);

  const rocks = useMemo(
    () => [
      { pos: [-3.4, 0.28, 1.4] as [number, number, number], s: 0.65 },
      { pos: [-3.8, 0.2, 0.7] as [number, number, number], s: 0.42 },
      { pos: [3.2, 0.25, -1.6] as [number, number, number], s: 0.55 },
      { pos: [2.7, 0.2, 2.3] as [number, number, number], s: 0.48 },
      { pos: [-1.8, 0.22, -3.2] as [number, number, number], s: 0.5 },
    ],
    []
  );

  return (
    <group name="decorated-island">
      {/* Sandy shoreline mound */}
      <mesh position={[0, -0.05, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[4.4, 5.4, 0.9, 28]} />
        <meshStandardMaterial color={sandColor} roughness={0.92} flatShading />
      </mesh>

      {/* Lush grass plateau */}
      <mesh position={[0, 0.32, -0.2]} receiveShadow castShadow>
        <cylinderGeometry args={[3.4, 3.9, 0.45, 24]} />
        <meshStandardMaterial color={grassColor} roughness={0.88} flatShading />
      </mesh>

      {/* Subtle elevated garden knoll behind the bench */}
      <mesh position={[0, 0.52, -1.2]} receiveShadow>
        <cylinderGeometry args={[2.1, 2.6, 0.22, 18]} />
        <meshStandardMaterial color="#347a5b" roughness={0.86} flatShading />
      </mesh>

      {/* Decorative stone pathway */}
      {stones.map((stone, idx) => (
        <mesh
          key={idx}
          position={stone.position}
          scale={stone.scale}
          rotation={[0, stone.rotationY, 0]}
          receiveShadow
        >
          <cylinderGeometry args={[0.85, 0.95, 1, 7]} />
          <meshStandardMaterial color="#9aa4b2" roughness={0.9} flatShading />
        </mesh>
      ))}

      {/* Shoreline rocks */}
      {rocks.map((rock, idx) => (
        <mesh key={idx} position={rock.pos} scale={rock.s} castShadow receiveShadow>
          <dodecahedronGeometry args={[0.85, 0]} />
          <meshStandardMaterial color="#5c6473" roughness={0.95} flatShading />
        </mesh>
      ))}

      {/* Warm glowing fairy lanterns */}
      <LanternPost position={[-1.9, 0.48, 0.9]} glowColor="#ffd27d" />
      <LanternPost position={[1.9, 0.48, 0.9]} glowColor="#ffbe98" />
      <LanternPost position={[0.0, 0.58, -2.55]} glowColor="#ffe1a8" />

      {/* Grounded glowing orb fairy lights */}
      {[
        [-1.35, 0.6, 1.9],
        [1.35, 0.6, 1.9],
        [-2.5, 0.58, -0.5],
        [2.5, 0.58, -0.5],
      ].map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]}>
          <sphereGeometry args={[0.1, 10, 10]} />
          <meshStandardMaterial
            color="#fff5dd"
            emissive={i % 2 === 0 ? '#ff9ebb' : '#ffd580'}
            emissiveIntensity={2.0}
            toneMapped={false}
          />
        </mesh>
      ))}

      {/* Celebratory glowing arch framing the couple */}
      <group position={[0, 0.62, -1.05]} name="glowing-arch">
        <mesh rotation={[0, 0, 0]}>
          <torusGeometry args={[1.65, 0.06, 8, 32, Math.PI]} />
          <meshStandardMaterial
            color="#ffe5b4"
            emissive="#ffba7a"
            emissiveIntensity={1.6}
            toneMapped={false}
          />
        </mesh>
        {Array.from({ length: 9 }, (_, i) => {
          const angle = (i / 8) * Math.PI;
          const x = Math.cos(angle) * 1.65;
          const y = Math.sin(angle) * 1.65;
          return (
            <mesh key={i} position={[x, y, 0]}>
              <sphereGeometry args={[0.08, 8, 8]} />
              <meshStandardMaterial
                color="#ffffff"
                emissive={i % 2 === 0 ? '#ff7aa2' : '#ffe082'}
                emissiveIntensity={2.6}
                toneMapped={false}
              />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}
