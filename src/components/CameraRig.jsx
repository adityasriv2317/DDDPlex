import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import {
  SCREEN_CENTER,
  findNearestSeat,
  getFloorHeightAt,
  resolveWalkCollision,
} from '../data/seats';

const OVERVIEW_POS = new THREE.Vector3(0, 7.6, 14.4);
const OVERVIEW_TARGET = new THREE.Vector3(0, 2.8, -1.5);

function getAdaptiveFov(width, height) {
  const aspect = width / Math.max(1, height);
  if (aspect < 0.68) return 76;
  if (aspect < 0.95) return 66;
  if (aspect < 1.25) return 58;
  return 52;
}

export function CameraRig({
  selectedSeat,
  viewMode,
  perspective,
  recenterTick,
  playerStateRef,
  joystickRef,
  onNearbySeatChange,
  onPointerLockChange,
}) {
  const { camera, gl, size } = useThree();
  const orbitRef = useRef(null);
  const keysRef = useRef(new Set());
  const lastNearbyIdRef = useRef(null);

  const lookState = useRef({
    yaw: 0,
    pitch: 0.08,
    targetYaw: 0,
    targetPitch: 0.08,
    baseYaw: 0,
    basePitch: 0.08,
    fov: getAdaptiveFov(size.width, size.height),
    targetFov: getAdaptiveFov(size.width, size.height),
    dragging: false,
    pointers: new Map(),
    lastPinchDist: null,
    isTransitioning: false,
  });

  // Reset / align camera orientation when switching seats, viewMode, perspective, or recentering
  useEffect(() => {
    const st = lookState.current;
    if (viewMode === 'watch' && selectedSeat) {
      const eye = new THREE.Vector3(...selectedSeat.eyePosition);
      const target = new THREE.Vector3(...SCREEN_CENTER);
      const dir = target.sub(eye).normalize();
      const yaw = Math.atan2(-dir.x, -dir.z);
      const pitch = Math.asin(THREE.MathUtils.clamp(dir.y, -0.8, 0.8));

      st.baseYaw = yaw;
      st.basePitch = pitch;
      st.targetYaw = yaw;
      st.targetPitch = perspective === 'tpp' ? pitch - 0.12 : pitch;
      st.targetFov = getAdaptiveFov(size.width, size.height);
      st.isTransitioning = true;
    } else if (viewMode === 'roam') {
      const p = playerStateRef.current;
      const dx = SCREEN_CENTER[0] - p.x;
      const dz = SCREEN_CENTER[2] - p.z;
      const yawToScreen = Math.atan2(-dx, -dz);
      st.baseYaw = yawToScreen;
      st.basePitch = 0.04;
      if (recenterTick > 0 || st.yaw === 0) {
        st.targetYaw = yawToScreen;
        st.targetPitch = perspective === 'tpp' ? -0.14 : 0.04;
      }
      st.targetFov = getAdaptiveFov(size.width, size.height);
    } else if (viewMode === 'select') {
      st.isTransitioning = true;
      st.targetFov = getAdaptiveFov(size.width, size.height);
    }
  }, [selectedSeat, viewMode, perspective, recenterTick, size.width, size.height, playerStateRef]);

  // WASD / Arrow keys tracking for Roam mode
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      keysRef.current.add(e.code);
    };
    const onKeyUp = (e) => {
      keysRef.current.delete(e.code);
    };
    const onBlur = () => keysRef.current.clear();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  // Mouse drag, touch drag, pinch zoom, and Pointer Lock mouselook
  useEffect(() => {
    const dom = gl.domElement;
    if (!dom) return;

    const applyLookDelta = (dx, dy, scale = 0.0032) => {
      const st = lookState.current;
      if (viewMode === 'watch') {
        st.targetYaw = THREE.MathUtils.clamp(
          st.targetYaw + dx * scale,
          st.baseYaw - 1.2,
          st.baseYaw + 1.2
        );
        st.targetPitch = THREE.MathUtils.clamp(
          st.targetPitch + dy * scale,
          st.basePitch - 0.55,
          st.basePitch + 0.65
        );
      } else if (viewMode === 'roam') {
        st.targetYaw = st.targetYaw + dx * scale;
        st.targetPitch = THREE.MathUtils.clamp(st.targetPitch + dy * scale, -0.9, 0.85);
      }
    };

    const onPointerDown = (e) => {
      if (viewMode === 'select') return;
      const st = lookState.current;
      st.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (st.pointers.size === 1) {
        st.dragging = true;
      } else if (st.pointers.size === 2) {
        const pts = Array.from(st.pointers.values());
        st.lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      }
    };

    const onPointerMove = (e) => {
      if (viewMode === 'select') return;
      const st = lookState.current;

      // True FPS Pointer Lock movement (mouse without holding button)
      if (document.pointerLockElement === dom) {
        applyLookDelta(-e.movementX, -e.movementY, 0.0024);
        return;
      }

      if (!st.pointers.has(e.pointerId)) return;
      const prev = st.pointers.get(e.pointerId);
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      st.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (st.pointers.size === 2) {
        const pts = Array.from(st.pointers.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (st.lastPinchDist !== null) {
          const delta = st.lastPinchDist - dist;
          st.targetFov = THREE.MathUtils.clamp(st.targetFov + delta * 0.14, 34, 88);
        }
        st.lastPinchDist = dist;
        return;
      }

      if (st.dragging && st.pointers.size === 1) {
        applyLookDelta(dx, dy, 0.0032);
      }
    };

    const onPointerUp = (e) => {
      const st = lookState.current;
      st.pointers.delete(e.pointerId);
      if (st.pointers.size < 2) st.lastPinchDist = null;
      if (st.pointers.size === 0) st.dragging = false;
    };

    const onWheel = (e) => {
      if (viewMode === 'select') return;
      e.preventDefault();
      const st = lookState.current;
      st.targetFov = THREE.MathUtils.clamp(st.targetFov + e.deltaY * 0.025, 34, 88);
    };

    const onLockChange = () => {
      if (onPointerLockChange) {
        onPointerLockChange(document.pointerLockElement === dom);
      }
    };

    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: false });
    document.addEventListener('pointerlockchange', onLockChange);

    return () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      document.removeEventListener('pointerlockchange', onLockChange);
    };
  }, [gl, viewMode, onPointerLockChange]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const st = lookState.current;

    if (Math.abs(camera.fov - st.targetFov) > 0.05) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, st.targetFov, 1 - Math.exp(-10 * dt));
      camera.updateProjectionMatrix();
    }

    // 1. Seated Watch Mode (FPP or TPP)
    if (viewMode === 'watch' && selectedSeat) {
      st.yaw = THREE.MathUtils.lerp(st.yaw, st.targetYaw, 1 - Math.exp(-12 * dt));
      st.pitch = THREE.MathUtils.lerp(st.pitch, st.targetPitch, 1 - Math.exp(-12 * dt));

      if (perspective === 'fpp') {
        const targetPos = new THREE.Vector3(...selectedSeat.eyePosition);
        camera.position.lerp(targetPos, 1 - Math.exp(-7 * dt));
        const euler = new THREE.Euler(st.pitch, st.yaw, 0, 'YXZ');
        camera.quaternion.slerp(new THREE.Quaternion().setFromEuler(euler), 1 - Math.exp(-12 * dt));
      } else {
        // TPP over-the-shoulder behind seated avatar
        const eye = new THREE.Vector3(...selectedSeat.eyePosition);
        const forward = new THREE.Vector3(0, 0, -1).applyEuler(
          new THREE.Euler(st.pitch, st.yaw, 0, 'YXZ')
        );
        const camOffset = forward.clone().multiplyScalar(-2.05);
        camOffset.y += 0.68;

        const desiredPos = eye.clone().add(camOffset);
        desiredPos.x = THREE.MathUtils.clamp(desiredPos.x, -10.3, 10.3);
        desiredPos.z = THREE.MathUtils.clamp(desiredPos.z, -8.5, 15.2);
        desiredPos.y = Math.max(selectedSeat.position[1] + 1.2, Math.min(9.4, desiredPos.y));

        camera.position.lerp(desiredPos, 1 - Math.exp(-7 * dt));
        const lookAtPoint = eye.clone().add(forward.multiplyScalar(4.0));
        const dummy = new THREE.Matrix4().lookAt(camera.position, lookAtPoint, new THREE.Vector3(0, 1, 0));
        camera.quaternion.slerp(new THREE.Quaternion().setFromRotationMatrix(dummy), 1 - Math.exp(-12 * dt));
      }
      return;
    }

    // 2. Free-Roam Walk Mode (FPP or TPP with WASD + Mouse + Mobile Joystick)
    if (viewMode === 'roam') {
      st.yaw = THREE.MathUtils.lerp(st.yaw, st.targetYaw, 1 - Math.exp(-14 * dt));
      st.pitch = THREE.MathUtils.lerp(st.pitch, st.targetPitch, 1 - Math.exp(-14 * dt));

      const keys = keysRef.current;
      let moveForward = 0;
      let moveRight = 0;

      if (keys.has('KeyW') || keys.has('ArrowUp')) moveForward += 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) moveForward -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) moveRight += 1;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) moveRight -= 1;

      const joy = joystickRef.current;
      if (Math.abs(joy.x) > 0.05 || Math.abs(joy.y) > 0.05) {
        moveRight += joy.x;
        moveForward += joy.y;
      }

      const len = Math.hypot(moveForward, moveRight);
      if (len > 1) {
        moveForward /= len;
        moveRight /= len;
      }

      const p = playerStateRef.current;
      const moveSpeed = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 5.6 : 3.8;

      if (len > 0.02) {
        // Forward direction in XZ from camera yaw
        const sinY = Math.sin(st.yaw);
        const cosY = Math.cos(st.yaw);
        const dirX = -sinY * moveForward + cosY * moveRight;
        const dirZ = -cosY * moveForward - sinY * moveRight;

        const nextX = p.x + dirX * moveSpeed * dt;
        const nextZ = p.z + dirZ * moveSpeed * dt;
        const [resolvedX, resolvedZ] = resolveWalkCollision(p.x, p.z, nextX, nextZ);

        const actualDist = Math.hypot(resolvedX - p.x, resolvedZ - p.z);
        p.x = resolvedX;
        p.z = resolvedZ;
        p.speed = actualDist / Math.max(dt, 0.001);

        // Smoothly rotate avatar toward movement vector in TPP, or match camera yaw in FPP
        if (perspective === 'tpp' && actualDist > 0.002) {
          const moveYaw = Math.atan2(-dirX, -dirZ);
          let diff = moveYaw - p.facingYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          p.facingYaw += diff * Math.min(1, dt * 10);
        } else if (perspective === 'fpp') {
          p.facingYaw = st.yaw;
        }
      } else {
        p.speed = THREE.MathUtils.lerp(p.speed, 0, 1 - Math.exp(-12 * dt));
        if (perspective === 'fpp') {
          p.facingYaw = st.yaw;
        }
      }

      const targetFloorY = getFloorHeightAt(p.x, p.z);
      p.y = THREE.MathUtils.lerp(p.y, targetFloorY, 1 - Math.exp(-14 * dt));

      // Notify HUD if standing next to a seat so user can sit with one tap or E
      const nearby = findNearestSeat(p.x, p.z, 1.55);
      const nearbyId = nearby ? nearby.id : null;
      if (nearbyId !== lastNearbyIdRef.current) {
        lastNearbyIdRef.current = nearbyId;
        if (onNearbySeatChange) onNearbySeatChange(nearby);
      }

      if (perspective === 'fpp') {
        const eyePos = new THREE.Vector3(p.x, p.y + 1.56, p.z);
        camera.position.lerp(eyePos, 1 - Math.exp(-16 * dt));
        const euler = new THREE.Euler(st.pitch, st.yaw, 0, 'YXZ');
        camera.quaternion.slerp(new THREE.Quaternion().setFromEuler(euler), 1 - Math.exp(-16 * dt));
      } else {
        // Third-Person trailing camera clamped inside theatre walls
        const focus = new THREE.Vector3(p.x, p.y + 1.42, p.z);
        const forward = new THREE.Vector3(0, 0, -1).applyEuler(
          new THREE.Euler(st.pitch, st.yaw, 0, 'YXZ')
        );
        const camDist = 2.75;
        const desiredPos = focus.clone().sub(forward.clone().multiplyScalar(camDist));
        desiredPos.y += 0.45;
        desiredPos.x = THREE.MathUtils.clamp(desiredPos.x, -10.3, 10.3);
        desiredPos.z = THREE.MathUtils.clamp(desiredPos.z, -9.8, 15.2);
        desiredPos.y = Math.max(p.y + 0.65, Math.min(9.4, desiredPos.y));

        camera.position.lerp(desiredPos, 1 - Math.exp(-12 * dt));
        const lookAtTarget = focus.clone().add(forward.multiplyScalar(2.4));
        const dummy = new THREE.Matrix4().lookAt(
          camera.position,
          lookAtTarget,
          new THREE.Vector3(0, 1, 0)
        );
        camera.quaternion.slerp(
          new THREE.Quaternion().setFromRotationMatrix(dummy),
          1 - Math.exp(-14 * dt)
        );
      }
      return;
    }

    // 3. Overview Seat Selection Mode
    if (viewMode === 'select' && orbitRef.current) {
      if (lastNearbyIdRef.current !== null) {
        lastNearbyIdRef.current = null;
        if (onNearbySeatChange) onNearbySeatChange(null);
      }
      if (st.isTransitioning) {
        camera.position.lerp(OVERVIEW_POS, 1 - Math.exp(-5 * dt));
        orbitRef.current.target.lerp(OVERVIEW_TARGET, 1 - Math.exp(-5 * dt));
        orbitRef.current.update();
        if (camera.position.distanceTo(OVERVIEW_POS) < 0.12) {
          st.isTransitioning = false;
        }
      }
    }
  });

  if (viewMode === 'select') {
    return (
      <OrbitControls
        ref={orbitRef}
        makeDefault
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        minDistance={4}
        maxDistance={23}
        minPolarAngle={0.28}
        maxPolarAngle={1.36}
        minAzimuthAngle={-0.88}
        maxAzimuthAngle={0.88}
        target={[0, 2.8, -1.5]}
        onStart={() => {
          lookState.current.isTransitioning = false;
        }}
      />
    );
  }

  return null;
}
