import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';

/**
 * Compact 3D cinema mini projector placed behind the back recliner rows,
 * complete with dual spinning film reels, glowing lens, and projection beam.
 */
export function MiniProjector({ isPlaying, houseLightsOn }) {
  const reelFrontRef = useRef(null);
  const reelBackRef = useRef(null);
  const lensGlowRef = useRef(null);

  useFrame((_, delta) => {
    const speed = isPlaying ? 2.4 : 0.25;
    if (reelFrontRef.current) reelFrontRef.current.rotation.z -= delta * speed;
    if (reelBackRef.current) reelBackRef.current.rotation.z -= delta * speed;
    if (lensGlowRef.current) {
      lensGlowRef.current.emissiveIntensity = isPlaying ? 2.4 : 0.7;
    }
  });

  return (
    <group position={[0, 4.0, 14.35]}>
      {/* Sleek Pedestal Stand */}
      <mesh position={[0, 0.72, 0]}>
        <cylinderGeometry args={[0.1, 0.16, 1.44, 14]} />
        <meshStandardMaterial color="#18181b" metalness={0.65} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.04, 0]}>
        <cylinderGeometry args={[0.38, 0.42, 0.08, 16]} />
        <meshStandardMaterial color="#27272a" metalness={0.5} roughness={0.4} />
      </mesh>
      {/* Stand base accent ring */}
      <mesh position={[0, 0.085, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.36, 0.015, 8, 24]} />
        <meshStandardMaterial
          color="#38bdf8"
          emissive="#0ea5e9"
          emissiveIntensity={houseLightsOn ? 0.9 : 0.5}
        />
      </mesh>

      {/* Mini Projector Body */}
      <group position={[0, 1.54, 0]}>
        <mesh>
          <boxGeometry args={[0.56, 0.34, 0.74]} />
          <meshStandardMaterial color="#1f2937" metalness={0.55} roughness={0.35} />
        </mesh>

        {/* Cooling Grille Vents */}
        <mesh position={[0.285, 0, 0.05]}>
          <boxGeometry args={[0.02, 0.2, 0.42]} />
          <meshStandardMaterial color="#09090b" roughness={0.8} />
        </mesh>
        <mesh position={[-0.285, 0, 0.05]}>
          <boxGeometry args={[0.02, 0.2, 0.42]} />
          <meshStandardMaterial color="#09090b" roughness={0.8} />
        </mesh>

        {/* Status LEDs */}
        <mesh position={[0.2, 0.11, 0.375]}>
          <sphereGeometry args={[0.02, 8, 8]} />
          <meshStandardMaterial
            color={isPlaying ? '#10b981' : '#f59e0b'}
            emissive={isPlaying ? '#10b981' : '#f59e0b'}
            emissiveIntensity={1.6}
          />
        </mesh>

        {/* Dual Spinning Mini Film Reels on top */}
        <group ref={reelFrontRef} position={[0, 0.32, -0.18]} rotation={[0, Math.PI / 2, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.2, 0.2, 0.06, 16]} />
            <meshStandardMaterial color="#27272a" metalness={0.7} roughness={0.3} />
          </mesh>
          <mesh>
            <boxGeometry args={[0.36, 0.04, 0.075]} />
            <meshStandardMaterial color="#e11d48" />
          </mesh>
          <mesh>
            <boxGeometry args={[0.04, 0.36, 0.075]} />
            <meshStandardMaterial color="#e11d48" />
          </mesh>
        </group>

        <group ref={reelBackRef} position={[0, 0.32, 0.2]} rotation={[0, Math.PI / 2, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.2, 0.2, 0.06, 16]} />
            <meshStandardMaterial color="#27272a" metalness={0.7} roughness={0.3} />
          </mesh>
          <mesh>
            <boxGeometry args={[0.36, 0.04, 0.075]} />
            <meshStandardMaterial color="#38bdf8" />
          </mesh>
          <mesh>
            <boxGeometry args={[0.04, 0.36, 0.075]} />
            <meshStandardMaterial color="#38bdf8" />
          </mesh>
        </group>

        {/* Front Projection Lens Barrel pointing toward Screen (-Z) */}
        <group position={[0, 0.02, -0.44]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.11, 0.13, 0.2, 16]} />
            <meshStandardMaterial color="#0f172a" metalness={0.75} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0, -0.1]}>
            <sphereGeometry args={[0.09, 14, 14]} />
            <meshStandardMaterial
              ref={lensGlowRef}
              color="#e0f2fe"
              emissive="#7dd3fc"
              emissiveIntensity={isPlaying ? 2.4 : 0.7}
              roughness={0.1}
            />
          </mesh>

          {/* Subtle Volumetric Light Beam Cone shooting toward the screen */}
          <mesh position={[0, -0.35, -10.5]} rotation={[-Math.PI / 2 - 0.032, 0, 0]}>
            <coneGeometry args={[3.4, 21, 20, 1, true]} />
            <meshBasicMaterial
              color="#bae6fd"
              transparent
              opacity={isPlaying ? 0.055 : 0.015}
              depthWrite={false}
              side={2}
            />
          </mesh>
        </group>
      </group>
    </group>
  );
}
