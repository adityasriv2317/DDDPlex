import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

/**
 * Stylized 3D girl cinema-goer character with flowing hair and a kitty-ear headband.
 */
export function PlayerAvatar({
  playerStateRef,
  viewMode,
  perspective,
  selectedSeat,
}) {
  const rootRef = useRef(null);
  const leftLegRef = useRef(null);
  const rightLegRef = useRef(null);
  const leftArmRef = useRef(null);
  const rightArmRef = useRef(null);
  const upperBodyRef = useRef(null);
  const headGroupRef = useRef(null);
  const skirtRef = useRef(null);

  const walkPhase = useRef(0);

  const mats = useMemo(() => {
    return {
      skin: new THREE.MeshStandardMaterial({ color: '#f4cbb2', roughness: 0.68 }),
      blush: new THREE.MeshStandardMaterial({ color: '#fb7185', roughness: 0.7 }),
      eyes: new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.25 }),
      eyeHighlight: new THREE.MeshStandardMaterial({
        color: '#ffffff',
        emissive: '#ffffff',
        emissiveIntensity: 0.5,
      }),
      hair: new THREE.MeshStandardMaterial({ color: '#2b192e', roughness: 0.65, metalness: 0.08 }),
      band: new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.35, metalness: 0.4 }),
      kittyOuter: new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.4 }),
      kittyInner: new THREE.MeshStandardMaterial({
        color: '#f472b6',
        emissive: '#ec4899',
        emissiveIntensity: 0.45,
        roughness: 0.4,
      }),
      kittyBow: new THREE.MeshStandardMaterial({
        color: '#e11d48',
        emissive: '#f43f5e',
        emissiveIntensity: 0.35,
        roughness: 0.35,
      }),
      jacket: new THREE.MeshStandardMaterial({ color: '#9d174d', roughness: 0.65, metalness: 0.08 }),
      topTrim: new THREE.MeshStandardMaterial({
        color: '#fbcfe8',
        emissive: '#f472b6',
        emissiveIntensity: 0.45,
        roughness: 0.35,
      }),
      skirt: new THREE.MeshStandardMaterial({ color: '#181826', roughness: 0.78 }),
      shoes: new THREE.MeshStandardMaterial({ color: '#fdf2f8', roughness: 0.5 }),
      shoeTrim: new THREE.MeshStandardMaterial({ color: '#f43f5e', roughness: 0.45 }),
    };
  }, []);

  useFrame((_, delta) => {
    const root = rootRef.current;
    if (!root) return;

    const dt = Math.min(delta, 0.05);

    if (viewMode === 'select') {
      root.visible = false;
      return;
    }

    const isFpp = perspective === 'fpp';
    root.visible = !(isFpp && viewMode === 'watch');
    if (headGroupRef.current) {
      headGroupRef.current.visible = !isFpp;
    }

    if (viewMode === 'watch' && selectedSeat) {
      const [sx, sy, sz] = selectedSeat.position;
      const isRecliner = Boolean(selectedSeat.isRecliner);
      root.position.set(sx, sy + 0.12, sz + (isRecliner ? 0.12 : 0.02));
      root.rotation.set(0, selectedSeat.rotationY, 0);

      if (upperBodyRef.current) {
        upperBodyRef.current.position.y = isRecliner ? 0.44 : 0.48;
        upperBodyRef.current.rotation.x = isRecliner ? 0.36 : 0.14;
      }
      if (skirtRef.current) {
        skirtRef.current.position.set(0, 0.44, -0.04);
        skirtRef.current.rotation.x = -0.25;
      }
      if (leftLegRef.current && rightLegRef.current) {
        // Positive X rotation swings legs forward (-Z) onto seat/recliner footrest
        const legAngle = isRecliner ? 1.18 : 1.48;
        leftLegRef.current.position.set(-0.095, 0.42, -0.08);
        rightLegRef.current.position.set(0.095, 0.42, -0.08);
        leftLegRef.current.rotation.x = legAngle;
        rightLegRef.current.rotation.x = legAngle;
      }
      if (leftArmRef.current && rightArmRef.current) {
        leftArmRef.current.rotation.x = 0.72;
        rightArmRef.current.rotation.x = 0.72;
      }
      return;
    }

    // Roam / Walking pose
    const p = playerStateRef.current;
    root.position.set(p.x, p.y, p.z);
    root.rotation.set(0, p.facingYaw, 0);

    if (upperBodyRef.current) {
      upperBodyRef.current.position.y = 0.86;
      upperBodyRef.current.rotation.x = p.speed > 0.2 ? 0.05 : 0;
    }
    if (skirtRef.current) {
      skirtRef.current.position.set(0, 0.78, 0);
      skirtRef.current.rotation.x = 0;
    }
    if (leftLegRef.current && rightLegRef.current) {
      leftLegRef.current.position.set(-0.095, 0.76, 0);
      rightLegRef.current.position.set(0.095, 0.76, 0);
    }

    if (p.speed > 0.12) {
      walkPhase.current += dt * Math.max(6, p.speed * 2.9);
      const swing = Math.sin(walkPhase.current) * 0.52;
      if (leftLegRef.current && rightLegRef.current) {
        leftLegRef.current.rotation.x = swing;
        rightLegRef.current.rotation.x = -swing;
      }
      if (leftArmRef.current && rightArmRef.current) {
        leftArmRef.current.rotation.x = -swing * 0.72;
        rightArmRef.current.rotation.x = swing * 0.72;
      }
    } else {
      const relax = 1 - Math.exp(-10 * dt);
      if (leftLegRef.current && rightLegRef.current) {
        leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, 0, relax);
        rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, 0, relax);
      }
      if (leftArmRef.current && rightArmRef.current) {
        leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, 0, relax);
        rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, 0, relax);
      }
    }
  });

  return (
    <group ref={rootRef} visible={false}>
      {/* Slim Legs & Cute Sneakers */}
      <group ref={leftLegRef} position={[-0.095, 0.76, 0]}>
        <mesh position={[0, -0.33, 0]} material={mats.skin}>
          <cylinderGeometry args={[0.062, 0.052, 0.66, 10]} />
        </mesh>
        <mesh position={[0, -0.69, -0.035]} material={mats.shoes}>
          <boxGeometry args={[0.13, 0.1, 0.23]} />
        </mesh>
        <mesh position={[0, -0.73, -0.035]} material={mats.shoeTrim}>
          <boxGeometry args={[0.136, 0.03, 0.24]} />
        </mesh>
      </group>

      <group ref={rightLegRef} position={[0.095, 0.76, 0]}>
        <mesh position={[0, -0.33, 0]} material={mats.skin}>
          <cylinderGeometry args={[0.062, 0.052, 0.66, 10]} />
        </mesh>
        <mesh position={[0, -0.69, -0.035]} material={mats.shoes}>
          <boxGeometry args={[0.13, 0.1, 0.23]} />
        </mesh>
        <mesh position={[0, -0.73, -0.035]} material={mats.shoeTrim}>
          <boxGeometry args={[0.136, 0.03, 0.24]} />
        </mesh>
      </group>

      {/* Pleated Skirt */}
      <group ref={skirtRef} position={[0, 0.78, 0]}>
        <mesh material={mats.skirt}>
          <cylinderGeometry args={[0.15, 0.24, 0.26, 14]} />
        </mesh>
        <mesh position={[0, -0.115, 0]} material={mats.topTrim}>
          <cylinderGeometry args={[0.232, 0.242, 0.025, 14]} />
        </mesh>
      </group>

      {/* Upper Body (Cropped Jacket, Slim Arms, Head + Kitty Hair Band) */}
      <group ref={upperBodyRef} position={[0, 0.86, 0]}>
        {/* Torso / Cropped Jacket */}
        <mesh position={[0, 0.21, 0]} material={mats.jacket}>
          <cylinderGeometry args={[0.15, 0.14, 0.44, 12]} />
        </mesh>
        {/* Glowing pastel pink collar & back stripe */}
        <mesh position={[0, 0.42, 0]} material={mats.topTrim}>
          <torusGeometry args={[0.1, 0.022, 8, 16]} />
        </mesh>
        <mesh position={[0, 0.22, 0.14]} material={mats.topTrim}>
          <boxGeometry args={[0.045, 0.28, 0.02]} />
        </mesh>

        {/* Left & Right Arms */}
        <group ref={leftArmRef} position={[-0.2, 0.39, 0]}>
          <mesh position={[0, -0.2, 0]} material={mats.jacket}>
            <cylinderGeometry args={[0.052, 0.045, 0.4, 10]} />
          </mesh>
          <mesh position={[0, -0.43, 0]} material={mats.skin}>
            <sphereGeometry args={[0.048, 8, 8]} />
          </mesh>
        </group>

        <group ref={rightArmRef} position={[0.2, 0.39, 0]}>
          <mesh position={[0, -0.2, 0]} material={mats.jacket}>
            <cylinderGeometry args={[0.052, 0.045, 0.4, 10]} />
          </mesh>
          <mesh position={[0, -0.43, 0]} material={mats.skin}>
            <sphereGeometry args={[0.048, 8, 8]} />
          </mesh>
        </group>

        {/* Head, Flowing Hair & Kitty Hair Band (hidden in FPP) */}
        <group ref={headGroupRef} position={[0, 0.62, 0]}>
          {/* Face / Head */}
          <mesh material={mats.skin}>
            <sphereGeometry args={[0.148, 16, 14]} />
          </mesh>

          {/* Eyes & Rosy Cheeks facing -Z */}
          <mesh position={[-0.052, 0.01, -0.135]} material={mats.eyes}>
            <sphereGeometry args={[0.018, 8, 8]} />
          </mesh>
          <mesh position={[0.052, 0.01, -0.135]} material={mats.eyes}>
            <sphereGeometry args={[0.018, 8, 8]} />
          </mesh>
          <mesh position={[-0.047, 0.016, -0.148]} material={mats.eyeHighlight}>
            <sphereGeometry args={[0.006, 6, 6]} />
          </mesh>
          <mesh position={[0.057, 0.016, -0.148]} material={mats.eyeHighlight}>
            <sphereGeometry args={[0.006, 6, 6]} />
          </mesh>
          <mesh position={[-0.082, -0.028, -0.122]} material={mats.blush}>
            <sphereGeometry args={[0.02, 8, 8]} />
          </mesh>
          <mesh position={[0.082, -0.028, -0.122]} material={mats.blush}>
            <sphereGeometry args={[0.02, 8, 8]} />
          </mesh>

          {/* Hair Crown, Bangs, Side Locks & Long Back Hair */}
          <mesh position={[0, 0.025, 0.022]} material={mats.hair}>
            <sphereGeometry args={[0.158, 16, 12]} />
          </mesh>
          <mesh position={[0, 0.095, -0.095]} rotation={[0.35, 0, 0]} material={mats.hair}>
            <boxGeometry args={[0.24, 0.075, 0.08]} />
          </mesh>
          {/* Left & Right framing hair locks */}
          <mesh position={[-0.125, -0.08, -0.02]} material={mats.hair}>
            <boxGeometry args={[0.055, 0.28, 0.09]} />
          </mesh>
          <mesh position={[0.125, -0.08, -0.02]} material={mats.hair}>
            <boxGeometry args={[0.055, 0.28, 0.09]} />
          </mesh>
          {/* Long flowing back hair */}
          <mesh position={[0, -0.14, 0.11]} rotation={[0.12, 0, 0]} material={mats.hair}>
            <boxGeometry args={[0.26, 0.42, 0.09]} />
          </mesh>

          {/* Kitty Hair Band Arch */}
          <mesh position={[0, 0.02, -0.01]} rotation={[0.08, 0, 0]} material={mats.band}>
            <torusGeometry args={[0.16, 0.017, 8, 22, Math.PI]} />
          </mesh>

          {/* Left Kitty Ear */}
          <group position={[-0.105, 0.165, -0.01]} rotation={[0.12, 0, 0.34]}>
            <mesh material={mats.kittyOuter}>
              <coneGeometry args={[0.052, 0.115, 4]} />
            </mesh>
            <mesh position={[0, -0.006, -0.018]} material={mats.kittyInner}>
              <coneGeometry args={[0.03, 0.075, 4]} />
            </mesh>
          </group>

          {/* Right Kitty Ear + Cute Bow */}
          <group position={[0.105, 0.165, -0.01]} rotation={[0.12, 0, -0.34]}>
            <mesh material={mats.kittyOuter}>
              <coneGeometry args={[0.052, 0.115, 4]} />
            </mesh>
            <mesh position={[0, -0.006, -0.018]} material={mats.kittyInner}>
              <coneGeometry args={[0.03, 0.075, 4]} />
            </mesh>
            {/* Tiny kitty bow on right ear base */}
            <mesh position={[0.03, -0.042, -0.032]} rotation={[0, 0, 0.25]} material={mats.kittyBow}>
              <boxGeometry args={[0.052, 0.026, 0.018]} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
}
