import { useEffect, useRef } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import gsap from 'gsap';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { CAMERA_PRESETS } from '@/config/sceneConfig';
import { useGameStore } from '@/store/useGameStore';

export function CameraRig() {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();

  const cameraPreset = useGameStore((s) => s.cameraPreset);
  const cameraTransitionId = useGameStore((s) => s.cameraTransitionId);
  const autoRotate = useGameStore((s) => s.autoRotate);

  useEffect(() => {
    const preset = CAMERA_PRESETS[cameraPreset];
    if (!preset) return;

    const tl = gsap.timeline();
    tl.to(
      camera.position,
      {
        x: preset.position[0],
        y: preset.position[1],
        z: preset.position[2],
        duration: cameraTransitionId === 0 ? 0.01 : 1.35,
        ease: 'power3.inOut',
      },
      0
    );

    if (controlsRef.current) {
      tl.to(
        controlsRef.current.target,
        {
          x: preset.target[0],
          y: preset.target[1],
          z: preset.target[2],
          duration: cameraTransitionId === 0 ? 0.01 : 1.35,
          ease: 'power3.inOut',
          onUpdate: () => {
            controlsRef.current?.update();
          },
        },
        0
      );
    }

    return () => {
      tl.kill();
    };
  }, [camera, cameraPreset, cameraTransitionId]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.05}
      enablePan={false}
      minDistance={3.8}
      maxDistance={28}
      minPolarAngle={0.28}
      maxPolarAngle={Math.PI / 2 - 0.06}
      autoRotate={autoRotate && cameraPreset === 'orbit'}
      autoRotateSpeed={0.42}
    />
  );
}
