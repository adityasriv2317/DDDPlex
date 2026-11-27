import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

/**
 * Dual-avatar 3D character:
 * - Female (default): girl with flowing hair, pleated skirt, and kitty-ear headband.
 * - Male: cinema-goer guy with hoodie jacket, dark pants, and stylized visor.
 */
export function PlayerAvatar({
  playerStateRef,
  viewMode,
  perspective,
  selectedSeat,
  avatarGender = 'female',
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
  const isFemale = avatarGender !== 'male';

  const mats = useMemo(() => {
    return {
      // Female palette
      femaleSkin: new THREE.MeshStandardMaterial({ color: '#f4cbb2', roughness: 0.68 }),
      blush: new THREE.MeshStandardMaterial({ color: '#fb7185', roughness: 0.7 }),
      eyes: new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.25 }),
      eyeHighlight: new THREE.MeshStandardMaterial({
        color: '#ffffff',
        emissive: '#ffffff',
        emissiveIntensity: 0.5,
      }),
      femaleHair: new THREE.MeshStandardMaterial({ color: '#2b192e', roughness: 0.65, metalness: 0.08 }),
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
      femaleJacket: new THREE.MeshStandardMaterial({ color: '#9d174d', roughness: 0.65, metalness: 0.08 }),
      femaleTrim: new THREE.MeshStandardMaterial({
        color: '#fbcfe8',
        emissive: '#f472b6',
        emissiveIntensity: 0.45,
        roughness: 0.35,
      }),
      skirt: new THREE.MeshStandardMaterial({ color: '#181826', roughness: 0.78 }),
      femaleShoes: new THREE.MeshStandardMaterial({ color: '#fdf2f8', roughness: 0.5 }),
      femaleShoeTrim: new THREE.MeshStandardMaterial({ color: '#f43f5e', roughness: 0.45 }),

      // Male palette
      maleSkin: new THREE.MeshStandardMaterial({ color: '#eab696', roughness: 0.7 }),
      maleJacket: new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.65, metalness: 0.1 }),
      maleAccent: new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        emissive: '#0ea5e9',
        emissiveIntensity: 0.5,
        roughness: 0.35,
      }),
      malePants: new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.85 }),
      maleShoes: new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.55 }),
      maleHair: new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.8 }),
      visor: new THREE.MeshStandardMaterial({
        color: '#0284c7',
        emissive: '#38bdf8',
        emissiveIntensity: 0.35,
        metalness: 0.6,
        roughness: 0.2,
      }),
    };
  }, []);

  useFrame((_, delta) => {
    const root = rootRef.current;
    if (!root) return;

    const dt = Math.min(delta, 0.05);

    const isFpp = perspective === 'fpp';
    // Show avatar seated in selectedSeat during overview ('select') & watch TPP, and walking in 'roam'
    if (viewMode === 'watch' && isFpp) {
      root.visible = false;
      return;
    }

    root.visible = true;
    if (headGroupRef.current) {
      headGroupRef.current.visible = !(viewMode === 'roam' && isFpp);
    }

    if ((viewMode === 'watch' || viewMode === 'select') && selectedSeat) {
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
        const legAngle = isRecliner ? 1.18 : 1.48;
        const hipX = isFemale ? 0.095 : 0.11;
        leftLegRef.current.position.set(-hipX, 0.42, -0.08);
        rightLegRef.current.position.set(hipX, 0.42, -0.08);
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
      upperBodyRef.current.position.y = isFemale ? 0.86 : 0.88;
      upperBodyRef.current.rotation.x = p.speed > 0.2 ? 0.05 : 0;
    }
    if (skirtRef.current) {
      skirtRef.current.position.set(0, 0.78, 0);
      skirtRef.current.rotation.x = 0;
    }
    if (leftLegRef.current && rightLegRef.current) {
      const hipX = isFemale ? 0.095 : 0.11;
      const hipY = isFemale ? 0.76 : 0.78;
      leftLegRef.current.position.set(-hipX, hipY, 0);
      rightLegRef.current.position.set(hipX, hipY, 0);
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

  if (isFemale) {
    return (
      <group ref={rootRef} visible={false}>
        <group ref={leftLegRef} position={[-0.095, 0.76, 0]}>
          <mesh position={[0, -0.33, 0]} material={mats.femaleSkin}>
            <cylinderGeometry args={[0.062, 0.052, 0.66, 10]} />
          </mesh>
          <mesh position={[0, -0.69, -0.035]} material={mats.femaleShoes}>
            <boxGeometry args={[0.13, 0.1, 0.23]} />
          </mesh>
          <mesh position={[0, -0.73, -0.035]} material={mats.femaleShoeTrim}>
            <boxGeometry args={[0.136, 0.03, 0.24]} />
          </mesh>
        </group>

        <group ref={rightLegRef} position={[0.095, 0.76, 0]}>
          <mesh position={[0, -0.33, 0]} material={mats.femaleSkin}>
            <cylinderGeometry args={[0.062, 0.052, 0.66, 10]} />
          </mesh>
          <mesh position={[0, -0.69, -0.035]} material={mats.femaleShoes}>
            <boxGeometry args={[0.13, 0.1, 0.23]} />
          </mesh>
          <mesh position={[0, -0.73, -0.035]} material={mats.femaleShoeTrim}>
            <boxGeometry args={[0.136, 0.03, 0.24]} />
          </mesh>
        </group>

        <group ref={skirtRef} position={[0, 0.78, 0]}>
          <mesh material={mats.skirt}>
            <cylinderGeometry args={[0.15, 0.24, 0.26, 14]} />
          </mesh>
          <mesh position={[0, -0.115, 0]} material={mats.femaleTrim}>
            <cylinderGeometry args={[0.232, 0.242, 0.025, 14]} />
          </mesh>
        </group>

        <group ref={upperBodyRef} position={[0, 0.86, 0]}>
          <mesh position={[0, 0.21, 0]} material={mats.femaleJacket}>
            <cylinderGeometry args={[0.15, 0.14, 0.44, 12]} />
          </mesh>
          <mesh position={[0, 0.42, 0]} material={mats.femaleTrim}>
            <torusGeometry args={[0.1, 0.022, 8, 16]} />
          </mesh>
          <mesh position={[0, 0.22, 0.14]} material={mats.femaleTrim}>
            <boxGeometry args={[0.045, 0.28, 0.02]} />
          </mesh>

          <group ref={leftArmRef} position={[-0.2, 0.39, 0]}>
            <mesh position={[0, -0.2, 0]} material={mats.femaleJacket}>
              <cylinderGeometry args={[0.052, 0.045, 0.4, 10]} />
            </mesh>
            <mesh position={[0, -0.43, 0]} material={mats.femaleSkin}>
              <sphereGeometry args={[0.048, 8, 8]} />
            </mesh>
          </group>

          <group ref={rightArmRef} position={[0.2, 0.39, 0]}>
            <mesh position={[0, -0.2, 0]} material={mats.femaleJacket}>
              <cylinderGeometry args={[0.052, 0.045, 0.4, 10]} />
            </mesh>
            <mesh position={[0, -0.43, 0]} material={mats.femaleSkin}>
              <sphereGeometry args={[0.048, 8, 8]} />
            </mesh>
          </group>

          <group ref={headGroupRef} position={[0, 0.62, 0]}>
            <mesh material={mats.femaleSkin}>
              <sphereGeometry args={[0.148, 16, 14]} />
            </mesh>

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

            <mesh position={[0, 0.025, 0.022]} material={mats.femaleHair}>
              <sphereGeometry args={[0.158, 16, 12]} />
            </mesh>
            <mesh position={[0, 0.095, -0.095]} rotation={[0.35, 0, 0]} material={mats.femaleHair}>
              <boxGeometry args={[0.24, 0.075, 0.08]} />
            </mesh>
            <mesh position={[-0.125, -0.08, -0.02]} material={mats.femaleHair}>
              <boxGeometry args={[0.055, 0.28, 0.09]} />
            </mesh>
            <mesh position={[0.125, -0.08, -0.02]} material={mats.femaleHair}>
              <boxGeometry args={[0.055, 0.28, 0.09]} />
            </mesh>
            <mesh position={[0, -0.14, 0.11]} rotation={[0.12, 0, 0]} material={mats.femaleHair}>
              <boxGeometry args={[0.26, 0.42, 0.09]} />
            </mesh>

            {/* Kitty Hair Band */}
            <mesh position={[0, 0.02, -0.01]} rotation={[0.08, 0, 0]} material={mats.band}>
              <torusGeometry args={[0.16, 0.017, 8, 22, Math.PI]} />
            </mesh>

            <group position={[-0.105, 0.165, -0.01]} rotation={[0.12, 0, 0.34]}>
              <mesh material={mats.kittyOuter}>
                <coneGeometry args={[0.052, 0.115, 4]} />
              </mesh>
              <mesh position={[0, -0.006, -0.018]} material={mats.kittyInner}>
                <coneGeometry args={[0.03, 0.075, 4]} />
              </mesh>
            </group>

            <group position={[0.105, 0.165, -0.01]} rotation={[0.12, 0, -0.34]}>
              <mesh material={mats.kittyOuter}>
                <coneGeometry args={[0.052, 0.115, 4]} />
              </mesh>
              <mesh position={[0, -0.006, -0.018]} material={mats.kittyInner}>
                <coneGeometry args={[0.03, 0.075, 4]} />
              </mesh>
              <mesh position={[0.03, -0.042, -0.032]} rotation={[0, 0, 0.25]} material={mats.kittyBow}>
                <boxGeometry args={[0.052, 0.026, 0.018]} />
              </mesh>
            </group>
          </group>
        </group>
      </group>
    );
  }

  // Male character option
  return (
    <group ref={rootRef} visible={false}>
      <group ref={leftLegRef} position={[-0.11, 0.78, 0]}>
        <mesh position={[0, -0.34, 0]} material={mats.malePants}>
          <boxGeometry args={[0.16, 0.68, 0.18]} />
        </mesh>
        <mesh position={[0, -0.71, -0.04]} material={mats.maleShoes}>
          <boxGeometry args={[0.17, 0.12, 0.26]} />
        </mesh>
      </group>

      <group ref={rightLegRef} position={[0.11, 0.78, 0]}>
        <mesh position={[0, -0.34, 0]} material={mats.malePants}>
          <boxGeometry args={[0.16, 0.68, 0.18]} />
        </mesh>
        <mesh position={[0, -0.71, -0.04]} material={mats.maleShoes}>
          <boxGeometry args={[0.17, 0.12, 0.26]} />
        </mesh>
      </group>

      <group ref={upperBodyRef} position={[0, 0.88, 0]}>
        <mesh position={[0, 0.22, 0]} material={mats.maleJacket}>
          <boxGeometry args={[0.42, 0.56, 0.24]} />
        </mesh>
        <mesh position={[0, 0.45, 0.125]} material={mats.maleAccent}>
          <boxGeometry args={[0.26, 0.05, 0.02]} />
        </mesh>
        <mesh position={[0, 0.24, -0.125]} material={mats.maleAccent}>
          <boxGeometry args={[0.06, 0.34, 0.02]} />
        </mesh>

        <group ref={leftArmRef} position={[-0.28, 0.45, 0]}>
          <mesh position={[0, -0.24, 0]} material={mats.maleJacket}>
            <boxGeometry args={[0.13, 0.48, 0.15]} />
          </mesh>
          <mesh position={[0, -0.5, 0]} material={mats.maleSkin}>
            <boxGeometry args={[0.11, 0.1, 0.11]} />
          </mesh>
        </group>

        <group ref={rightArmRef} position={[0.28, 0.45, 0]}>
          <mesh position={[0, -0.24, 0]} material={mats.maleJacket}>
            <boxGeometry args={[0.13, 0.48, 0.15]} />
          </mesh>
          <mesh position={[0, -0.5, 0]} material={mats.maleSkin}>
            <boxGeometry args={[0.11, 0.1, 0.11]} />
          </mesh>
        </group>

        <group ref={headGroupRef} position={[0, 0.68, 0]}>
          <mesh material={mats.maleSkin}>
            <boxGeometry args={[0.26, 0.28, 0.26]} />
          </mesh>
          <mesh position={[0, 0.13, 0.01]} material={mats.maleHair}>
            <boxGeometry args={[0.28, 0.09, 0.28]} />
          </mesh>
          <mesh position={[0, 0.02, -0.138]} material={mats.visor}>
            <boxGeometry args={[0.22, 0.07, 0.03]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
