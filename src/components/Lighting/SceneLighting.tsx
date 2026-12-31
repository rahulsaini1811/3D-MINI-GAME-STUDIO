interface SceneLightingProps {
  shadows?: boolean;
  shadowMapSize?: number;
  moonPosition?: [number, number, number];
}

export function SceneLighting({
  shadows = true,
  shadowMapSize = 1024,
  moonPosition = [18, 17, -42],
}: SceneLightingProps) {
  return (
    <>
      <hemisphereLight args={['#8fb4ff', '#1b263b', 0.65]} />
      <ambientLight intensity={0.28} color="#9db8ff" />

      {/* Moonlight directional key */}
      <directionalLight
        position={moonPosition}
        intensity={1.55}
        color="#ffe8c2"
        castShadow={shadows}
        shadow-mapSize-width={shadowMapSize}
        shadow-mapSize-height={shadowMapSize}
        shadow-camera-near={10}
        shadow-camera-far={95}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-bias={-0.0005}
      />

      {/* Warm romantic island accent lights (kept low in count for performance) */}
      <pointLight
        position={[0, 2.3, -0.5]}
        intensity={14}
        distance={11}
        decay={2}
        color="#ffba7a"
      />
      <pointLight
        position={[-2.0, 2.0, 1.0]}
        intensity={8}
        distance={8}
        decay={2}
        color="#ff9ebb"
      />
      <pointLight position={[2.0, 2.0, 1.0]} intensity={8} distance={8} decay={2} color="#ffd580" />
    </>
  );
}
