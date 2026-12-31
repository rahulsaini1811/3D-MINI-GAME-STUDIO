import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { QualitySettings } from '@/config/sceneConfig';
import { createSeededRandom } from '@/utils/device';
import {
  createSofaFabricPBR,
  createSoftGlowSprite,
  createWoodLogPBR,
  createWovenRugTexture,
} from '../pbrTextures';
import { usePlayableGameStore } from '../usePlayableGameStore';
import { SOFA_METRICS, WORLD_POSITIONS } from '../worldLayout';

interface InteractiveRidesProps {
  boatPosRef: React.MutableRefObject<{ x: number; z: number; yaw: number }>;
  balloonYRef: React.MutableRefObject<number>;
  settings: QualitySettings;
}

const flameVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uOffset;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 p = position;
    float sway = (p.y + 0.5) * (p.y + 0.5);
    p.x += sin(uTime * 6.5 + p.y * 4.2 + uOffset) * 0.08 * sway;
    p.z += cos(uTime * 5.2 + p.y * 3.8 + uOffset) * 0.06 * sway;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const flameFragmentShader = /* glsl */ `
  uniform vec3 uColorInner;
  uniform vec3 uColorOuter;
  varying vec2 vUv;
  void main() {
    float alpha = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
    vec3 col = mix(uColorInner, uColorOuter, smoothstep(0.15, 0.88, vUv.y));
    gl_FragColor = vec4(col, alpha * 0.78);
  }
`;

