import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { usePlayableGameStore } from '../usePlayableGameStore';
import { WORLD_POSITIONS } from '../worldLayout';

interface FollowCameraProps {
  boatPosRef: React.MutableRefObject<{ x: number; z: number; yaw: number }>;
  balloonYRef: React.MutableRefObject<number>;
}

export function FollowCamera({ boatPosRef, balloonYRef }: FollowCameraProps) {
  const { camera, gl } = useThree();
  const orbitYawRef = useRef(0);
  const orbitPitchRef = useRef(0.32);
  const draggingRef = useRef(false);
  const lastPtrRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const lookTargetRef = useRef(new THREE.Vector3(0, 2, 0));

  useEffect(() => {
    const dom = gl.domElement;

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      draggingRef.current = true;
      lastPtrRef.current = { x: e.clientX, y: e.clientY };
    };
    const onMove = (e: PointerEvent) => {
      if (!draggingRef.current) return;
      const dx = e.clientX - lastPtrRef.current.x;
      const dy = e.clientY - lastPtrRef.current.y;
      lastPtrRef.current = { x: e.clientX, y: e.clientY };
      orbitYawRef.current -= dx * 0.0065;
      orbitPitchRef.current = Math.max(0.08, Math.min(0.95, orbitPitchRef.current + dy * 0.005));
    };
    const onUp = () => {
      draggingRef.current = false;
    };
    const onWheel = (e: WheelEvent) => {
      usePlayableGameStore.getState().adjustCameraZoom(e.deltaY * 0.0007);
    };

    dom.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    dom.addEventListener('wheel', onWheel, { passive: true });
    return () => {
      dom.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      dom.removeEventListener('wheel', onWheel);
    };
  }, [gl]);

  useFrame((_, delta) => {
    const s = usePlayableGameStore.getState();
    const dt = Math.min(delta, 0.05);
    const desiredTarget = new THREE.Vector3();
    const desiredPos = new THREE.Vector3();

    if (s.mode === 'boat') {
      const { x, z, yaw } = boatPosRef.current;
      desiredTarget.set(x, 1.35, z);
      const dist = 6.2 * s.cameraZoom;
      const a = yaw + orbitYawRef.current;
      desiredPos.set(
        x + Math.sin(a) * dist,
        2.75 + orbitPitchRef.current * 4,
        z + Math.cos(a) * dist
      );
    } else if (s.mode === 'balloon') {
      const by = balloonYRef.current;
      desiredTarget.set(WORLD_POSITIONS.balloon.x, by + 1.5, WORLD_POSITIONS.balloon.z);
      const dist = 12 * s.cameraZoom;
      desiredPos.set(
        WORLD_POSITIONS.balloon.x + Math.sin(orbitYawRef.current) * dist,
        by + 4.5 + orbitPitchRef.current * 5,
        WORLD_POSITIONS.balloon.z + Math.cos(orbitYawRef.current) * dist
      );
    } else if (s.mode === 'campfire') {
      desiredTarget.set(WORLD_POSITIONS.campfire.x - 0.3, 1.15, WORLD_POSITIONS.campfire.z + 0.1);
      const dist = 8.4 * s.cameraZoom;
      desiredPos.set(
        WORLD_POSITIONS.campfire.x - 5.2 * Math.cos(orbitYawRef.current) * (dist / 8.4),
        3.2 + orbitPitchRef.current * 2.2,
        WORLD_POSITIONS.campfire.z + 5.8 * Math.sin(orbitYawRef.current + 1.0) * (dist / 8.4)
      );
    } else if (s.mode === 'celebrate') {
      desiredTarget.set(WORLD_POSITIONS.clockTower.x, 6.2, WORLD_POSITIONS.clockTower.z);
      desiredPos.set(0, 4.2, 13.5 * s.cameraZoom);
    } else {
      const [px, pz] = s.playerPos;
      desiredTarget.set(px, 1.65, pz);
      const dist = 8.4 * s.cameraZoom;
      const pitch = orbitPitchRef.current;
      const yaw = orbitYawRef.current;
      desiredPos.set(
        px + Math.sin(yaw) * Math.cos(pitch) * dist,
        1.8 + Math.sin(pitch) * dist,
        pz + Math.cos(yaw) * Math.cos(pitch) * dist
      );
    }

    camera.position.lerp(desiredPos, Math.min(1, dt * 4.2));
    lookTargetRef.current.lerp(desiredTarget, Math.min(1, dt * 5.2));
    camera.lookAt(lookTargetRef.current);
  });

  return null;
}
