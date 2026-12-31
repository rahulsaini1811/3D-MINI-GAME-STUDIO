import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { usePlayableGameStore } from '../usePlayableGameStore';
import { FERRIS_METRICS, type VehicleTransform, WORLD_POSITIONS } from '../worldLayout';

interface FerrisWheelProps {
  ferrisGondolaTransformRef: React.MutableRefObject<VehicleTransform>;
}

const GONDOLA_COLORS = [
  '#e06b88',
  '#4ea8de',
  '#f4c95d',
  '#52b788',
  '#b583e8',
  '#f28f52',
  '#4ecdc4',
  '#f071a8',
];

export function FerrisWheel({ ferrisGondolaTransformRef }: FerrisWheelProps) {
  const wheelRef = useRef<THREE.Group>(null);
  const gondolaRefs = useRef<Array<THREE.Group | null>>([]);
  const angleRef = useRef(Math.PI * 1.5); // Gondola #0 starts near the bottom loading deck!
  const mode = usePlayableGameStore((s) => s.mode);
  const interactWithZone = usePlayableGameStore((s) => s.interactWithZone);

  const rimBulbs = useMemo(() => {
    const arr: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      arr.push({ x: Math.cos(a) * FERRIS_METRICS.radius, y: Math.sin(a) * FERRIS_METRICS.radius });
    }
    return arr;
  }, []);

  const cosR = Math.cos(FERRIS_METRICS.rotationY);
  const sinR = Math.sin(FERRIS_METRICS.rotationY);

  useFrame((_, delta) => {
    if (document.hidden) return;
    const dt = Math.min(delta, 0.05);
    // Gentle romantic rotation (slightly slower while riding so the view is serene)
    angleRef.current += dt * (mode === 'ferris' ? 0.2 : 0.14);

    if (wheelRef.current) {
      wheelRef.current.rotation.z = angleRef.current;
    }

    // Keep all 8 gondolas level/upright via counter-rotation!
    for (let i = 0; i < FERRIS_METRICS.gondolaCount; i++) {
      const g = gondolaRefs.current[i];
      if (!g) continue;
      g.rotation.z = -angleRef.current;

      // Sync Gondola #0 exact world transform for Rahul & Muskan (Bubu) lockstep riding!
      if (i === 0) {
        const theta = angleRef.current;
        const localX = Math.cos(theta) * FERRIS_METRICS.radius;
        const localY = Math.sin(theta) * FERRIS_METRICS.radius - 0.62;
        const wx = WORLD_POSITIONS.ferrisWheel.x + localX * cosR;
        const wy = 0.4 + FERRIS_METRICS.centerY + localY;
        const wz = WORLD_POSITIONS.ferrisWheel.z - localX * sinR;
        ferrisGondolaTransformRef.current = {
          x: wx,
          y: wy,
          z: wz,
          rx: 0,
          ry: FERRIS_METRICS.rotationY,
          rz: 0,
        };
      }
    }
  });

  return (
    <group
      position={[WORLD_POSITIONS.ferrisWheel.x, 0.4, WORLD_POSITIONS.ferrisWheel.z]}
      rotation={[0, FERRIS_METRICS.rotationY, 0]}
      onClick={(e) => {
        e.stopPropagation();
        interactWithZone('ferris');
      }}
      name="ferris-wheel"
    >
      {/* Sturdy wooden circular deck base */}
      <mesh position={[0, 0.08, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[3.4, 3.7, 0.18, 24]} />
        <meshStandardMaterial color="#8e6744" roughness={0.85} />
      </mesh>

      {/* Cream & brass A-frame support legs (front & back of hub) */}
      {[-0.95, 0.95].map((zOff) => (
        <group key={zOff} position={[0, 0, zOff]}>
          <mesh position={[-1.4, 2.78, 0]} rotation={[0, 0, -0.26]} castShadow>
            <boxGeometry args={[0.24, 5.9, 0.22]} />
            <meshStandardMaterial color="#f5efe6" roughness={0.48} metalness={0.2} />
          </mesh>
          <mesh position={[1.4, 2.78, 0]} rotation={[0, 0, 0.26]} castShadow>
            <boxGeometry args={[0.24, 5.9, 0.22]} />
            <meshStandardMaterial color="#f5efe6" roughness={0.48} metalness={0.2} />
          </mesh>
        </group>
      ))}

      {/* Central golden hub axle */}
      <mesh position={[0, FERRIS_METRICS.centerY, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.45, 0.45, 2.2, 16]} />
        <meshStandardMaterial color="#e0b54a" metalness={0.68} roughness={0.3} />
      </mesh>

      {/* Rotating Wheel Assembly */}
      <group ref={wheelRef} position={[0, FERRIS_METRICS.centerY, 0]}>
        {/* Outer double rim hoops (spaced cleanly wide around the gondolas so view stays open) */}
        {[-0.86, 0.86].map((zOff) => (
          <mesh key={zOff} position={[0, 0, zOff]}>
            <torusGeometry args={[FERRIS_METRICS.radius, 0.08, 8, 40]} />
            <meshStandardMaterial color="#f7f1e6" roughness={0.45} metalness={0.25} />
          </mesh>
        ))}
        {/* Inner decorative gold hoop */}
        <mesh position={[0, 0, 0]}>
          <torusGeometry args={[FERRIS_METRICS.radius * 0.62, 0.05, 6, 32]} />
          <meshStandardMaterial color="#e6ba52" metalness={0.65} roughness={0.32} />
        </mesh>

        {/* Spokes connecting hub to gondolas */}
        {Array.from({ length: FERRIS_METRICS.gondolaCount }, (_, i) => {
          const a = (i / FERRIS_METRICS.gondolaCount) * Math.PI * 2;
          return (
            <group key={`spoke-${i}`} rotation={[0, 0, a]}>
              <mesh position={[FERRIS_METRICS.radius / 2, 0, 0.86]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.032, 0.032, FERRIS_METRICS.radius, 6]} />
                <meshStandardMaterial color="#efe8db" roughness={0.45} />
              </mesh>
              <mesh position={[FERRIS_METRICS.radius / 2, 0, -0.86]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.032, 0.032, FERRIS_METRICS.radius, 6]} />
                <meshStandardMaterial color="#efe8db" roughness={0.45} />
              </mesh>
            </group>
          );
        })}

        {/* Glowing warm fairy bulbs around the rim */}
        {rimBulbs.map((b, i) => (
          <mesh key={`bulb-${i}`} position={[b.x, b.y, 0.94]}>
            <sphereGeometry args={[0.072, 6, 6]} />
            <meshStandardMaterial
              color="#fff6df"
              emissive={i % 2 === 0 ? '#ffd580' : '#ff9ebb'}
              emissiveIntensity={1.55}
            />
          </mesh>
        ))}

        {/* 8 Swinging Level Open-Sky Gondolas (ZERO head clipping whether seated or standing!) */}
        {Array.from({ length: FERRIS_METRICS.gondolaCount }, (_, i) => {
          const a = (i / FERRIS_METRICS.gondolaCount) * Math.PI * 2;
          const x = Math.cos(a) * FERRIS_METRICS.radius;
          const y = Math.sin(a) * FERRIS_METRICS.radius;
          const col = GONDOLA_COLORS[i % GONDOLA_COLORS.length];

          return (
            <group key={`gon-pivot-${i}`} position={[x, y, 0]}>
              <group
                ref={(el) => {
                  gondolaRefs.current[i] = el;
                }}
              >
                {/* Brass side hanger struts (keeps front & top completely open for stargazing!) */}
                {[-0.64, 0.64].map((sx) => (
                  <mesh key={sx} position={[sx, -0.52, -0.44]}>
                    <cylinderGeometry args={[0.025, 0.025, 1.05, 6]} />
                    <meshStandardMaterial color="#d4a548" metalness={0.65} roughness={0.3} />
                  </mesh>
                ))}
                {/* Horizontal overhead pivot axle tucked cleanly behind backrest */}
                <mesh position={[0, 0, -0.44]} rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[0.03, 0.03, 1.38, 6]} />
                  <meshStandardMaterial color="#d4a548" metalness={0.7} roughness={0.28} />
                </mesh>
                {/* Gondola body/floor (characters mount at -0.62 -> seat -0.14) */}
                <group position={[0, -0.62, 0]}>
                  {/* Floor deck */}
                  <mesh position={[0, -0.7, 0]}>
                    <boxGeometry args={[1.36, 0.08, 1.02]} />
                    <meshStandardMaterial color="#f5efe6" roughness={0.65} />
                  </mesh>
                  {/* Back wall */}
                  <mesh position={[0, -0.44, -0.46]}>
                    <boxGeometry args={[1.36, 0.48, 0.08]} />
                    <meshStandardMaterial color={col} roughness={0.5} />
                  </mesh>
                  {/* Front low rail */}
                  <mesh position={[0, -0.5, 0.46]}>
                    <boxGeometry args={[1.36, 0.34, 0.07]} />
                    <meshStandardMaterial color={col} roughness={0.5} />
                  </mesh>
                  {/* Side rails */}
                  {[-0.64, 0.64].map((sx) => (
                    <mesh key={sx} position={[sx, -0.48, 0]}>
                      <boxGeometry args={[0.08, 0.4, 1.02]} />
                      <meshStandardMaterial color={col} roughness={0.5} />
                    </mesh>
                  ))}
                  {/* Bench cushion inside gondola (top at -0.14) */}
                  <mesh position={[0, -0.22, -0.18]}>
                    <boxGeometry args={[1.2, 0.16, 0.46]} />
                    <meshStandardMaterial color="#fffaf2" roughness={0.86} />
                  </mesh>
                  {/* Cushion backrest */}
                  <mesh position={[0, 0.08, -0.38]}>
                    <boxGeometry args={[1.2, 0.48, 0.12]} />
                    <meshStandardMaterial color="#f8e8ee" roughness={0.86} />
                  </mesh>
                  {/* Corner warm light glow inside Gondola #0 */}
                  {i === 0 && (
                    <pointLight
                      position={[0, 0.38, 0.1]}
                      intensity={3.0}
                      distance={5.5}
                      decay={2}
                      color="#ffe0ad"
                    />
                  )}
                </group>
              </group>
            </group>
          );
        })}
      </group>
    </group>
  );
}