export function InteractiveRides({ boatPosRef, balloonYRef, settings }: InteractiveRidesProps) {
  const mode = usePlayableGameStore((s) => s.mode);
  const interactWithZone = usePlayableGameStore((s) => s.interactWithZone);

  const boatRef = useRef<THREE.Group>(null);
  const boatAngleRef = useRef(0.55);
  const balloonRef = useRef<THREE.Group>(null);
  const flameLightRef = useRef<THREE.PointLight>(null);
  const stonesMeshRef = useRef<THREE.InstancedMesh>(null);
  const embersRef = useRef<THREE.Points>(null);
  const smokeRef = useRef<THREE.Points>(null);

  // Reusable PBR textures scaled to active graphics profile
  const sofaPBR = useMemo(() => createSofaFabricPBR(settings.textureSize, 3), [settings.textureSize]);
  const woodPBR = useMemo(() => createWoodLogPBR(settings.textureSize), [settings.textureSize]);
  const rugTex = useMemo(() => createWovenRugTexture(), []);
  const glowSprite = useMemo(() => createSoftGlowSprite(), []);

  // Plush rounded sofa geometries (disposed cleanly on unmount)
  const sofaGeos = useMemo(() => {
    const base = new RoundedBoxGeometry(SOFA_METRICS.seatWidth + 0.18, 0.24, 0.92, 4, 0.06);
    const cushion = new RoundedBoxGeometry(1.36, 0.2, 0.78, 5, 0.08);
    const back = new RoundedBoxGeometry(SOFA_METRICS.seatWidth + 0.18, 0.84, 0.26, 5, 0.1);
    const arm = new RoundedBoxGeometry(0.26, 0.56, 0.92, 4, 0.09);
    const pillow = new RoundedBoxGeometry(0.42, 0.36, 0.16, 4, 0.07);
    return { base, cushion, back, arm, pillow };
  }, []);

  // Flame shader materials (3 layered tongues for realistic fire without white blowout)
  const flameMats = useMemo(() => {
    const makeMat = (inner: string, outer: string, offset: number) =>
      new THREE.ShaderMaterial({
        vertexShader: flameVertexShader,
        fragmentShader: flameFragmentShader,
        uniforms: {
          uTime: { value: 0 },
          uOffset: { value: offset },
          uColorInner: { value: new THREE.Color(inner) },
          uColorOuter: { value: new THREE.Color(outer) },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
    return [
      makeMat('#ff942e', '#9c1f09', 0.0),
      makeMat('#ffd261', '#ea580c', 1.8),
      makeMat('#fff3c4', '#f59e0b', 3.4),
    ];
  }, []);

  // Embers & smoke particles
  const emberData = useMemo(() => {
    const rng = createSeededRandom(812);
    const count = settings.emberCount;
    const pos = new Float32Array(count * 3);
    const seeds = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (rng() - 0.5) * 0.65;
      pos[i * 3 + 1] = 0.2 + rng() * 1.9;
      pos[i * 3 + 2] = (rng() - 0.5) * 0.65;
      seeds[i * 2] = 0.55 + rng() * 0.9;
      seeds[i * 2 + 1] = rng() * Math.PI * 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return { geo, seeds, count };
  }, [settings.emberCount]);

  const smokeData = useMemo(() => {
    const rng = createSeededRandom(913);
    const count = settings.smokeCount;
    const pos = new Float32Array(count * 3);
    const seeds = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (rng() - 0.5) * 0.5;
      pos[i * 3 + 1] = 0.9 + rng() * 2.6;
      pos[i * 3 + 2] = (rng() - 0.5) * 0.5;
      seeds[i * 2] = 0.28 + rng() * 0.32;
      seeds[i * 2 + 1] = rng() * Math.PI * 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return { geo, seeds, count };
  }, [settings.smokeCount]);

  // Populate instanced irregular campfire river stones (10 stones -> 1 draw call!)
  useEffect(() => {
    if (!stonesMeshRef.current) return;
    const rng = createSeededRandom(442);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * 0.88, 0.12, Math.sin(a) * 0.88);
      dummy.rotation.set(rng() * 0.4, rng() * Math.PI * 2, rng() * 0.4);
      const sx = 0.22 + rng() * 0.09;
      const sy = 0.14 + rng() * 0.07;
      const sz = 0.2 + rng() * 0.09;
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      stonesMeshRef.current.setMatrixAt(i, dummy.matrix);
    }
    stonesMeshRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  // Full GPU disposal on unmount / profile switch
  useEffect(() => {
    return () => {
      sofaPBR.dispose();
      woodPBR.dispose();
      rugTex.dispose();
      glowSprite.dispose();
      Object.values(sofaGeos).forEach((g) => g.dispose());
      flameMats.forEach((m) => m.dispose());
      emberData.geo.dispose();
      smokeData.geo.dispose();
    };
  }, [sofaPBR, woodPBR, rugTex, glowSprite, sofaGeos, flameMats, emberData.geo, smokeData.geo]);

  const stripeColors = useMemo(
    () => ['#c83e4d', '#e8b948', '#2c6fb8', '#30855f', '#7e4e9d', '#d97838'],
    []
  );

  useFrame((state, delta) => {
    if (document.hidden) return;
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    // Romantic Boat sailing loop around the cove when boarded
    if (mode === 'boat') {
      boatAngleRef.current += dt * 0.2;
      const r = 19.6;
      const bx = Math.cos(boatAngleRef.current) * r;
      const bz = Math.sin(boatAngleRef.current) * r;
      const nextYaw = -boatAngleRef.current;
      boatPosRef.current = { x: bx, z: bz, yaw: nextYaw };
      if (boatRef.current) {
        boatRef.current.position.set(bx, 0.14 + Math.sin(t * 1.9) * 0.055, bz);
        boatRef.current.rotation.y = nextYaw;
        boatRef.current.rotation.z = Math.sin(t * 1.7) * 0.035;
      }
    } else {
      boatPosRef.current = {
        x: WORLD_POSITIONS.boatRest.x,
        z: WORLD_POSITIONS.boatRest.z,
        yaw: -0.6,
      };
      if (boatRef.current) {
        boatRef.current.position.set(
          WORLD_POSITIONS.boatRest.x,
          0.14 + Math.sin(t * 1.8) * 0.045,
          WORLD_POSITIONS.boatRest.z
        );
        boatRef.current.rotation.y = -0.6;
        boatRef.current.rotation.z = Math.sin(t * 1.5) * 0.03;
      }
    }

    // Hot Air Balloon lift
    const targetY =
      mode === 'balloon' ? 11.2 + Math.sin(t * 0.85) * 0.6 : 1.15 + Math.sin(t * 1.2) * 0.22;
    balloonYRef.current = THREE.MathUtils.lerp(balloonYRef.current, targetY, dt * 1.2);
    if (balloonRef.current) {
      balloonRef.current.position.y = balloonYRef.current;
      balloonRef.current.rotation.y = Math.sin(t * 0.3) * 0.12;
    }

    // Update campfire shader flames & warm flickering light (balanced — no white blowout!)
    flameMats.forEach((m) => {
      m.uniforms.uTime.value = t;
    });
    if (flameLightRef.current) {
      flameLightRef.current.intensity = 7.6 + Math.sin(t * 11) * 1.6 + Math.cos(t * 17) * 0.8;
    }

    // Rising glowing embers
    if (embersRef.current && emberData.count > 0) {
      const pos = embersRef.current.geometry.attributes.position as THREE.BufferAttribute;
      const arr = pos.array as Float32Array;
      for (let i = 0; i < emberData.count; i++) {
        const sp = emberData.seeds[i * 2];
        const ph = emberData.seeds[i * 2 + 1];
        arr[i * 3 + 1] += sp * dt;
        arr[i * 3] += Math.sin(t * 2.4 + ph) * 0.004;
        if (arr[i * 3 + 1] > 2.8) {
          arr[i * 3 + 1] = 0.25;
          arr[i * 3] = Math.sin(ph + t) * 0.25;
          arr[i * 3 + 2] = Math.cos(ph + t) * 0.25;
        }
      }
      pos.needsUpdate = true;
    }

    // Gentle rising smoke wisps
    if (smokeRef.current && smokeData.count > 0) {
      const pos = smokeRef.current.geometry.attributes.position as THREE.BufferAttribute;
      const arr = pos.array as Float32Array;
      for (let i = 0; i < smokeData.count; i++) {
        const sp = smokeData.seeds[i * 2];
        const ph = smokeData.seeds[i * 2 + 1];
        arr[i * 3 + 1] += sp * dt;
        arr[i * 3] += Math.sin(t * 0.9 + ph) * 0.006;
        if (arr[i * 3 + 1] > 4.2) {
          arr[i * 3 + 1] = 0.95;
          arr[i * 3] = Math.sin(ph) * 0.16;
          arr[i * 3 + 2] = Math.cos(ph) * 0.16;
        }
      }
      pos.needsUpdate = true;
    }
  });

  return (
    <group name="interactive-rides">
      {/* Wooden pier / dock leading to the fairy boat */}
      <group position={[13.6, 0.24, 7.2]} rotation={[0, -0.65, 0]}>
        <mesh receiveShadow castShadow>
          <boxGeometry args={[3.6, 0.22, 1.8]} />
          <meshStandardMaterial
            map={woodPBR.map}
            bumpMap={woodPBR.bumpMap}
            bumpScale={0.04}
            roughnessMap={woodPBR.roughnessMap}
          />
        </mesh>
        {[-1.5, 1.5].map((x) => (
          <mesh key={x} position={[x, 0.5, 0.78]}>
            <cylinderGeometry args={[0.08, 0.08, 1.2, 8]} />
            <meshStandardMaterial color="#4e3524" roughness={0.9} />
          </mesh>
        ))}
      </group>

      {/* Romantic Fairy Boat */}
      <group
        ref={boatRef}
        position={[WORLD_POSITIONS.boatRest.x, 0.14, WORLD_POSITIONS.boatRest.z]}
        onClick={(e) => {
          e.stopPropagation();
          interactWithZone('boat');
        }}
        name="romantic-fairy-boat"
      >
        <mesh position={[0, 0.22, 0]} scale={[1.15, 0.55, 2.0]} castShadow>
          <cylinderGeometry args={[0.92, 0.58, 0.95, 20]} />
          <meshPhysicalMaterial color="#125849" roughness={0.48} clearcoat={0.28} />
        </mesh>
        <mesh position={[0, 0.42, 0]}>
          <boxGeometry args={[1.6, 0.1, 0.48]} />
          <meshStandardMaterial
            map={woodPBR.map}
            bumpMap={woodPBR.bumpMap}
            bumpScale={0.02}
            roughness={0.78}
            color="#d8bea0"
          />
        </mesh>
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 1.02, 0.5, Math.sin(a) * 1.72]}>
              <sphereGeometry args={[0.075, 10, 10]} />
              <meshStandardMaterial
                color="#fff6e0"
                emissive="#ffd585"
                emissiveIntensity={1.55}
              />
            </mesh>
          );
        })}
        {[-0.85, 0.85].map((x) => (
          <group key={x} position={[x, 1.15, -1.0]}>
            <mesh>
              <cylinderGeometry args={[0.04, 0.05, 1.8, 8]} />
              <meshStandardMaterial color="#5f3f26" roughness={0.85} />
            </mesh>
            <mesh position={[0, 0.95, 0]}>
              <sphereGeometry args={[0.14, 12, 12]} />
              <meshStandardMaterial
                color="#fff5d9"
                emissive="#ffd080"
                emissiveIntensity={1.6}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* Smooth Glossy Hot Air Balloon */}
      <group
        ref={balloonRef}
        position={[WORLD_POSITIONS.balloon.x, 1.15, WORLD_POSITIONS.balloon.z]}
        onClick={(e) => {
          e.stopPropagation();
          interactWithZone('balloon');
        }}
        name="hot-air-balloon"
      >
        <mesh position={[0, 0.55, 0]} castShadow>
          <boxGeometry args={[1.45, 1.05, 1.45]} />
          <meshStandardMaterial
            map={woodPBR.map}
            bumpMap={woodPBR.bumpMap}
            bumpScale={0.04}
            color="#a97d52"
            roughness={0.92}
          />
        </mesh>
        {[
          [-0.6, 1.5, -0.6],
          [0.6, 1.5, -0.6],
          [-0.6, 1.5, 0.6],
          [0.6, 1.5, 0.6],
        ].map(([x, y, z], i) => (
          <mesh key={i} position={[x, y, z]}>
            <cylinderGeometry args={[0.018, 0.018, 1.25, 6]} />
            <meshStandardMaterial color="#5c4033" roughness={0.9} />
          </mesh>
        ))}
        {/* Smooth high-segment envelope with soft satin sheen */}
        <mesh position={[0, 3.65, 0]} castShadow>
          <sphereGeometry args={[2.25, 28, 24]} />
          <meshPhysicalMaterial color="#f5efe6" roughness={0.36} clearcoat={0.22} />
        </mesh>
        {stripeColors.map((col, idx) => {
          const a = (idx / stripeColors.length) * Math.PI * 2;
          return (
            <mesh
              key={col}
              position={[Math.cos(a) * 0.25, 3.65, Math.sin(a) * 0.25]}
              rotation={[0, a, 0]}
            >
              <sphereGeometry args={[2.28, 14, 18, 0, Math.PI / 3, 0.2, Math.PI - 0.5]} />
              <meshPhysicalMaterial color={col} roughness={0.36} clearcoat={0.25} />
            </mesh>
          );
        })}
      </group>

      {/* --- COZY WOVEN RUG + BIG WHITE LINEN SOFA (exact SOFA_METRICS alignment) --- */}
      <group
        position={[WORLD_POSITIONS.sofa.x, SOFA_METRICS.groundY, WORLD_POSITIONS.sofa.z]}
        rotation={[0, SOFA_METRICS.rotationY, 0]}
        onClick={(e) => {
          e.stopPropagation();
          interactWithZone('campfire');
        }}
        name="white-campfire-sofa"
      >
        {/* Woven bohemian rug resting flush on grass (top = SOFA_METRICS.rugTopY = 0.40) */}
        <mesh position={[0, 0.01, 0.46]} receiveShadow>
          <boxGeometry args={[4.1, 0.02, 2.55]} />
          <meshStandardMaterial map={rugTex} roughness={0.96} />
        </mesh>

        {/* Tapered walnut wood sofa legs (0.00 -> 0.14) */}
        {[
          [-1.34, 0.07, 0.28],
          [1.34, 0.07, 0.28],
          [-1.34, 0.07, -0.4],
          [1.34, 0.07, -0.4],
        ].map(([x, y, z], i) => (
          <mesh key={i} position={[x, y, z]} castShadow>
            <cylinderGeometry args={[0.055, 0.04, 0.14, 10]} />
            <meshStandardMaterial color="#593a24" roughness={0.78} />
          </mesh>
        ))}

        {/* Upholstered lower base frame (0.14 -> 0.38, front edge at z = +0.34) */}
        <mesh position={[0, 0.26, -0.12]} geometry={sofaGeos.base} castShadow receiveShadow>
          <meshPhysicalMaterial
            map={sofaPBR.map}
            bumpMap={sofaPBR.bumpMap}
            bumpScale={0.018}
            roughnessMap={sofaPBR.roughnessMap}
            color="#f5f1ea"
            sheen={0.55}
            sheenColor="#fff8ee"
            sheenRoughness={0.9}
          />
        </mesh>

        {/* Two plush rounded seat cushions (front edge at z = +0.34) */}
        {[-0.69, 0.69].map((x, i) => (
          <mesh
            key={i}
            position={[x, 0.45, -0.05]}
            geometry={sofaGeos.cushion}
            castShadow
            receiveShadow
          >
            <meshPhysicalMaterial
              map={sofaPBR.map}
              bumpMap={sofaPBR.bumpMap}
              bumpScale={0.022}
              roughnessMap={sofaPBR.roughnessMap}
              color="#fbf8f3"
              sheen={0.65}
              sheenColor="#fffdf9"
              sheenRoughness={0.92}
            />
          </mesh>
        ))}

        {/* Cushioned backrest with subtle tufted buttons */}
        <mesh position={[0, 0.86, -0.45]} geometry={sofaGeos.back} castShadow receiveShadow>
          <meshPhysicalMaterial
            map={sofaPBR.map}
            bumpMap={sofaPBR.bumpMap}
            bumpScale={0.022}
            roughnessMap={sofaPBR.roughnessMap}
            color="#f8f4ed"
            sheen={0.65}
            sheenColor="#fffdf9"
            sheenRoughness={0.92}
          />
        </mesh>
        {[-0.95, -0.32, 0.32, 0.95].map((x) => (
          <mesh key={x} position={[x, 0.92, -0.31]}>
            <sphereGeometry args={[0.032, 10, 10]} />
            <meshStandardMaterial color="#d8cfc4" roughness={0.9} />
          </mesh>
        ))}

        {/* Soft rounded armrests */}
        {[-1.46, 1.46].map((x, i) => (
          <mesh
            key={i}
            position={[x, 0.58, -0.12]}
            geometry={sofaGeos.arm}
            castShadow
            receiveShadow
          >
            <meshPhysicalMaterial
              map={sofaPBR.map}
              bumpMap={sofaPBR.bumpMap}
              bumpScale={0.02}
              roughnessMap={sofaPBR.roughnessMap}
              color="#f9f5ef"
              sheen={0.6}
              sheenColor="#fffdf9"
            />
          </mesh>
        ))}

        {/* Soft velvet accent pillows (dusty rose & warm champagne) */}
        <mesh
          position={[-1.12, 0.72, -0.18]}
          rotation={[0.2, 0.32, -0.22]}
          geometry={sofaGeos.pillow}
          castShadow
        >
          <meshPhysicalMaterial color="#dba0b5" roughness={0.9} sheen={0.75} sheenColor="#f5cedc" />
        </mesh>
        <mesh
          position={[1.12, 0.72, -0.18]}
          rotation={[0.2, -0.32, 0.22]}
          geometry={sofaGeos.pillow}
          castShadow
        >
          <meshPhysicalMaterial color="#e6cfa2" roughness={0.9} sheen={0.75} sheenColor="#f8edd2" />
        </mesh>
      </group>

      {/* --- MULTI-LAYERED REALISTIC CAMPFIRE --- */}
      <group
        position={[WORLD_POSITIONS.campfire.x, SOFA_METRICS.groundY, WORLD_POSITIONS.campfire.z]}
        onClick={(e) => {
          e.stopPropagation();
          interactWithZone('campfire');
        }}
        name="beach-campfire"
      >
        {/* Charred ash & ember bed */}
        <mesh position={[0, 0.03, 0]} receiveShadow>
          <cylinderGeometry args={[0.78, 0.85, 0.06, 20]} />
          <meshStandardMaterial
            color="#2b211c"
            emissive="#a8320d"
            emissiveIntensity={0.45}
            roughness={0.98}
          />
        </mesh>

        {/* Instanced river stones ring (1 draw call for all 10 stones!) */}
        <instancedMesh ref={stonesMeshRef} args={[undefined, undefined, 10]} castShadow receiveShadow>
          <dodecahedronGeometry args={[1, 1]} />
          <meshStandardMaterial color="#6e727a" roughness={0.92} metalness={0.05} />
        </instancedMesh>

        {/* Realistic split cedar logs */}
        {[0, 1.05, 2.1, 3.14].map((ry, i) => (
          <mesh key={i} position={[0, 0.2, 0]} rotation={[0.42, ry, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.075, 0.095, 1.08, 10]} />
            <meshStandardMaterial
              map={woodPBR.map}
              bumpMap={woodPBR.bumpMap}
              bumpScale={0.035}
              roughnessMap={woodPBR.roughnessMap}
            />
          </mesh>
        ))}

        {/* 3-layer soft shader flames (no blown-out white cone!) */}
        <mesh position={[0, 0.56, 0]} material={flameMats[0]}>
          <coneGeometry args={[0.44, 1.08, 14, 6, true]} />
        </mesh>
        <mesh position={[0.04, 0.5, -0.02]} material={flameMats[1]} rotation={[0, 0.8, 0.05]}>
          <coneGeometry args={[0.3, 0.88, 12, 6, true]} />
        </mesh>
        <mesh position={[-0.03, 0.42, 0.03]} material={flameMats[2]} rotation={[0, 2.1, -0.04]}>
          <coneGeometry args={[0.18, 0.62, 10, 4, true]} />
        </mesh>

        {/* Rising glowing embers */}
        {emberData.count > 0 && (
          <points ref={embersRef} geometry={emberData.geo}>
            <pointsMaterial
              map={glowSprite}
              color="#ffaa55"
              size={0.14}
              transparent
              opacity={0.9}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </points>
        )}

        {/* Subtle drifting smoke wisps (disabled on LOW tier) */}
        {smokeData.count > 0 && (
          <points ref={smokeRef} geometry={smokeData.geo}>
            <pointsMaterial
              map={glowSprite}
              color="#8d99ae"
              size={0.95}
              transparent
              opacity={0.1}
              depthWrite={false}
            />
          </points>
        )}

        {/* Balanced warm campfire glow lighting the sofa & couple */}
        <pointLight
          ref={flameLightRef}
          position={[0, 0.95, 0]}
          intensity={7.6}
          distance={13}
          decay={2}
          color="#ff8a3d"
        />
      </group>
    </group>
  );
}
