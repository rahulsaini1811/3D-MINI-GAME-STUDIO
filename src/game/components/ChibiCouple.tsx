import { useEffect, useMemo, useRef } from 'react';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createKnitTexture } from '../pbrTextures';
import type { SofaPose } from '../types';
import { usePlayableGameStore } from '../usePlayableGameStore';
import {
  BALLOON_METRICS,
  BOAT_METRICS,
  FERRIS_METRICS,
  SOFA_METRICS,
  type VehicleTransform,
  WORLD_POSITIONS,
} from '../worldLayout';

type HugPhase = 'idle' | 'approach' | 'embrace' | 'hold' | 'release';

interface HugRuntimeState {
  active: boolean;
  phase: HugPhase;
  approachW: number; // 0 -> 1 turn/step closer & start raising arms
  embraceW: number; // 0 -> 1 bend elbows into full wrap, close eyes, tilt head
  holdTime: number; // elapsed seconds in hold for gentle sway/breathing
}

const HUG_APPROACH_END = 0.8;
const HUG_EMBRACE_END = 1.8;
const HUG_HOLD_END = 5.4;
const HUG_RELEASE_END = 6.4;

const ARM_UPPER_LEN = 0.23;
const ARM_FORE_LEN = 0.23;
const DOWN_VEC = new THREE.Vector3(0, -1, 0);

// Pre-allocated scratch math objects for zero-GC 2-bone IK in useFrame
const _ikS = new THREE.Vector3();
const _ikT = new THREE.Vector3();
const _ikToT = new THREE.Vector3();
const _ikDir = new THREE.Vector3();
const _ikPole = new THREE.Vector3();
const _ikE = new THREE.Vector3();
const _ikU1 = new THREE.Vector3();
const _ikU2 = new THREE.Vector3();
const _ikTorsoWQ = new THREE.Quaternion();
const _ikInvTorsoQ = new THREE.Quaternion();
const _ikArmWQ = new THREE.Quaternion();
const _ikTargetArmQ = new THREE.Quaternion();
const _ikTargetElbowQ = new THREE.Quaternion();

interface RigHandles {
  torso: THREE.Group | null;
  leftArm: THREE.Group | null;
  rightArm: THREE.Group | null;
  leftElbow: THREE.Group | null;
  rightElbow: THREE.Group | null;
}

/**
 * Zero-allocation analytical 2-bone IK for hugging arms.
 * Smoothly slerps shoulder & elbow quaternions toward exact back/waist contact points
 * while keeping elbows naturally bent and clear of the partner's torso.
 */
function blendTwoBoneHugIK(
  arm: THREE.Group | null,
  elbow: THREE.Group | null,
  ownerTorso: THREE.Group | null,
  partnerTorso: THREE.Group | null,
  partnerTargetLocal: THREE.Vector3,
  ownerPoleLocal: THREE.Vector3,
  blendWeight: number
) {
  if (!arm || !elbow || !ownerTorso || !partnerTorso || blendWeight <= 0.001) return;

  arm.getWorldPosition(_ikS);
  _ikT.copy(partnerTargetLocal).applyMatrix4(partnerTorso.matrixWorld);
  _ikPole.copy(ownerPoleLocal).transformDirection(ownerTorso.matrixWorld).normalize();

  _ikToT.subVectors(_ikT, _ikS);
  const rawDist = _ikToT.length();
  if (rawDist < 0.001) return;

  // Keep a slight natural bend (<= 0.94 * full reach) so arms never lock stiffly straight
  const maxR = (ARM_UPPER_LEN + ARM_FORE_LEN) * 0.94;
  const minR = 0.14;
  const d = Math.max(minR, Math.min(maxR, rawDist));
  _ikDir.copy(_ikToT).multiplyScalar(1 / rawDist);

  const cosA = Math.max(
    -1,
    Math.min(
      1,
      (ARM_UPPER_LEN * ARM_UPPER_LEN + d * d - ARM_FORE_LEN * ARM_FORE_LEN) /
        (2 * ARM_UPPER_LEN * d)
    )
  );
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));

  // Gram-Schmidt pole vector perpendicular to shoulder->hand axis
  _ikPole.addScaledVector(_ikDir, -_ikPole.dot(_ikDir));
  if (_ikPole.lengthSq() < 1e-5) {
    _ikPole.set(0, 0, 1);
  } else {
    _ikPole.normalize();
  }

  _ikE
    .copy(_ikS)
    .addScaledVector(_ikDir, ARM_UPPER_LEN * cosA)
    .addScaledVector(_ikPole, ARM_UPPER_LEN * sinA);

  // Upper arm direction in owner's torso-local space
  ownerTorso.getWorldQuaternion(_ikTorsoWQ);
  _ikInvTorsoQ.copy(_ikTorsoWQ).invert();
  _ikU1.subVectors(_ikE, _ikS).normalize().applyQuaternion(_ikInvTorsoQ);
  _ikTargetArmQ.setFromUnitVectors(DOWN_VEC, _ikU1);

  arm.quaternion.slerp(_ikTargetArmQ, blendWeight);

  // Forearm direction in arm's updated local space
  _ikArmWQ.multiplyQuaternions(_ikTorsoWQ, arm.quaternion).invert();
  _ikU2
    .copy(_ikS)
    .addScaledVector(_ikDir, d)
    .sub(_ikE)
    .normalize()
    .applyQuaternion(_ikArmWQ);
  _ikTargetElbowQ.setFromUnitVectors(DOWN_VEC, _ikU2);

  elbow.quaternion.slerp(_ikTargetElbowQ, blendWeight);
}

// Reusable hug target & pole constants (owner/partner torso-local space)
const _standBoyRTarget = new THREE.Vector3(0.06, 0.39, -0.185);
const _standBoyLTarget = new THREE.Vector3(-0.06, 0.22, -0.185);
const _standGirlLTarget = new THREE.Vector3(-0.06, 0.23, -0.185);
const _standGirlRTarget = new THREE.Vector3(0.06, 0.38, -0.185);

const _poleRightOut = new THREE.Vector3(0.95, 0.08, 0.25);
const _poleLeftOut = new THREE.Vector3(-0.95, -0.08, 0.25);
const _poleBackRight = new THREE.Vector3(0.45, 0.12, -0.88);
const _poleBackLeft = new THREE.Vector3(-0.45, -0.08, -0.88);
const _poleFrontLeft = new THREE.Vector3(-0.65, -0.18, 0.72);
const _poleFrontRight = new THREE.Vector3(0.65, -0.12, 0.72);

// Seated hug targets (inner arm wraps behind partner back, outer arm rests warmly across waist/chest)
const _seatBoyRTarget = new THREE.Vector3(0.07, 0.36, -0.185);
const _seatBoyLTarget = new THREE.Vector3(-0.09, 0.23, 0.195);
const _seatGirlLTarget = new THREE.Vector3(-0.07, 0.26, -0.185);
const _seatGirlRTarget = new THREE.Vector3(0.09, 0.33, 0.195);

