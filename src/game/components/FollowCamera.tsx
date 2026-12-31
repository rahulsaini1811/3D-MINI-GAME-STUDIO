import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { usePlayableGameStore } from '../usePlayableGameStore';
import { cameraBasis, type VehicleTransform, WORLD_POSITIONS } from '../worldLayout';

interface FollowCameraProps {
  boatTransformRef: React.MutableRefObject<VehicleTransform>;
  balloonTransformRef: React.MutableRefObject<VehicleTransform>;
  ferrisGondolaTransformRef: React.MutableRefObject<VehicleTransform>;
}

export function FollowCamera({
  boatTransformRef,
  balloonTransformRef,
  ferrisGondolaTransformRef,
}: FollowCameraProps) {
  const { camera, gl } = useThree();
  const orbitYawRef = useRef(0);
  const orbitPitchRef = useRef(0.16);
  const targetYawRef = useRef(0);
  const targetPitchRef = useRef(0.16);
  const draggingRef = useRef(false);
  const lastPtrRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const lookTargetRef = useRef(new THREE.Vector3(0, 2.2, 4));
  const cameraResetId = usePlayableGameStore((s) => s.cameraResetId);
  const mode = usePlayableGameStore((s) => s.mode);
  const lastResetRef = useRef(cameraResetId);

  useEffect(() => {
    if (cameraResetId !== lastResetRef.current) {
      lastResetRef.current = cameraResetId;
      targetYawRef.current = 0;
      targetPitchRef.current = 0.16;
    }
  }, [cameraResetId]);

  useEffect(() => {
    // Gently recenter view when entering a scenic ride/sofa mode
    if (mode === 'campfire') {
      targetYawRef.current = 0;
      targetPitchRef.current = 0.16;
    } else if (mode === 'celebrate') {
      targetYawRef.current = 0;
      targetPitchRef.current = 0.12;
    } else if (mode === 'walk') {
      targetYawRef.current = 0;
      targetPitchRef.current = 0.16;
    }
  }, [mode]);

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
      targetYawRef.current -= dx * 0.0062;
      targetPitchRef.current = Math.max(
        0.08,
        Math.min(0.88, targetPitchRef.current + dy * 0.0048)
      );
    };
    const onUp = () => {
      draggingRef.current = false;
    };
    const onWheel = (e: WheelEvent) => {
      usePlayableGameStore.getState().adjustCameraZoom(e.deltaY * 0.00065);
    };

    dom.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    dom.addEventListener('wheel', onWheel, { passive: true });
    return () => {
      dom.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      dom.removeEventListener('wheel', onWheel);
    };
  }, [gl]);

  useFrame((_, delta) => {
    const s = usePlayableGameStore.getState();
    const dt = Math.min(delta, 0.05);

    // Smoothly damp manual orbit angles for buttery feel
    orbitYawRef.current = THREE.MathUtils.lerp(orbitYawRef.current, targetYawRef.current, dt * 8);
    orbitPitchRef.current = THREE.MathUtils.lerp(
      orbitPitchRef.current,
      targetPitchRef.current,
      dt * 8
    );

    const yaw = orbitYawRef.current;
    const pitch = orbitPitchRef.current;
    cameraBasis.yaw = yaw;

    const desiredTarget = new THREE.Vector3();
    const desiredPos = new THREE.Vector3();

    if (s.mode === 'boat') {
      // Front-3/4 camera looking straight into the two boat passenger seats (never clips hull)
      const bt = boatTransformRef.current;
      desiredTarget.set(bt.x, bt.y + 1.05, bt.z);
      const dist = 5.4 * s.cameraZoom;
      const a = bt.ry + 0.32 + yaw;
      desiredPos.set(
        bt.x + Math.sin(a) * dist,
        bt.y + 2.15 + pitch * 3.2,
        bt.z + Math.cos(a) * dist
      );
    } else if (s.mode === 'balloon') {
      // Clear front-3/4 view straight into the wicker basket passenger seats & characters
      const bl = balloonTransformRef.current;
      desiredTarget.set(bl.x, bl.y + 1.05, bl.z);
      const dist = 6.2 * s.cameraZoom;
      const a = bl.ry + 0.25 + yaw;
      desiredPos.set(
        bl.x + Math.sin(a) * dist,
        bl.y + 2.25 + pitch * 3.4,
        bl.z + Math.cos(a) * dist
      );
    } else if (s.mode === 'ferris') {
      const fg = ferrisGondolaTransformRef.current;
      desiredTarget.set(fg.x, fg.y + 0.4, fg.z);
      const dist = 4.65 * s.cameraZoom;
      const a = fg.ry + 0.14 + yaw;
      desiredPos.set(
        fg.x + Math.sin(a) * dist,
        fg.y + 1.05 + pitch * 2.2,
        fg.z + Math.cos(a) * dist
      );
    } else if (s.mode === 'campfire') {
      // Front-3/4 cinematic view tailored for each cozy sofa pose!
      const sx = WORLD_POSITIONS.sofa.x;
      const sz = WORLD_POSITIONS.sofa.z;
      const fx = WORLD_POSITIONS.campfire.x;
      const fz = WORLD_POSITIONS.campfire.z;
      const isClosePose = s.sofaPose === 'kiss' || s.sofaPose === 'hug';
      const isWidePose = s.sofaPose === 'lap' || s.sofaPose === 'laying';
      desiredTarget.set(
        isClosePose ? sx : sx * 0.75 + fx * 0.25,
        isClosePose ? 1.48 : 1.28,
        isClosePose ? sz : sz * 0.75 + fz * 0.25
      );
      const dist = (isClosePose ? 4.35 : isWidePose ? 4.85 : 5.6) * s.cameraZoom;
      const frontAngle = Math.PI * 0.75 + (isWidePose ? 0.06 : 0.18) + yaw;
      desiredPos.set(
        desiredTarget.x + Math.sin(frontAngle) * dist,
        (isClosePose ? 1.65 : 1.85) + pitch * 2.8,
        desiredTarget.z + Math.cos(frontAngle) * dist
      );
    } else if (s.mode === 'celebrate') {
      desiredTarget.set(WORLD_POSITIONS.clockTower.x, 7.6, WORLD_POSITIONS.clockTower.z);
      const dist = 20.5 * s.cameraZoom;
      desiredPos.set(
        Math.sin(yaw) * dist,
        5.2 + pitch * 4.5,
        WORLD_POSITIONS.clockTower.z + Math.cos(yaw) * dist
      );
    } else {
      // Closer, lower cozy third-person follow camera behind Rahul & Bubu
      const [px, pz] = s.playerPos;
      desiredTarget.set(px, 1.85, pz - 1.1);
      const dist = 7.4 * s.cameraZoom;
      desiredPos.set(
        px + Math.sin(yaw) * Math.cos(pitch) * dist,
        1.45 + Math.sin(pitch) * dist,
        pz + Math.cos(yaw) * Math.cos(pitch) * dist
      );
    }

    // Clamp above ocean surface so camera never clips underwater
    desiredPos.y = Math.max(1.25, desiredPos.y);

    camera.position.lerp(desiredPos, Math.min(1, dt * 5.2));
    lookTargetRef.current.lerp(desiredTarget, Math.min(1, dt * 6.0));
    camera.lookAt(lookTargetRef.current);
  });

  return null;
}
