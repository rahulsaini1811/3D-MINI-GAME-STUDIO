import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { QualitySettings } from '@/config/sceneConfig';
import { createSeededRandom } from '@/utils/device';
import {
  createBoatWoodPlanksPBR,
  createSofaFabricPBR,
  createSoftGlowSprite,
  createWickerBasketPBR,
  createWoodLogPBR,
  createWovenRugTexture,
} from '../pbrTextures';
import { usePlayableGameStore } from '../usePlayableGameStore';
import {
  BALLOON_METRICS,
  BOAT_METRICS,
  SOFA_METRICS,
  type VehicleTransform,
  WORLD_POSITIONS,
} from '../worldLayout';

interface InteractiveRidesProps {
  boatTransformRef: React.MutableRefObject<VehicleTransform>;
  balloonTransformRef: React.MutableRefObject<VehicleTransform>;
  settings: QualitySettings;
}

/**
 * Reusable individual upholstered passenger seat for both the Hot Air Balloon & Boat.
 */
function PassengerSeat({
  position,
  floorY,
  seatTopY,
  fabricPBR,
  accentColor,
  cushionGeo,
  backGeo,
  armGeo,
}: {
  position: [number, number, number];
  floorY: number;
  seatTopY: number;
  fabricPBR: ReturnType<typeof createSofaFabricPBR>;
  accentColor: string;
  cushionGeo: THREE.BufferGeometry;
  backGeo: THREE.BufferGeometry;
  armGeo: THREE.BufferGeometry;
}) {
  const pedestalH = seatTopY - floorY - 0.14;
  return (
    <group position={position}>
      {/* Solid varnished wood base pedestal sitting flush on floorY */}
      <mesh position={[0, floorY + pedestalH / 2, -0.02]} castShadow receiveShadow>
        <boxGeometry args={[0.58, pedestalH, 0.56]} />
        <meshStandardMaterial color="#4e321e" roughness={0.72} />
      </mesh>
      {/* Plush beveled fabric seat cushion (top = seatTopY) */}
      <mesh
        position={[0, seatTopY - 0.08, 0.02]}
        geometry={cushionGeo}
        castShadow
        receiveShadow
      >
        <meshPhysicalMaterial
          map={fabricPBR.map}
          bumpMap={fabricPBR.bumpMap}
          bumpScale={0.015}
          roughnessMap={fabricPBR.roughnessMap}
          color={accentColor}
          sheen={0.55}
          sheenColor="#fff8ee"
        />
      </mesh>
      {/* Cushioned backrest */}
      <mesh
        position={[0, seatTopY + 0.34, -0.28]}
        rotation={[-0.08, 0, 0]}
        geometry={backGeo}
        castShadow
        receiveShadow
      >
        <meshPhysicalMaterial
          map={fabricPBR.map}
          bumpMap={fabricPBR.bumpMap}
          bumpScale={0.015}
          roughnessMap={fabricPBR.roughnessMap}
          color={accentColor}
          sheen={0.55}
          sheenColor="#fff8ee"
        />
      </mesh>
      {/* Small armrests */}
      {[-0.35, 0.35].map((ax) => (
        <mesh key={ax} position={[ax, seatTopY + 0.16, -0.02]} geometry={armGeo} castShadow>
          <meshStandardMaterial color="#6a4326" roughness={0.58} metalness={0.05} />
        </mesh>
      ))}
    </group>
  );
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

export function InteractiveRides({
  boatTransformRef,
  balloonTransformRef,
  settings,
}: InteractiveRidesProps) {
  const mode = usePlayableGameStore((s) => s.mode);
  const interactWithZone = usePlayableGameStore((s) => s.interactWithZone);

  const boatRef = useRef<THREE.Group>(null);
  const leftOarRef = useRef<THREE.Group>(null);
  const rightOarRef = useRef<THREE.Group>(null);
  const boatAngleRef = useRef(0.55);
  const balloonRef = useRef<THREE.Group>(null);
  const burnerLightRef = useRef<THREE.PointLight>(null);
  const flameLightRef = useRef<THREE.PointLight>(null);
  const stonesMeshRef = useRef<THREE.InstancedMesh>(null);
  const embersRef = useRef<THREE.Points>(null);
  const smokeRef = useRef<THREE.Points>(null);

  // Reusable PBR textures scaled to active graphics profile
  const sofaPBR = useMemo(() => createSofaFabricPBR(settings.textureSize, 3), [settings.textureSize]);
  const boatPBR = useMemo(() => createBoatWoodPlanksPBR(settings.textureSize), [settings.textureSize]);
  const wickerPBR = useMemo(() => createWickerBasketPBR(settings.textureSize), [settings.textureSize]);
  const woodPBR = useMemo(() => createWoodLogPBR(settings.textureSize), [settings.textureSize]);
  const rugTex = useMemo(() => createWovenRugTexture(), []);
  const glowSprite = useMemo(() => createSoftGlowSprite(), []);

  // Reusable beveled geometries (sofa + vehicle seats) disposed cleanly on unmount
  const sofaGeos = useMemo(() => {
    const base = new RoundedBoxGeometry(SOFA_METRICS.seatWidth + 0.18, 0.24, 0.92, 4, 0.06);
    const cushion = new RoundedBoxGeometry(1.36, 0.2, 0.78, 5, 0.08);
    const back = new RoundedBoxGeometry(SOFA_METRICS.seatWidth + 0.18, 0.84, 0.26, 5, 0.1);
    const arm = new RoundedBoxGeometry(0.26, 0.56, 0.92, 4, 0.09);
    const pillow = new RoundedBoxGeometry(0.42, 0.36, 0.16, 4, 0.07);
    const vCushion = new RoundedBoxGeometry(0.68, 0.16, 0.62, 4, 0.06);
    const vBack = new RoundedBoxGeometry(0.68, 0.62, 0.16, 4, 0.06);
    const vArm = new RoundedBoxGeometry(0.08, 0.09, 0.52, 3, 0.03);
    return { base, cushion, back, arm, pillow, vCushion, vBack, vArm };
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
      boatPBR.dispose();
      wickerPBR.dispose();
      woodPBR.dispose();
      rugTex.dispose();
      glowSprite.dispose();
      Object.values(sofaGeos).forEach((g) => g.dispose());
      flameMats.forEach((m) => m.dispose());
      emberData.geo.dispose();
      smokeData.geo.dispose();
    };
  }, [
    sofaPBR,
    boatPBR,
    wickerPBR,
    woodPBR,
    rugTex,
    glowSprite,
    sofaGeos,
    flameMats,
    emberData.geo,
    smokeData.geo,
  ]);

  const stripeColors = useMemo(
    () => ['#c83e4d', '#e8b948', '#2c6fb8', '#30855f', '#7e4e9d', '#d97838'],
    []
  );

  useFrame((state, delta) => {
    if (document.hidden) return;
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    // Romantic Boat sailing loop around the cove with lockstep transform sync
    if (mode === 'boat') {
      boatAngleRef.current += dt * 0.18;
      const r = 19.8;
      const bx = Math.cos(boatAngleRef.current) * r;
      const bz = Math.sin(boatAngleRef.current) * r;
      const by = 0.1 + Math.sin(t * 1.9) * 0.055;
      const rx = Math.sin(t * 1.35) * 0.025;
      const ry = -boatAngleRef.current;
      const rz = Math.sin(t * 1.7) * 0.032;
      boatTransformRef.current = { x: bx, y: by, z: bz, rx, ry, rz };
      if (boatRef.current) {
        boatRef.current.position.set(bx, by, bz);
        boatRef.current.rotation.set(rx, ry, rz);
      }
    } else {
      const by = 0.1 + Math.sin(t * 1.7) * 0.045;
      const rx = Math.sin(t * 1.2) * 0.018;
      const ry = -0.6;
      const rz = Math.sin(t * 1.5) * 0.025;
      boatTransformRef.current = {
        x: WORLD_POSITIONS.boatRest.x,
        y: by,
        z: WORLD_POSITIONS.boatRest.z,
        rx,
        ry,
        rz,
      };
      if (boatRef.current) {
        boatRef.current.position.set(WORLD_POSITIONS.boatRest.x, by, WORLD_POSITIONS.boatRest.z);
        boatRef.current.rotation.set(rx, ry, rz);
      }
    }

    // Gentle synchronized wooden oar rowing animation
    const oarSweep = mode === 'boat' ? Math.sin(t * 2.2) * 0.34 : Math.sin(t * 0.7) * 0.04;
    if (leftOarRef.current && rightOarRef.current) {
      leftOarRef.current.rotation.y = oarSweep;
      leftOarRef.current.rotation.z = mode === 'boat' ? 0.55 + Math.cos(t * 2.2) * 0.16 : 0.7;
      rightOarRef.current.rotation.y = -oarSweep;
      rightOarRef.current.rotation.z = mode === 'boat' ? -0.55 - Math.cos(t * 2.2) * 0.16 : -0.7;
    }

    // Hot Air Balloon lift & gentle realistic sway with lockstep transform sync
    const targetY =
      mode === 'balloon' ? 11.4 + Math.sin(t * 0.85) * 0.55 : 0.72 + Math.sin(t * 1.2) * 0.16;
    const nextY = THREE.MathUtils.lerp(balloonTransformRef.current.y, targetY, dt * 1.25);
    const swayRx = Math.sin(t * 0.65) * (mode === 'balloon' ? 0.028 : 0.01);
    const swayRy = Math.sin(t * 0.28) * 0.12;
    const swayRz = Math.cos(t * 0.58) * (mode === 'balloon' ? 0.032 : 0.012);
    balloonTransformRef.current = {
      x: WORLD_POSITIONS.balloon.x,
      y: nextY,
      z: WORLD_POSITIONS.balloon.z,
      rx: swayRx,
      ry: swayRy,
      rz: swayRz,
    };
    if (balloonRef.current) {
      balloonRef.current.position.set(WORLD_POSITIONS.balloon.x, nextY, WORLD_POSITIONS.balloon.z);
      balloonRef.current.rotation.set(swayRx, swayRy, swayRz);
    }
    if (burnerLightRef.current) {
      burnerLightRef.current.intensity = 5.4 + Math.sin(t * 8.5) * 1.2;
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
      <group position={[13.6, 0.36, 7.2]} rotation={[0, -0.65, 0]}>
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

      {/* Romantic Fairy Boat with sculpted interior & 2 individual upholstered passenger seats */}
      <group
        ref={boatRef}
        position={[WORLD_POSITIONS.boatRest.x, 0.1, WORLD_POSITIONS.boatRest.z]}
        onClick={(e) => {
          e.stopPropagation();
          interactWithZone('boat');
        }}
        name="romantic-fairy-boat"
      >
        {/* Outer classic honey-amber wooden plank rowboat hull */}
        <mesh position={[0, 0.16, 0]} scale={[1.18, 0.56, 2.02]} castShadow receiveShadow>
          <cylinderGeometry args={[1.0, 0.62, 1.0, 24]} />
          <meshStandardMaterial
            map={boatPBR.map}
            bumpMap={boatPBR.bumpMap}
            bumpScale={0.05}
            roughnessMap={boatPBR.roughnessMap}
            roughness={0.62}
          />
        </mesh>
        {/* Dark mahogany bow stem strip matching reference boat */}
        <mesh position={[0, 0.25, 1.86]} rotation={[0.48, 0, 0]} castShadow>
          <boxGeometry args={[0.13, 0.68, 0.14]} />
          <meshStandardMaterial color="#783c15" roughness={0.65} />
        </mesh>
        {/* Inner varnished warm cedar wooden deck floor (top = BOAT_METRICS.floorY = 0.24) */}
        <mesh position={[0, BOAT_METRICS.floorY - 0.04, 0]} scale={[1.08, 1.0, 1.88]} receiveShadow>
          <cylinderGeometry args={[0.92, 0.86, 0.08, 24]} />
          <meshStandardMaterial
            map={boatPBR.map}
            bumpMap={boatPBR.bumpMap}
            bumpScale={0.025}
            roughness={0.68}
            color="#a96028"
          />
        </mesh>
        {/* Rich dark walnut/mahogany wooden gunwale rim trim */}
        <mesh position={[0, 0.44, 0]} scale={[1.17, 1, 2.0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.99, 0.058, 8, 32]} />
          <meshStandardMaterial color="#8f4818" roughness={0.55} />
        </mesh>

        {/* Pair of animated wooden oars mounted on side oarlocks */}
        <group ref={leftOarRef} position={[-1.12, 0.52, -0.08]} rotation={[0, 0, 0.7]}>
          <mesh position={[-0.75, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.032, 0.04, 1.65, 8]} />
            <meshStandardMaterial color="#d48940" roughness={0.62} />
          </mesh>
          <mesh position={[-1.58, 0, 0]} scale={[1.4, 0.25, 0.55]} castShadow>
            <boxGeometry args={[0.38, 0.22, 0.34]} />
            <meshStandardMaterial color="#bd6e26" roughness={0.68} />
          </mesh>
        </group>
        <group ref={rightOarRef} position={[1.12, 0.52, -0.08]} rotation={[0, 0, -0.7]}>
          <mesh position={[0.75, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.032, 0.04, 1.65, 8]} />
            <meshStandardMaterial color="#d48940" roughness={0.62} />
          </mesh>
          <mesh position={[1.58, 0, 0]} scale={[1.4, 0.25, 0.55]} castShadow>
            <boxGeometry args={[0.38, 0.22, 0.34]} />
            <meshStandardMaterial color="#bd6e26" roughness={0.68} />
          </mesh>
        </group>

        {/* Two comfortable individual upholstered passenger seats facing forward (+Z) */}
        <PassengerSeat
          position={[BOAT_METRICS.leftSeatX, 0, BOAT_METRICS.seatZ]}
          floorY={BOAT_METRICS.floorY}
          seatTopY={BOAT_METRICS.seatTopY}
          fabricPBR={sofaPBR}
          accentColor="#f8f3eb"
          cushionGeo={sofaGeos.vCushion}
          backGeo={sofaGeos.vBack}
          armGeo={sofaGeos.vArm}
        />
        <PassengerSeat
          position={[BOAT_METRICS.rightSeatX, 0, BOAT_METRICS.seatZ]}
          floorY={BOAT_METRICS.floorY}
          seatTopY={BOAT_METRICS.seatTopY}
          fabricPBR={sofaPBR}
          accentColor="#f6e7ec"
          cushionGeo={sofaGeos.vCushion}
          backGeo={sofaGeos.vBack}
          armGeo={sofaGeos.vArm}
        />

        {/* Wooden footrest bar directly in front of both seats */}
        <mesh position={[0, BOAT_METRICS.floorY + 0.03, 0.42]} receiveShadow>
          <boxGeometry args={[1.45, 0.06, 0.28]} />
          <meshStandardMaterial color="#8c5c38" roughness={0.78} />
        </mesh>

        {/* Warm fairy light orbs around boat rim */}
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 1.12, 0.56, Math.sin(a) * 1.88]}>
              <sphereGeometry args={[0.07, 10, 10]} />
              <meshStandardMaterial color="#fff6e0" emissive="#ffd585" emissiveIntensity={1.45} />
            </mesh>
          );
        })}

        {/* Dual warm lantern poles near the stern */}
        {[-0.92, 0.92].map((x) => (
          <group key={x} position={[x, 1.15, -1.2]}>
            <mesh>
              <cylinderGeometry args={[0.038, 0.048, 1.65, 8]} />
              <meshStandardMaterial color="#5f3f26" roughness={0.85} />
            </mesh>
            <mesh position={[0, 0.88, 0]}>
              <sphereGeometry args={[0.13, 12, 12]} />
              <meshStandardMaterial color="#fff5d9" emissive="#ffd080" emissiveIntensity={1.5} />
            </mesh>
          </group>
        ))}
        {/* Soft warm interior boat light */}
        <pointLight position={[0, 1.65, -0.2]} intensity={3.8} distance={7.5} decay={2} color="#ffd89e" />
      </group>

      {/* --- HOT AIR BALLOON WITH HAND-WOVEN WICKER BASKET & 2 PASSENGER SEATS --- */}
      <group
        ref={balloonRef}
        position={[WORLD_POSITIONS.balloon.x, 0.72, WORLD_POSITIONS.balloon.z]}
        onClick={(e) => {
          e.stopPropagation();
          interactWithZone('balloon');
        }}
        name="hot-air-balloon"
      >
        {/* Solid wooden interior floor deck (top = BALLOON_METRICS.floorY = 0.14) */}
        <mesh position={[0, BALLOON_METRICS.floorY / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[BALLOON_METRICS.width, BALLOON_METRICS.floorY, BALLOON_METRICS.depth]} />
          <meshStandardMaterial
            map={woodPBR.map}
            bumpMap={woodPBR.bumpMap}
            bumpScale={0.03}
            color="#a98055"
            roughness={0.84}
          />
        </mesh>

        {/* Woven wicker basket walls (back & sides higher, front lowered slightly for clear seating visibility) */}
        {/* Back wall */}
        <mesh position={[0, BALLOON_METRICS.wallHeight / 2 + 0.08, -BALLOON_METRICS.depth / 2 + 0.07]} castShadow receiveShadow>
          <boxGeometry args={[BALLOON_METRICS.width, BALLOON_METRICS.wallHeight, 0.14]} />
          <meshStandardMaterial
            map={wickerPBR.map}
            bumpMap={wickerPBR.bumpMap}
            bumpScale={0.04}
            roughnessMap={wickerPBR.roughnessMap}
          />
        </mesh>
        {/* Front low safety wall (keeps feet/legs visible from front-3/4 camera) */}
        <mesh position={[0, 0.34, BALLOON_METRICS.depth / 2 - 0.07]} castShadow receiveShadow>
          <boxGeometry args={[BALLOON_METRICS.width, 0.42, 0.14]} />
          <meshStandardMaterial
            map={wickerPBR.map}
            bumpMap={wickerPBR.bumpMap}
            bumpScale={0.04}
            roughnessMap={wickerPBR.roughnessMap}
          />
        </mesh>
        {/* Left & Right side walls */}
        {[-BALLOON_METRICS.width / 2 + 0.07, BALLOON_METRICS.width / 2 - 0.07].map((x) => (
          <mesh key={x} position={[x, 0.48, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.14, 0.72, BALLOON_METRICS.depth]} />
            <meshStandardMaterial
              map={wickerPBR.map}
              bumpMap={wickerPBR.bumpMap}
              bumpScale={0.04}
              roughnessMap={wickerPBR.roughnessMap}
            />
          </mesh>
        ))}

        {/* Padded leather safety railing framing the top of the basket */}
        <mesh position={[0, 0.96, -BALLOON_METRICS.depth / 2 + 0.07]}>
          <boxGeometry args={[BALLOON_METRICS.width + 0.08, 0.09, 0.18]} />
          <meshStandardMaterial color="#4a2816" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.78, BALLOON_METRICS.depth / 2 - 0.07]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.032, 0.032, BALLOON_METRICS.width, 10]} />
          <meshStandardMaterial color="#d4a548" metalness={0.78} roughness={0.28} />
        </mesh>
        {/* Brass safety stanchion posts + corner fairy lights */}
        {[
          [-1.02, -0.92],
          [1.02, -0.92],
          [-1.02, 0.92],
          [1.02, 0.92],
        ].map(([x, z], i) => (
          <group key={i} position={[x, 0, z]}>
            <mesh position={[0, 1.38, 0]}>
              <cylinderGeometry args={[0.025, 0.025, 2.5, 8]} />
              <meshStandardMaterial color="#8c6844" roughness={0.7} />
            </mesh>
            <mesh position={[0, 1.0, 0]}>
              <sphereGeometry args={[0.075, 10, 10]} />
              <meshStandardMaterial color="#fff7df" emissive="#ffd17a" emissiveIntensity={1.55} />
            </mesh>
          </group>
        ))}

        {/* Two comfortable individual passenger seats inside the wicker basket */}
        <PassengerSeat
          position={[BALLOON_METRICS.leftSeatX, 0, BALLOON_METRICS.seatZ]}
          floorY={BALLOON_METRICS.floorY}
          seatTopY={BALLOON_METRICS.seatTopY}
          fabricPBR={sofaPBR}
          accentColor="#fbf5eb"
          cushionGeo={sofaGeos.vCushion}
          backGeo={sofaGeos.vBack}
          armGeo={sofaGeos.vArm}
        />
        <PassengerSeat
          position={[BALLOON_METRICS.rightSeatX, 0, BALLOON_METRICS.seatZ]}
          floorY={BALLOON_METRICS.floorY}
          seatTopY={BALLOON_METRICS.seatTopY}
          fabricPBR={sofaPBR}
          accentColor="#f8e8ee"
          cushionGeo={sofaGeos.vCushion}
          backGeo={sofaGeos.vBack}
          armGeo={sofaGeos.vArm}
        />

        {/* Overhead burner assembly & soft warm illumination inside the basket */}
        <mesh position={[0, 2.5, 0]}>
          <cylinderGeometry args={[0.24, 0.16, 0.24, 12]} />
          <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[0, 2.75, 0]} material={flameMats[1]}>
          <coneGeometry args={[0.28, 0.62, 10, 4, true]} />
        </mesh>
        <pointLight
          ref={burnerLightRef}
          position={[0, 2.35, 0.15]}
          intensity={5.4}
          distance={9}
          decay={2}
          color="#ffaa55"
        />

        {/* Smooth satin balloon envelope above the basket */}
        <mesh position={[0, 4.95, 0]} castShadow>
          <sphereGeometry args={[2.35, 28, 24]} />
          <meshPhysicalMaterial color="#f5efe6" roughness={0.36} clearcoat={0.22} />
        </mesh>
        {stripeColors.map((col, idx) => {
          const a = (idx / stripeColors.length) * Math.PI * 2;
          return (
            <mesh
              key={col}
              position={[Math.cos(a) * 0.25, 4.95, Math.sin(a) * 0.25]}
              rotation={[0, a, 0]}
            >
              <sphereGeometry args={[2.38, 14, 18, 0, Math.PI / 3, 0.2, Math.PI - 0.5]} />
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
