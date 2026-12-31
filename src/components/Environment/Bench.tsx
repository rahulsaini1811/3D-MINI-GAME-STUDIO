interface BenchProps {
  position?: [number, number, number];
  rotationY?: number;
}

export function Bench({ position = [0, 0.62, -0.35], rotationY = 0 }: BenchProps) {
  return (
    <group position={position} rotation={[0, rotationY, 0]} name="romantic-bench">
      {/* Seat planks */}
      {[-0.14, 0.02, 0.18].map((z, idx) => (
        <mesh key={idx} position={[0, 0.36, z]} castShadow receiveShadow>
          <boxGeometry args={[1.55, 0.055, 0.12]} />
          <meshStandardMaterial color="#8d5524" roughness={0.78} />
        </mesh>
      ))}

      {/* Backrest planks */}
      {[0.58, 0.74].map((y, idx) => (
        <mesh key={idx} position={[0, y, -0.22]} rotation={[-0.18, 0, 0]} castShadow>
          <boxGeometry args={[1.55, 0.1, 0.05]} />
          <meshStandardMaterial color="#9c6130" roughness={0.78} />
        </mesh>
      ))}

      {/* Wrought-iron legs and armrests */}
      {[-0.64, 0.64].map((x, idx) => (
        <group key={idx} position={[x, 0, 0]}>
          <mesh position={[0, 0.18, 0.18]} castShadow>
            <boxGeometry args={[0.06, 0.36, 0.06]} />
            <meshStandardMaterial color="#202530" metalness={0.7} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.4, -0.2]} castShadow>
            <boxGeometry args={[0.06, 0.8, 0.06]} />
            <meshStandardMaterial color="#202530" metalness={0.7} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.52, 0.0]} castShadow>
            <boxGeometry args={[0.07, 0.05, 0.46]} />
            <meshStandardMaterial color="#202530" metalness={0.7} roughness={0.35} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
