import { Float, Text } from '@react-three/drei';

interface CustomText3DProps {
  text: string;
  position?: [number, number, number];
  fontSize?: number;
  color?: string;
}

export function CustomText3D({
  text,
  position = [0, 3.25, -1.05],
  fontSize = 0.68,
  color = '#ffe599',
}: CustomText3DProps) {
  return (
    <Float speed={1.6} rotationIntensity={0.08} floatIntensity={0.28}>
      <Text
        position={position}
        fontSize={fontSize}
        color={color}
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.025}
        outlineColor="#ff5c8d"
        letterSpacing={0.06}
      >
        {text}
      </Text>
    </Float>
  );
}