function smooth01(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

interface CharacterProps {
  variant: 'boy' | 'girl';
  localX: number;
  baseRotationY?: number;
  walking: boolean;
  sitting: boolean;
  vehicleMode: 'boat' | 'balloon' | 'ferris' | null;
  vehicleSeated: boolean;
  sofaSit: boolean;
  sofaPose: SofaPose;
  holdingHandsOnSofa: boolean;
  isHugging: boolean;
  hugStateRef: React.MutableRefObject<HugRuntimeState>;
  handlesRef: React.MutableRefObject<RigHandles>;
  dancing: boolean;
  label: string;
  showHeartBadge?: boolean;
  speech?: string | null;
  knitMap: THREE.CanvasTexture;
}

const lerp = THREE.MathUtils.lerp;

function CharacterRig({
  variant,
  localX,
  baseRotationY = 0,
  walking,
  sitting,
  vehicleMode,
  vehicleSeated,
  sofaSit,
  sofaPose,
  holdingHandsOnSofa,
  isHugging,
  hugStateRef,
  handlesRef,
  dancing,
  label,
  showHeartBadge = false,
  speech = null,
  knitMap,
}: CharacterProps) {
  const isGirl = variant === 'girl';
  const rootRef = useRef<THREE.Group>(null);
  const torsoRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftThighRef = useRef<THREE.Group>(null);
  const rightThighRef = useRef<THREE.Group>(null);
  const leftKneeRef = useRef<THREE.Group>(null);
  const rightKneeRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftElbowRef = useRef<THREE.Group>(null);
  const rightElbowRef = useRef<THREE.Group>(null);
  const leftEyeRef = useRef<THREE.Mesh>(null);
  const rightEyeRef = useRef<THREE.Mesh>(null);

  useEffect(() => {
    const h = handlesRef.current;
    h.torso = torsoRef.current;
    h.leftArm = leftArmRef.current;
    h.rightArm = rightArmRef.current;
    h.leftElbow = leftElbowRef.current;
    h.rightElbow = rightElbowRef.current;
    return () => {
      h.torso = null;
      h.leftArm = null;
      h.rightArm = null;
      h.leftElbow = null;
      h.rightElbow = null;
    };
  }, [handlesRef]);

  const coatColor = isGirl ? '#cbb39b' : '#1b5f4a';
  const pantsColor = isGirl ? '#2b2d38' : '#1f2836';
  const scarfColor = isGirl ? '#c4527e' : '#d6cbb8';
  const hairColor = '#231812';
  const skinColor = '#ecc6ad';
  const phase = isGirl ? 0.65 : 0;

  const STAND_HIP_Y = 0.56;
  const SOFA_HIP_Y = SOFA_METRICS.seatHeightFromGround;

  useFrame((state, delta) => {
    if (document.hidden) return;
    const dt = Math.min(delta, 0.05);
    const k = Math.min(1, dt * 10.5);
    const t = state.clock.elapsedTime + phase;
    const hs = hugStateRef.current;
    const hugActive = hs.active;
    const aW = hugActive ? hs.approachW : 0;
    const eW = hugActive ? hs.embraceW : 0;
    const sway = hugActive ? Math.sin(hs.holdTime * 1.45) * 0.025 * eW : 0;
    const breath = hugActive ? Math.sin(hs.holdTime * 2.1) * 0.014 * eW : 0;

    // Default target pose values
    let px = localX;
    let py = STAND_HIP_Y;
    let pz = 0;
    let rx = 0;
    let ry = baseRotationY;
    let rz = 0;

    let torsoRx = Math.sin(t * 1.9) * 0.015;
    let torsoRy = 0;
    let torsoRz = 0;
    let headRx = Math.sin(t * 1.1) * 0.02;
    let headRy = Math.sin(t * 0.9) * 0.08;
    let headRz = Math.sin(t * 1.4) * 0.03;

    let lThighRx = 0;
    let rThighRx = 0;
    let lThighRy = 0;
    let rThighRy = 0;
    let lKneeRx = 0.04;
    let rKneeRx = 0.04;

    let lArmRx = 0.08;
    let lArmRy = 0;
    let lArmRz = -0.12;
    let rArmRx = 0.08;
    let rArmRy = 0;
    let rArmRz = 0.12;

    // Natural slight elbow bend at rest
    let lElbowRx = -0.16;
    const lElbowRz = 0;
    let rElbowRx = -0.16;
    const rElbowRz = 0;

    let eyesClosed = false;

    if (sofaSit) {
      if (sofaPose === 'sit' || sofaPose === 'hug') {
        px = localX;
        py = SOFA_HIP_Y;
        pz = SOFA_METRICS.coupleSeatLocalZ;
        ry = isGirl ? -0.09 : 0.09;
        torsoRx = -0.1 + Math.sin(t * 1.9) * 0.015;
        headRy = (isGirl ? -0.22 : 0.22) + Math.sin(t * 0.7) * 0.08;
        headRz = (isGirl ? 0.07 : -0.07) + Math.sin(t * 1.1) * 0.025;
        headRx = 0.08 + Math.sin(t * 0.9) * 0.02;
        lThighRx = -Math.PI / 2 + 0.05;
        rThighRx = -Math.PI / 2 + 0.05;
        lThighRy = 0.06;
        rThighRy = -0.06;
        lKneeRx = Math.PI / 2 - 0.06;
        rKneeRx = Math.PI / 2 - 0.06;

        if (holdingHandsOnSofa) {
          if (!isGirl) {
            rArmRx = -0.92;
            rArmRy = 0.12;
            rArmRz = 0.64;
            rElbowRx = -0.5;
            lArmRx = -0.68;
            lArmRy = -0.08;
            lArmRz = -0.1;
            lElbowRx = -0.45;
          } else {
            lArmRx = -0.92;
            lArmRy = -0.12;
            lArmRz = -0.64;
            lElbowRx = -0.5;
            rArmRx = -0.68;
            rArmRy = 0.08;
            rArmRz = 0.1;
            rElbowRx = -0.45;
          }
        }
      } else if (sofaPose === 'kiss') {
        // Hips angled slightly forward so all 4 boots stay flat on the woven rug (zero sofa clipping!),
        // while upper bodies & heads turn tenderly inward toward each other for the kiss!
        px = isGirl ? 0.24 : -0.24;
        py = SOFA_HIP_Y;
        pz = -0.02;
        ry = isGirl ? -0.45 : 0.45;
        torsoRx = 0.1;
        headRy = isGirl ? -0.95 : 0.95;
        headRx = 0.14;
        headRz = isGirl ? 0.08 : -0.08;
        eyesClosed = true;

        lThighRx = -Math.PI / 2 + 0.05;
        rThighRx = -Math.PI / 2 + 0.05;
        lKneeRx = Math.PI / 2 - 0.06;
        rKneeRx = Math.PI / 2 - 0.06;

        // Tender arms holding each other warmly
        if (!isGirl) {
          rArmRx = -0.95;
          rArmRy = 0.25;
          rArmRz = 0.65;
          rElbowRx = -0.6;
          lArmRx = -0.68;
          lArmRz = -0.18;
          lElbowRx = -0.48;
        } else {
          lArmRx = -0.95;
          lArmRy = -0.25;
          lArmRz = -0.65;
          lElbowRx = -0.6;
          rArmRx = -0.68;
          rArmRz = 0.18;
          rElbowRx = -0.48;
        }
      } else if (sofaPose === 'lap') {
        // Reference Image 3: Rahul sits right side, Muskan lays across left cushion with head on Rahul's lap!
        if (!isGirl) {
          px = 0.62;
          py = SOFA_HIP_Y;
          pz = -0.02;
          ry = -0.18;
          torsoRx = -0.06;
          headRx = 0.28 + Math.sin(t * 0.9) * 0.02;
          headRy = -0.3;
          headRz = -0.08;
          lThighRx = -Math.PI / 2 + 0.05;
          rThighRx = -Math.PI / 2 + 0.05;
          lKneeRx = Math.PI / 2 - 0.06;
          rKneeRx = Math.PI / 2 - 0.06;
          lArmRx = -0.78;
          lArmRz = -0.55;
          lElbowRx = -0.5;
          rArmRx = -0.55;
          rArmRz = 0.18;
          rElbowRx = -0.4;
        } else {
          px = -0.24;
          py = SOFA_HIP_Y + 0.17;
          pz = 0.02;
          rx = 0.04;
          ry = 0.08;
          rz = -Math.PI / 2 + 0.1;
          torsoRx = 0;
          headRx = -0.1;
          headRy = 0.4;
          headRz = 0.14;
          lThighRx = -0.82;
          rThighRx = -0.75;
          lKneeRx = 1.38;
          rKneeRx = 1.32;
          lArmRx = -0.08;
          lArmRz = 0.06;
          lElbowRx = -0.35;
          rArmRx = -0.22;
          rArmRz = -0.08;
          rElbowRx = -0.3;
        }
      } else if (sofaPose === 'laying') {
        // Reference Image 1: Cuddled laying together along the plush sofa!
        if (!isGirl) {
          px = 0.0;
          py = SOFA_HIP_Y + 0.15;
          pz = -0.11;
          rz = -Math.PI / 2;
          ry = 0;
          rx = -0.06;
          torsoRx = 0;
          headRx = 0.05;
          headRy = 0.08;
          headRz = 0;
          eyesClosed = true;
          lThighRx = -0.08;
          rThighRx = -0.06;
          lKneeRx = 0.14;
          rKneeRx = 0.1;
          lArmRx = -0.18;
          lArmRz = -0.08;
          lElbowRx = -0.3;
          rArmRx = -0.22;
          rArmRz = 0.12;
          rElbowRx = -0.3;
        } else {
          px = -0.18;
          py = SOFA_HIP_Y + 0.34;
          pz = 0.08;
          rz = -Math.PI / 2 + 0.1;
          ry = 0.14;
          rx = 0.08;
          torsoRx = 0.04;
          headRx = -0.08;
          headRy = -0.22;
          headRz = -0.08;
          eyesClosed = true;
          lThighRx = -0.2;
          rThighRx = -0.15;
          lKneeRx = 0.34;
          rKneeRx = 0.26;
          lArmRx = -0.12;
          lArmRz = 0.12;
          lElbowRx = -0.35;
          rArmRx = -0.2;
          rArmRz = -0.1;
          rElbowRx = -0.35;
        }
      }
    } else if (vehicleMode === 'ferris') {
      if (vehicleSeated) {
        px = isGirl ? FERRIS_METRICS.rightSeatX : FERRIS_METRICS.leftSeatX;
        py = FERRIS_METRICS.gondolaSeatTopY;
        pz = FERRIS_METRICS.gondolaSeatZ;
        ry = isGirl ? -0.06 : 0.06;
        torsoRx = -0.08 + Math.sin(t * 1.6) * 0.014;
        headRy = (isGirl ? -0.14 : 0.14) + Math.sin(t * 0.75) * 0.12;
        headRx = 0.04;
        lThighRx = -Math.PI / 2 + 0.05;
        rThighRx = -Math.PI / 2 + 0.05;
        lThighRy = 0.05;
        rThighRy = -0.05;
        lKneeRx = Math.PI / 2 - 0.06;
        rKneeRx = Math.PI / 2 - 0.06;
        lArmRx = -0.62;
        lArmRz = -0.12;
        lElbowRx = -0.45;
        rArmRx = -0.62;
        rArmRz = 0.12;
        rElbowRx = -0.45;
      } else {
        px = isGirl ? FERRIS_METRICS.rightSeatX : FERRIS_METRICS.leftSeatX;
        py = FERRIS_METRICS.gondolaFloorY + 0.56;
        pz = 0.2;
        ry = 0;
        lArmRx = -0.35;
        lArmRz = -0.1;
        lElbowRx = -0.22;
        rArmRx = -0.35;
        rArmRz = 0.1;
        rElbowRx = -0.22;
      }
    } else if (vehicleMode === 'balloon') {
      if (vehicleSeated) {
        px = isGirl ? BALLOON_METRICS.rightSeatX : BALLOON_METRICS.leftSeatX;
        py = BALLOON_METRICS.seatTopY;
        pz = BALLOON_METRICS.seatZ;
        ry = isGirl ? -0.06 : 0.06;
        torsoRx = -0.08 + Math.sin(t * 1.6) * 0.014;
        headRy = (isGirl ? -0.14 : 0.14) + Math.sin(t * 0.75) * 0.12;
        headRx = 0.06;
        lThighRx = -Math.PI / 2 + 0.05;
        rThighRx = -Math.PI / 2 + 0.05;
        lThighRy = 0.05;
        rThighRy = -0.05;
        lKneeRx = Math.PI / 2 - 0.06;
        rKneeRx = Math.PI / 2 - 0.06;
        lArmRx = -0.62;
        lArmRz = -0.14;
        lElbowRx = -0.45;
        rArmRx = -0.62;
        rArmRz = 0.14;
        rElbowRx = -0.45;
      } else {
        px = isGirl ? BALLOON_METRICS.rightSeatX : BALLOON_METRICS.leftSeatX;
        py = BALLOON_METRICS.standHipY;
        pz = BALLOON_METRICS.standZ;
        ry = 0;
        torsoRx = Math.sin(t * 1.7) * 0.015;
        lArmRx = -0.45;
        lArmRz = -0.1;
        lElbowRx = -0.22;
        rArmRx = -0.45;
        rArmRz = 0.1;
        rElbowRx = -0.22;
      }
    } else if (vehicleMode === 'boat') {
      if (vehicleSeated) {
        px = isGirl ? BOAT_METRICS.rightSeatX : BOAT_METRICS.leftSeatX;
        py = BOAT_METRICS.seatTopY;
        pz = BOAT_METRICS.seatZ;
        ry = isGirl ? -0.06 : 0.06;
        torsoRx = -0.08 + Math.sin(t * 1.6) * 0.014;
        headRy = (isGirl ? -0.14 : 0.14) + Math.sin(t * 0.75) * 0.1;
        headRx = 0.05;
        lThighRx = -Math.PI / 2 + 0.05;
        rThighRx = -Math.PI / 2 + 0.05;
        lThighRy = 0.05;
        rThighRy = -0.05;
        lKneeRx = Math.PI / 2 - 0.06;
        rKneeRx = Math.PI / 2 - 0.06;
        if (!isGirl) {
          rArmRx = -0.82;
          rArmRz = 0.42;
          rElbowRx = -0.5;
          lArmRx = -0.6;
          lArmRz = -0.14;
          lElbowRx = -0.42;
        } else {
          lArmRx = -0.82;
          lArmRz = -0.42;
          lElbowRx = -0.5;
          rArmRx = -0.6;
          rArmRz = 0.14;
          rElbowRx = -0.42;
        }
      } else {
        px = isGirl ? BOAT_METRICS.rightSeatX : BOAT_METRICS.leftSeatX;
        py = BOAT_METRICS.standHipY;
        pz = BOAT_METRICS.standZ;
        ry = 0;
        torsoRx = Math.sin(t * 1.7) * 0.015;
        lArmRx = 0.08;
        lArmRz = -0.1;
        rArmRx = 0.08;
        rArmRz = 0.1;
      }
    } else if (sitting) {
      py = 0.36;
      lThighRx = -Math.PI / 2 + 0.05;
      rThighRx = -Math.PI / 2 + 0.05;
      lKneeRx = Math.PI / 2 - 0.06;
      rKneeRx = Math.PI / 2 - 0.06;
    } else if (dancing && !hugActive) {
      py = STAND_HIP_Y + Math.abs(Math.sin(t * 6.0)) * 0.1;
      rz = Math.sin(t * 6.0) * 0.09;
      lArmRx = -0.3;
      lArmRz = -2.0 - Math.sin(t * 6.5) * 0.35;
      lElbowRx = -0.45;
      rArmRx = -0.3;
      rArmRz = 2.0 + Math.sin(t * 6.5) * 0.35;
      rElbowRx = -0.45;
    } else if (walking && !hugActive) {
      const swing = Math.sin(t * 9.0) * 0.48;
      py = STAND_HIP_Y + Math.abs(Math.sin(t * 9.0)) * 0.05;
      rz = Math.sin(t * 9.0) * 0.025;
      lThighRx = swing;
      rThighRx = -swing;
      lKneeRx = swing > 0 ? 0.25 : 0.04;
      rKneeRx = swing < 0 ? 0.25 : 0.04;
      lArmRx = -swing * 0.65;
      lElbowRx = -0.25;
      rArmRx = swing * 0.65;
      rElbowRx = -0.25;
    }

    // --- COORDINATED 4-PHASE ELBOW-ARTICULATED HUG BLEND ---
    if (hugActive && (aW > 0.001 || eW > 0.001)) {
      const isSeatedRide =
        (sofaSit && (sofaPose === 'sit' || sofaPose === 'hug')) ||
        (vehicleMode !== null && vehicleSeated);

      if (isSeatedRide) {
        // SEATED HUG: hips stay anchored on seat cushions, legs/feet stay planted on floor/rug,
        // upper torsos lean affectionately toward each other, inner arm wraps upper back/waist via 2-bone IK!
        const seatHugX = sofaSit ? 0.28 : vehicleMode === 'ferris' ? 0.29 : 0.33;
        px = lerp(px, isGirl ? seatHugX : -seatHugX, aW);
        ry = lerp(ry, isGirl ? -0.18 : 0.18, aW);

        // Gentle asymmetric upper-body lean so heads nestle beside each other (headDist >= 0.45!)
        const leanRz = isGirl ? 0.1 : -0.02;
        torsoRx = lerp(torsoRx, (isGirl ? 0.04 : 0.01) + breath, eW);
        torsoRy = lerp(torsoRy, isGirl ? -0.28 : 0.24, eW);
        torsoRz = lerp(torsoRz, leanRz + sway * 0.55, eW);

        headRx = lerp(headRx, isGirl ? 0.12 : 0.06, eW);
        headRy = lerp(headRy, isGirl ? -0.26 : 0.2, eW);
        headRz = lerp(headRz, isGirl ? 0.1 : -0.06, eW);

        // Approach gently lifts arms forward before IK slerps them into full back/waist embrace!
        lArmRx = lerp(lArmRx, -0.82, aW * 0.65);
        rArmRx = lerp(rArmRx, -0.82, aW * 0.65);
        lElbowRx = lerp(lElbowRx, -0.35, aW * 0.65);
        rElbowRx = lerp(rElbowRx, -0.35, aW * 0.65);

        if (eW > 0.45) eyesClosed = true;
      } else {
        // STANDING HUG (walk mode anywhere, or standing inside boat/balloon/ferris):
        // Face-to-face with slight Z stagger so cheeks nestle side-by-side (zero head clipping!).
        const standX = isGirl ? 0.21 : -0.21;
        const standZ = isGirl ? 0.13 : -0.13;
        const standRy = isGirl ? -1.48 : 1.48;
        const basePz = vehicleMode ? pz : 0;

        px = lerp(px, standX, aW);
        pz = lerp(basePz, basePz + standZ, aW);
        ry = lerp(ry, standRy, aW);
        rz = lerp(rz, sway * 0.45, eW);

        torsoRx = lerp(torsoRx, (isGirl ? 0.03 : 0.02) + breath, eW);
        torsoRy = lerp(torsoRy, isGirl ? -0.04 : 0.04, eW);
        torsoRz = lerp(torsoRz, sway * 0.55, eW);

        // Heads tilt gently side-by-side (zero face/beanie clipping!)
        headRx = lerp(headRx, isGirl ? 0.1 : 0.06, eW);
        headRy = lerp(headRy, isGirl ? 0.1 : -0.1, eW);
        headRz = lerp(headRz, isGirl ? 0.16 : -0.14, eW);

        // Feet remain planted solidly on ground/floor
        lThighRx = lerp(lThighRx, -0.04, aW);
        rThighRx = lerp(rThighRx, 0.04, aW);
        lKneeRx = lerp(lKneeRx, 0.05, aW);
        rKneeRx = lerp(rKneeRx, 0.05, aW);

        // Approach gently lifts arms forward; exact 2-bone IK wraps them around partner back/waist!
        lArmRx = lerp(lArmRx, -0.88, aW * 0.7);
        rArmRx = lerp(rArmRx, -0.88, aW * 0.7);
        lElbowRx = lerp(lElbowRx, -0.35, aW * 0.7);
        rElbowRx = lerp(rElbowRx, -0.35, aW * 0.7);

        if (eW > 0.45) eyesClosed = true;
      }
    }

    // Smoothly interpolate every joint for silky transitions!
    if (rootRef.current) {
      rootRef.current.position.set(
        lerp(rootRef.current.position.x, px, k),
        lerp(rootRef.current.position.y, py, k),
        lerp(rootRef.current.position.z, pz, k)
      );
      rootRef.current.rotation.set(
        lerp(rootRef.current.rotation.x, rx, k),
        lerp(rootRef.current.rotation.y, ry, k),
        lerp(rootRef.current.rotation.z, rz, k)
      );
    }

    if (torsoRef.current) {
      torsoRef.current.rotation.set(
        lerp(torsoRef.current.rotation.x, torsoRx, k),
        lerp(torsoRef.current.rotation.y, torsoRy, k),
        lerp(torsoRef.current.rotation.z, torsoRz, k)
      );
    }

    if (headRef.current) {
      headRef.current.rotation.set(
        lerp(headRef.current.rotation.x, headRx, k),
        lerp(headRef.current.rotation.y, headRy, k),
        lerp(headRef.current.rotation.z, headRz, k)
      );
    }

    if (leftThighRef.current && rightThighRef.current && leftKneeRef.current && rightKneeRef.current) {
      leftThighRef.current.rotation.x = lerp(leftThighRef.current.rotation.x, lThighRx, k);
      rightThighRef.current.rotation.x = lerp(rightThighRef.current.rotation.x, rThighRx, k);
      leftThighRef.current.rotation.y = lerp(leftThighRef.current.rotation.y, lThighRy, k);
      rightThighRef.current.rotation.y = lerp(rightThighRef.current.rotation.y, rThighRy, k);
      leftKneeRef.current.rotation.x = lerp(leftKneeRef.current.rotation.x, lKneeRx, k);
      rightKneeRef.current.rotation.x = lerp(rightKneeRef.current.rotation.x, rKneeRx, k);
    }

    if (leftArmRef.current && rightArmRef.current) {
      leftArmRef.current.rotation.set(
        lerp(leftArmRef.current.rotation.x, lArmRx, k),
        lerp(leftArmRef.current.rotation.y, lArmRy, k),
        lerp(leftArmRef.current.rotation.z, lArmRz, k)
      );
      rightArmRef.current.rotation.set(
        lerp(rightArmRef.current.rotation.x, rArmRx, k),
        lerp(rightArmRef.current.rotation.y, rArmRy, k),
        lerp(rightArmRef.current.rotation.z, rArmRz, k)
      );
    }

    if (leftElbowRef.current && rightElbowRef.current) {
      leftElbowRef.current.rotation.set(
        lerp(leftElbowRef.current.rotation.x, lElbowRx, k),
        0,
        lerp(leftElbowRef.current.rotation.z, lElbowRz, k)
      );
      rightElbowRef.current.rotation.set(
        lerp(rightElbowRef.current.rotation.x, rElbowRx, k),
        0,
        lerp(rightElbowRef.current.rotation.z, rElbowRz, k)
      );
    }

    // Natural eye blink or softly closed eyes for kiss / laying / hug embrace
    const blinkCycle = (state.clock.elapsedTime + (isGirl ? 1.8 : 0.4)) % 4.6;
    const eyeScaleY = eyesClosed || blinkCycle > 4.46 ? 0.12 : 1.0;
    if (leftEyeRef.current && rightEyeRef.current) {
      leftEyeRef.current.scale.y = lerp(leftEyeRef.current.scale.y, eyeScaleY, 0.35);
      rightEyeRef.current.scale.y = lerp(rightEyeRef.current.scale.y, eyeScaleY, 0.35);
    }
  });

  return (
    <group ref={rootRef} position={[localX, STAND_HIP_Y, 0]}>
      {/* Soft contact occlusion disc under hips when seated on sofa, balloon seat, or boat seat */}
      {((sofaSit && (sofaPose === 'sit' || sofaPose === 'kiss' || (sofaPose === 'lap' && !isGirl))) ||
        (vehicleMode !== null && vehicleSeated)) && (
        <mesh position={[0, -0.008, 0.08]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.26, 18]} />
          <meshBasicMaterial color="#3c342e" transparent opacity={0.28} depthWrite={false} />
        </mesh>
      )}

      {/* --- ARTICULATED LEFT LEG --- */}
      <group ref={leftThighRef} position={[-0.105, 0.0, 0]}>
        <mesh position={[0, -0.25, 0]} castShadow receiveShadow>
          <capsuleGeometry args={[0.07, 0.38, 6, 12]} />
          <meshStandardMaterial color={pantsColor} roughness={0.9} />
        </mesh>
        <group ref={leftKneeRef} position={[0, -0.5, 0]}>
          <mesh position={[0, -0.22, 0]} castShadow receiveShadow>
            <capsuleGeometry args={[0.058, 0.34, 6, 12]} />
            <meshStandardMaterial color={pantsColor} roughness={0.9} />
          </mesh>
          <mesh position={[0, -0.495, 0.06]} castShadow receiveShadow>
            <boxGeometry args={[0.115, 0.09, 0.21]} />
            <meshStandardMaterial color="#3b2316" roughness={0.62} metalness={0.08} />
          </mesh>
        </group>
      </group>

      {/* --- ARTICULATED RIGHT LEG --- */}
      <group ref={rightThighRef} position={[0.105, 0.0, 0]}>
        <mesh position={[0, -0.25, 0]} castShadow receiveShadow>
          <capsuleGeometry args={[0.07, 0.38, 6, 12]} />
          <meshStandardMaterial color={pantsColor} roughness={0.9} />
        </mesh>
        <group ref={rightKneeRef} position={[0, -0.5, 0]}>
          <mesh position={[0, -0.22, 0]} castShadow receiveShadow>
            <capsuleGeometry args={[0.058, 0.34, 6, 12]} />
            <meshStandardMaterial color={pantsColor} roughness={0.9} />
          </mesh>
          <mesh position={[0, -0.495, 0.06]} castShadow receiveShadow>
            <boxGeometry args={[0.115, 0.09, 0.21]} />
            <meshStandardMaterial color="#3b2316" roughness={0.62} metalness={0.08} />
          </mesh>
        </group>
      </group>

      {/* --- TORSO, CLOTHING, ARMS, HEAD --- */}
      <group ref={torsoRef}>
        <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
          <capsuleGeometry args={[0.18, 0.14, 6, 14]} />
          <meshStandardMaterial color={pantsColor} roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
          <capsuleGeometry args={[0.185, 0.28, 8, 16]} />
          <meshPhysicalMaterial
            color={coatColor}
            roughness={0.86}
            sheen={0.55}
            sheenColor={isGirl ? '#ead9c7' : '#3a8c72'}
            sheenRoughness={0.85}
          />
        </mesh>
        <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.19, isGirl ? 0.25 : 0.2, 0.2, 16]} />
          <meshPhysicalMaterial
            color={coatColor}
            roughness={0.88}
            sheen={0.45}
            sheenColor={isGirl ? '#ead9c7' : '#3a8c72'}
          />
        </mesh>

        {!isGirl && (
          <mesh position={[0, 0.48, -0.15]} castShadow>
            <sphereGeometry args={[0.145, 14, 12]} />
            <meshStandardMaterial color="#154d3c" roughness={0.9} />
          </mesh>
        )}

        <mesh position={[0, 0.51, 0.01]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.14, 0.056, 10, 22]} />
          <meshPhysicalMaterial
            map={isGirl ? knitMap : undefined}
            color={scarfColor}
            roughness={0.94}
            sheen={0.5}
          />
        </mesh>

        {/* 2-segment elbow-articulated LEFT arm (23cm upper + 23cm forearm) */}
        <group ref={leftArmRef} position={[-0.22, 0.43, 0.03]}>
          <mesh position={[0, -ARM_UPPER_LEN / 2, 0]} castShadow receiveShadow>
            <capsuleGeometry args={[0.052, 0.16, 6, 10]} />
            <meshPhysicalMaterial color={coatColor} roughness={0.86} sheen={0.4} />
          </mesh>
          <group ref={leftElbowRef} position={[0, -ARM_UPPER_LEN, 0]}>
            <mesh castShadow>
              <sphereGeometry args={[0.05, 10, 10]} />
              <meshPhysicalMaterial color={coatColor} roughness={0.86} sheen={0.4} />
            </mesh>
            <mesh position={[0, -ARM_FORE_LEN / 2, 0]} castShadow receiveShadow>
              <capsuleGeometry args={[0.048, 0.16, 6, 10]} />
              <meshPhysicalMaterial color={coatColor} roughness={0.86} sheen={0.4} />
            </mesh>
            <mesh position={[0, -ARM_FORE_LEN, 0]}>
              <sphereGeometry args={[0.05, 12, 12]} />
              <meshStandardMaterial color={skinColor} roughness={0.62} />
            </mesh>
          </group>
        </group>

        {/* 2-segment elbow-articulated RIGHT arm (23cm upper + 23cm forearm) */}
        <group ref={rightArmRef} position={[0.22, 0.43, 0.03]}>
          <mesh position={[0, -ARM_UPPER_LEN / 2, 0]} castShadow receiveShadow>
            <capsuleGeometry args={[0.052, 0.16, 6, 10]} />
            <meshPhysicalMaterial color={coatColor} roughness={0.86} sheen={0.4} />
          </mesh>
          <group ref={rightElbowRef} position={[0, -ARM_UPPER_LEN, 0]}>
            <mesh castShadow>
              <sphereGeometry args={[0.05, 10, 10]} />
              <meshPhysicalMaterial color={coatColor} roughness={0.86} sheen={0.4} />
            </mesh>
            <mesh position={[0, -ARM_FORE_LEN / 2, 0]} castShadow receiveShadow>
              <capsuleGeometry args={[0.048, 0.16, 6, 10]} />
              <meshPhysicalMaterial color={coatColor} roughness={0.86} sheen={0.4} />
            </mesh>
            <mesh position={[0, -ARM_FORE_LEN, 0]}>
              <sphereGeometry args={[0.05, 12, 12]} />
              <meshStandardMaterial color={skinColor} roughness={0.62} />
            </mesh>
          </group>
        </group>

        <group ref={headRef} position={[0, 0.77, 0.02]}>
          <mesh position={[0, -0.22, -0.01]}>
            <cylinderGeometry args={[0.068, 0.078, 0.14, 12]} />
            <meshStandardMaterial color={skinColor} roughness={0.62} />
          </mesh>
          <mesh castShadow receiveShadow>
            <sphereGeometry args={[0.225, 28, 24]} />
            <meshPhysicalMaterial
              color={skinColor}
              roughness={0.58}
              sheen={0.22}
              sheenColor="#ffdad0"
            />
          </mesh>

          <mesh position={[-0.115, -0.04, 0.188]}>
            <sphereGeometry args={[0.036, 10, 10]} />
            <meshBasicMaterial color="#e88aa1" transparent opacity={0.32} />
          </mesh>
          <mesh position={[0.115, -0.04, 0.188]}>
            <sphereGeometry args={[0.036, 10, 10]} />
            <meshBasicMaterial color="#e88aa1" transparent opacity={0.32} />
          </mesh>

          <mesh ref={leftEyeRef} position={[-0.075, 0.005, 0.205]}>
            <sphereGeometry args={[0.034, 14, 14]} />
            <meshPhysicalMaterial color="#1a120e" roughness={0.08} clearcoat={1} />
          </mesh>
          <mesh position={[-0.064, 0.018, 0.236]}>
            <sphereGeometry args={[0.01, 6, 6]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
          <mesh ref={rightEyeRef} position={[0.075, 0.005, 0.205]}>
            <sphereGeometry args={[0.034, 14, 14]} />
            <meshPhysicalMaterial color="#1a120e" roughness={0.08} clearcoat={1} />
          </mesh>
          <mesh position={[0.086, 0.018, 0.236]}>
            <sphereGeometry args={[0.01, 6, 6]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>

          <mesh position={[0, -0.082, 0.206]} rotation={[0, 0, Math.PI]}>
            <torusGeometry args={[0.038, 0.008, 6, 14, Math.PI]} />
            <meshStandardMaterial color="#b36d61" roughness={0.65} />
          </mesh>

          {isGirl ? (
            <>
              <mesh position={[0, 0.05, -0.05]} castShadow>
                <sphereGeometry args={[0.242, 22, 18]} />
                <meshPhysicalMaterial
                  color={hairColor}
                  roughness={0.55}
                  sheen={0.4}
                  sheenColor="#4f3b2e"
                />
              </mesh>
              <mesh position={[0, -0.18, -0.13]} castShadow>
                <capsuleGeometry args={[0.19, 0.26, 8, 16]} />
                <meshPhysicalMaterial
                  color={hairColor}
                  roughness={0.58}
                  sheen={0.35}
                  sheenColor="#4f3b2e"
                />
              </mesh>
              <mesh position={[-0.18, -0.1, 0.02]}>
                <capsuleGeometry args={[0.06, 0.22, 6, 10]} />
                <meshStandardMaterial color={hairColor} roughness={0.6} />
              </mesh>
              <mesh position={[0.18, -0.1, 0.02]}>
                <capsuleGeometry args={[0.06, 0.22, 6, 10]} />
                <meshStandardMaterial color={hairColor} roughness={0.6} />
              </mesh>
              <mesh position={[0, 0.12, -0.01]} castShadow>
                <sphereGeometry args={[0.248, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
                <meshPhysicalMaterial
                  map={knitMap}
                  color="#c95b8e"
                  roughness={0.94}
                  sheen={0.65}
                  sheenColor="#f5bdd6"
                />
              </mesh>
              <mesh position={[0, 0.105, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.225, 0.044, 10, 28]} />
                <meshPhysicalMaterial map={knitMap} color="#d972a3" roughness={0.95} />
              </mesh>
              <mesh position={[0, 0.38, -0.02]} castShadow>
                <sphereGeometry args={[0.072, 14, 14]} />
                <meshPhysicalMaterial color="#c95b8e" roughness={0.98} sheen={0.7} />
              </mesh>
            </>
          ) : (
            <>
              <mesh position={[0, 0.08, -0.035]} castShadow>
                <sphereGeometry args={[0.242, 22, 18]} />
                <meshPhysicalMaterial
                  color={hairColor}
                  roughness={0.55}
                  sheen={0.4}
                  sheenColor="#4f3b2e"
                />
              </mesh>
              {[
                [-0.1, 0.22, 0.1, 0.095],
                [0.02, 0.25, 0.08, 0.105],
                [0.13, 0.21, 0.09, 0.09],
                [-0.14, 0.13, 0.14, 0.08],
                [0.14, 0.13, 0.14, 0.08],
              ].map(([x, y, z, r], i) => (
                <mesh key={i} position={[x, y, z]} castShadow>
                  <sphereGeometry args={[r, 12, 12]} />
                  <meshStandardMaterial color={hairColor} roughness={0.62} />
                </mesh>
              ))}
            </>
          )}

          {/* Hide cramped side tags during laying/kiss/hug so poses look clean; show speech cleanly overhead */}
          {!isHugging && (!sofaSit || sofaPose === 'sit' || sofaPose === 'lap') && (
            <Html position={[0, 0.54, 0]} center zIndexRange={[10, 0]}>
              <div className="pointer-events-none select-none flex flex-col items-center">
                <div
                  className={`px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold tracking-wide shadow whitespace-nowrap border ${
                    showHeartBadge
                      ? 'bg-pink-500/85 text-white border-pink-200/80'
                      : 'bg-slate-900/75 text-white border-white/25'
                  }`}
                >
                  {label}
                </div>
              </div>
            </Html>
          )}
          {speech && (
            <Html position={[isGirl ? -0.34 : 0.34, 0.94, 0]} center zIndexRange={[20, 0]}>
              <div className="pointer-events-none select-none px-2.5 py-1 rounded-xl bg-white/95 text-slate-900 text-[10px] sm:text-[11px] font-semibold shadow-lg whitespace-nowrap border border-pink-200/80">
                {speech}
              </div>
            </Html>
          )}
        </group>
      </group>
    </group>
  );
}

interface ChibiCoupleProps {
  boatTransformRef: React.MutableRefObject<VehicleTransform>;
  balloonTransformRef: React.MutableRefObject<VehicleTransform>;
  ferrisGondolaTransformRef: React.MutableRefObject<VehicleTransform>;
}

interface HugIKSolverProps {
  groupRef: React.RefObject<THREE.Group | null>;
  hugStateRef: React.MutableRefObject<HugRuntimeState>;
  boyHandlesRef: React.MutableRefObject<RigHandles>;
  girlHandlesRef: React.MutableRefObject<RigHandles>;
}

/**
 * Mounted AFTER both CharacterRigs so R3F invokes its useFrame strictly after
 * base torso/head/arm poses have updated — guaranteeing zero-jitter 2-bone IK slerp!
 */
function HugIKSolver({ groupRef, hugStateRef, boyHandlesRef, girlHandlesRef }: HugIKSolverProps) {
  useFrame(() => {
    if (document.hidden || !groupRef.current) return;
    const hs = hugStateRef.current;
    if (!hs.active || hs.embraceW <= 0.005) return;

    const store = usePlayableGameStore.getState();
    groupRef.current.updateMatrixWorld(true);
    const bH = boyHandlesRef.current;
    const gH = girlHandlesRef.current;
    const isSeatedRide =
      (store.mode === 'campfire' && (store.sofaPose === 'sit' || store.sofaPose === 'hug')) ||
      ((store.mode === 'boat' || store.mode === 'balloon' || store.mode === 'ferris') &&
        store.vehicleSeated);
    const ikBlend = hs.embraceW;

    if (isSeatedRide) {
      blendTwoBoneHugIK(bH.rightArm, bH.rightElbow, bH.torso, gH.torso, _seatBoyRTarget, _poleBackRight, ikBlend);
      blendTwoBoneHugIK(bH.leftArm, bH.leftElbow, bH.torso, gH.torso, _seatBoyLTarget, _poleFrontLeft, ikBlend);
      blendTwoBoneHugIK(gH.leftArm, gH.leftElbow, gH.torso, bH.torso, _seatGirlLTarget, _poleBackLeft, ikBlend);
      blendTwoBoneHugIK(gH.rightArm, gH.rightElbow, gH.torso, bH.torso, _seatGirlRTarget, _poleFrontRight, ikBlend);
    } else {
      blendTwoBoneHugIK(bH.rightArm, bH.rightElbow, bH.torso, gH.torso, _standBoyRTarget, _poleRightOut, ikBlend);
      blendTwoBoneHugIK(bH.leftArm, bH.leftElbow, bH.torso, gH.torso, _standBoyLTarget, _poleLeftOut, ikBlend);
      blendTwoBoneHugIK(gH.leftArm, gH.leftElbow, gH.torso, bH.torso, _standGirlLTarget, _poleLeftOut, ikBlend);
      blendTwoBoneHugIK(gH.rightArm, gH.rightElbow, gH.torso, bH.torso, _standGirlRTarget, _poleRightOut, ikBlend);
    }
  });
  return null;
}

export function ChibiCouple({
  boatTransformRef,
  balloonTransformRef,
  ferrisGondolaTransformRef,
}: ChibiCoupleProps) {
  const groupRef = useRef<THREE.Group>(null);
  const sparklerRef = useRef<THREE.Mesh>(null);
  const joinedHeartRef = useRef<THREE.Mesh>(null);
  const hugHeartsRef = useRef<THREE.Group>(null);
  const boyHandlesRef = useRef<RigHandles>({
    torso: null,
    leftArm: null,
    rightArm: null,
    leftElbow: null,
    rightElbow: null,
  });
  const girlHandlesRef = useRef<RigHandles>({
    torso: null,
    leftArm: null,
    rightArm: null,
    leftElbow: null,
    rightElbow: null,
  });

  // Zero-allocation coordinated 4-phase hug timeline controller
  const hugElapsedRef = useRef(0);
  const hugActiveSeqRef = useRef(0);
  const hugStateRef = useRef<HugRuntimeState>({
    active: false,
    phase: 'idle',
    approachW: 0,
    embraceW: 0,
    holdTime: 0,
  });

  const boyName = usePlayableGameStore((s) => s.boyName);
  const girlName = usePlayableGameStore((s) => s.girlName);
  const girlNickname = usePlayableGameStore((s) => s.girlNickname);
  const showNicknamePrimary = usePlayableGameStore((s) => s.showNicknamePrimary);

  const mode = usePlayableGameStore((s) => s.mode);
  const sofaPose = usePlayableGameStore((s) => s.sofaPose);
  const vehicleSeated = usePlayableGameStore((s) => s.vehicleSeated);
  const isMoving = usePlayableGameStore((s) => s.isMoving);
  const holdingHands = usePlayableGameStore((s) => s.holdingHands);
  const hugging = usePlayableGameStore((s) => s.hugging);
  const hugSequenceId = usePlayableGameStore((s) => s.hugSequenceId);
  const dancing = usePlayableGameStore((s) => s.dancing);
  const speechBubble = usePlayableGameStore((s) => s.speechBubble);
  const speechSpeaker = usePlayableGameStore((s) => s.speechSpeaker);
  const sparklerActive = usePlayableGameStore((s) => s.sparklerActive);

  const knitMap = useMemo(() => createKnitTexture('#d2709e', 256), []);
  useEffect(() => {
    return () => {
      knitMap.dispose();
    };
  }, [knitMap]);

  const girlLabel = showNicknamePrimary
    ? `${girlNickname} (${girlName})`
    : `${girlName} (${girlNickname})`;

  useFrame((state, delta) => {
    if (document.hidden || !groupRef.current) return;
    const dt = Math.min(delta, 0.05);
    const store = usePlayableGameStore.getState();
    const [px, pz] = store.playerPos;

    // Advance coordinated 4-phase hug sequence (Approach 0.8s -> Embrace 1.0s -> Hold 3.6s -> Release 1.0s)
    const hs = hugStateRef.current;
    if (store.hugging && store.hugSequenceId !== hugActiveSeqRef.current) {
      hugActiveSeqRef.current = store.hugSequenceId;
      hugElapsedRef.current = 0;
      hs.active = true;
      hs.phase = 'approach';
      hs.approachW = 0;
      hs.embraceW = 0;
      hs.holdTime = 0;
    } else if (!store.hugging && hs.active) {
      // Exited ride / cancelled externally
      hs.active = false;
      hs.phase = 'idle';
      hs.approachW = 0;
      hs.embraceW = 0;
      hs.holdTime = 0;
    }

    if (hs.active) {
      hugElapsedRef.current += dt;
      const ht = hugElapsedRef.current;
      let nextPhase: HugPhase = 'idle';

      if (ht < HUG_APPROACH_END) {
        nextPhase = 'approach';
        hs.approachW = smooth01(ht / HUG_APPROACH_END);
        hs.embraceW = 0;
        hs.holdTime = 0;
      } else if (ht < HUG_EMBRACE_END) {
        nextPhase = 'embrace';
        hs.approachW = 1;
        hs.embraceW = smooth01((ht - HUG_APPROACH_END) / (HUG_EMBRACE_END - HUG_APPROACH_END));
        hs.holdTime = ht - HUG_APPROACH_END;
      } else if (ht < HUG_HOLD_END) {
        nextPhase = 'hold';
        hs.approachW = 1;
        hs.embraceW = 1;
        hs.holdTime = ht - HUG_APPROACH_END;
      } else if (ht < HUG_RELEASE_END) {
        nextPhase = 'release';
        const rp = (ht - HUG_HOLD_END) / (HUG_RELEASE_END - HUG_HOLD_END);
        hs.embraceW = 1 - smooth01(Math.min(1, rp * 1.25));
        hs.approachW = 1 - smooth01(Math.max(0, (rp - 0.15) / 0.85));
        hs.holdTime = ht - HUG_APPROACH_END;
      } else {
        hs.active = false;
        hs.phase = 'idle';
        hs.approachW = 0;
        hs.embraceW = 0;
        hs.holdTime = 0;
        store.finishHugSequence();
      }

      if (hs.active && nextPhase !== hs.phase) {
        hs.phase = nextPhase;
        store.setHugStatus(nextPhase);
      }
    }

    if (mode === 'boat') {
      const bt = boatTransformRef.current;
      groupRef.current.position.set(bt.x, bt.y, bt.z);
      groupRef.current.rotation.set(bt.rx, bt.ry, bt.rz);
    } else if (mode === 'balloon') {
      const bl = balloonTransformRef.current;
      groupRef.current.position.set(bl.x, bl.y, bl.z);
      groupRef.current.rotation.set(bl.rx, bl.ry, bl.rz);
    } else if (mode === 'ferris') {
      const fg = ferrisGondolaTransformRef.current;
      groupRef.current.position.set(fg.x, fg.y, fg.z);
      groupRef.current.rotation.set(fg.rx, fg.ry, fg.rz);
    } else if (mode === 'campfire') {
      groupRef.current.position.set(
        WORLD_POSITIONS.sofa.x,
        SOFA_METRICS.groundY,
        WORLD_POSITIONS.sofa.z
      );
      groupRef.current.rotation.set(0, SOFA_METRICS.rotationY, 0);
    } else {
      groupRef.current.position.set(px, SOFA_METRICS.groundY, pz);
      groupRef.current.rotation.set(0, store.playerYaw, 0);
    }

    if (sparklerRef.current) {
      const s = 0.85 + Math.sin(state.clock.elapsedTime * 26) * 0.28;
      sparklerRef.current.scale.set(s, s, s);
    }

    if (joinedHeartRef.current) {
      const hscl = 0.92 + Math.sin(state.clock.elapsedTime * 3.0) * 0.14;
      joinedHeartRef.current.scale.set(hscl, hscl, hscl);
      joinedHeartRef.current.rotation.y = state.clock.elapsedTime * 1.4;
    }

    // Subtle rising romantic sparkles locked to the hugging couple (works on moving boat/balloon/ferris!)
    if (hugHeartsRef.current) {
      const visible = hs.active && hs.embraceW > 0.15;
      hugHeartsRef.current.visible = visible;
      if (visible) {
        const kids = hugHeartsRef.current.children;
        for (let i = 0; i < kids.length; i++) {
          const child = kids[i];
          const phaseOffset = i * 1.15;
          const rise = ((state.clock.elapsedTime * 0.55 + i * 0.22) % 1);
          const angle = state.clock.elapsedTime * 0.85 + phaseOffset;
          const radius = 0.42 + (i % 2) * 0.18;
          child.position.set(
            Math.cos(angle) * radius,
            1.15 + rise * 0.95,
            Math.sin(angle) * radius
          );
          const sc = hs.embraceW * Math.sin(rise * Math.PI) * 0.95;
          child.scale.setScalar(Math.max(0.001, sc));
          child.rotation.y = state.clock.elapsedTime * 2 + i;
        }
      }
    }
  });

  // Trigger dependency read harmlessly for ESLint/React compiler freshness
  void hugSequenceId;

  const sofaSit = mode === 'campfire';
  const vehicleMode =
    mode === 'boat' || mode === 'balloon' || mode === 'ferris' ? mode : null;
  const facingEachOther = mode === 'celebrate' || (!isMoving && mode === 'walk' && !holdingHands);

  return (
    <group ref={groupRef} name="rahul-muskan-couple">
      <CharacterRig
        variant="boy"
        localX={sofaSit ? -SOFA_METRICS.coupleSpacingX : -0.34}
        baseRotationY={facingEachOther ? Math.PI * 0.42 : 0}
        walking={isMoving && mode === 'walk'}
        sitting={false}
        vehicleMode={vehicleMode}
        vehicleSeated={vehicleSeated}
        sofaSit={sofaSit}
        sofaPose={sofaPose}
        holdingHandsOnSofa={holdingHands || sofaSit}
        isHugging={hugging}
        hugStateRef={hugStateRef}
        handlesRef={boyHandlesRef}
        dancing={dancing}
        label={boyName}
        speech={speechSpeaker === 'boy' ? speechBubble : null}
        knitMap={knitMap}
      />
      <CharacterRig
        variant="girl"
        localX={sofaSit ? SOFA_METRICS.coupleSpacingX : 0.34}
        baseRotationY={facingEachOther ? -Math.PI * 0.42 : 0}
        walking={isMoving && mode === 'walk'}
        sitting={false}
        vehicleMode={vehicleMode}
        vehicleSeated={vehicleSeated}
        sofaSit={sofaSit}
        sofaPose={sofaPose}
        holdingHandsOnSofa={holdingHands || sofaSit}
        isHugging={hugging}
        hugStateRef={hugStateRef}
        handlesRef={girlHandlesRef}
        dancing={dancing}
        label={girlLabel}
        showHeartBadge
        speech={speechSpeaker === 'girl' ? speechBubble : null}
        knitMap={knitMap}
      />

      <HugIKSolver
        groupRef={groupRef}
        hugStateRef={hugStateRef}
        boyHandlesRef={boyHandlesRef}
        girlHandlesRef={girlHandlesRef}
      />

      {/* Subtle delicate sparkles drifting around the couple during Embrace/Hold */}
      <group ref={hugHeartsRef} visible={false} name="hug-sparkles">
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i}>
            <octahedronGeometry args={[0.048, 0]} />
            <meshStandardMaterial
              color="#ffd6e7"
              emissive={i % 2 === 0 ? '#ff5c8a' : '#ffcf7d'}
              emissiveIntensity={1.9}
              toneMapped={false}
            />
          </mesh>
        ))}
      </group>

      {/* Glowing romantic heart sparkle right over their clasped hands / kiss */}
      {!hugging &&
        ((sofaSit && (sofaPose === 'sit' || sofaPose === 'kiss')) ||
          (holdingHands && mode === 'walk')) && (
        <mesh
          ref={joinedHeartRef}
          position={[
            0,
            sofaSit ? (sofaPose === 'kiss' ? 1.56 : 0.72) : 0.65,
            sofaSit ? (sofaPose === 'kiss' ? 0.14 : 0.24) : 0.08,
          ]}
        >
          <octahedronGeometry args={[sofaPose === 'kiss' && sofaSit ? 0.085 : 0.055, 0]} />
          <meshStandardMaterial
            color="#ffd6e7"
            emissive="#ff4d88"
            emissiveIntensity={sofaPose === 'kiss' ? 2.2 : 1.6}
            toneMapped={false}
          />
        </mesh>
      )}

      {sparklerActive && mode === 'walk' && !hugging && (
        <group position={[0, 0.72, 0.16]}>
          <mesh rotation={[0.2, 0, 0]}>
            <cylinderGeometry args={[0.008, 0.008, 0.42, 6]} />
            <meshStandardMaterial color="#b0b7c3" metalness={0.85} roughness={0.2} />
          </mesh>
          <mesh ref={sparklerRef} position={[0, 0.22, 0.04]}>
            <octahedronGeometry args={[0.075, 0]} />
            <meshStandardMaterial
              color="#fff8dd"
              emissive="#ffd675"
              emissiveIntensity={2.0}
              toneMapped={false}
            />
          </mesh>
          <pointLight
            position={[0, 0.24, 0.05]}
            intensity={2.8}
            distance={3.6}
            decay={2}
            color="#ffdc8a"
          />
        </group>
      )}
    </group>
  );
}
