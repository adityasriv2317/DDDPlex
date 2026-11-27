import React, { useMemo } from 'react';
import { Text } from '@react-three/drei';
import { ROW_CONFIGS } from '../data/seats';

const RIB_POSITIONS = [-9, -6, -3, 0, 3, 6, 9];
const SCONCE_Z = [-6.5, -1.5, 3.5, 8];

export function TheatreArchitecture({ houseLightsOn, quality }) {
  const sconceGlow = houseLightsOn ? 1.5 : 0.35;
  const stepGlow = houseLightsOn ? 1.1 : 0.55;
  const wallAmbient = houseLightsOn ? '#1e1b2e' : '#0f0e18';

  const curtainFolds = useMemo(() => [-0.65, -0.35, 0, 0.35, 0.65], []);

  return (
    <group>
      {/* Main flat front floor (between stage and Row A) */}
      <mesh position={[0, -0.05, -2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={false}>
        <planeGeometry args={[23, 24]} />
        <meshStandardMaterial color="#160c14" roughness={0.92} metalness={0.05} />
      </mesh>

      {/* Tiered risers under each row */}
      {ROW_CONFIGS.map((row) => {
        const isRecliner = row.tier === 'recliner';
        const ledColor = isRecliner ? '#c084fc' : '#f59e0b';
        const frontEdge = -(row.depth / 2) + 0.04;

        return (
          <group key={row.label} position={[0, row.floorY / 2, row.z]}>
            {/* Main carpeted riser */}
            <mesh>
              <boxGeometry args={[17.2, row.floorY, row.depth]} />
              <meshStandardMaterial
                color={isRecliner ? '#1f1024' : '#1a0d16'}
                roughness={0.95}
                metalness={0.05}
              />
            </mesh>

            {/* Warm LED aisle step strip along center aisle edge */}
            <mesh position={[-0.78, row.floorY / 2 + 0.008, frontEdge]}>
              <boxGeometry args={[0.35, 0.02, 0.06]} />
              <meshStandardMaterial
                color={ledColor}
                emissive={ledColor}
                emissiveIntensity={stepGlow}
                roughness={0.3}
              />
            </mesh>
            <mesh position={[0.78, row.floorY / 2 + 0.008, frontEdge]}>
              <boxGeometry args={[0.35, 0.02, 0.06]} />
              <meshStandardMaterial
                color={ledColor}
                emissive={ledColor}
                emissiveIntensity={stepGlow}
                roughness={0.3}
              />
            </mesh>

            {/* Glowing row letter marker on aisle floor */}
            <Text
              position={[0, row.floorY / 2 + 0.015, frontEdge + 0.42]}
              rotation={[-Math.PI / 2, 0, 0]}
              fontSize={isRecliner ? 0.28 : 0.36}
              color={isRecliner ? '#e879f9' : houseLightsOn ? '#fbbf24' : '#b45309'}
              anchorX="center"
              anchorY="middle"
            >
              {isRecliner ? 'ROW F • RECLINERS' : `ROW ${row.label}`}
            </Text>
          </group>
        );
      })}

      {/* Back lounge walkway behind Row F Recliners */}
      <mesh position={[0, 1.4, 9.28]}>
        <boxGeometry args={[23, 2.8, 2.68]} />
        <meshStandardMaterial color="#140c13" roughness={0.95} />
      </mesh>

      {/* Stage platform under the screen */}
      <mesh position={[0, 0.22, -10.5]}>
        <boxGeometry args={[19.5, 0.45, 4.2]} />
        <meshStandardMaterial color="#110b12" roughness={0.85} metalness={0.12} />
      </mesh>
      {/* Subtle stage rim glow */}
      <mesh position={[0, 0.455, -8.42]}>
        <boxGeometry args={[17.6, 0.03, 0.06]} />
        <meshStandardMaterial
          color="#e11d48"
          emissive="#e11d48"
          emissiveIntensity={houseLightsOn ? 1.1 : 0.45}
        />
      </mesh>

      {/* Left & Right Stage Velvet Curtains */}
      {[-8.85, 8.85].map((xPos, idx) => (
        <group key={idx} position={[xPos, 4.7, -10.9]}>
          {curtainFolds.map((offset, fIdx) => (
            <mesh key={fIdx} position={[offset, 0, Math.abs(offset) * 0.15]}>
              <cylinderGeometry args={[0.24, 0.26, 8.6, quality === 'eco' ? 6 : 10]} />
              <meshStandardMaterial color="#4c0519" roughness={0.88} metalness={0.04} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Top valance curtain */}
      <mesh position={[0, 8.65, -10.8]}>
        <boxGeometry args={[20.2, 1.1, 0.65]} />
        <meshStandardMaterial color="#3b0714" roughness={0.9} />
      </mesh>

      {/* Side Walls */}
      {[-11.2, 11.2].map((wallX, sideIdx) => (
        <group key={sideIdx} position={[wallX, 4.8, -1]}>
          <mesh>
            <boxGeometry args={[0.4, 10, 24]} />
            <meshStandardMaterial color={wallAmbient} roughness={0.9} />
          </mesh>

          {/* Acoustic vertical ribs */}
          {RIB_POSITIONS.map((rz) => (
            <mesh key={rz} position={[sideIdx === 0 ? 0.28 : -0.28, 0, rz]}>
              <boxGeometry args={[0.18, 9.2, 0.42]} />
              <meshStandardMaterial color="#12111d" roughness={0.85} metalness={0.15} />
            </mesh>
          ))}

          {/* Art-Deco Wall Sconces */}
          {SCONCE_Z.map((sz) => (
            <group key={sz} position={[sideIdx === 0 ? 0.36 : -0.36, 0.5, sz]}>
              <mesh>
                <boxGeometry args={[0.12, 0.72, 0.22]} />
                <meshStandardMaterial color="#27272a" metalness={0.6} roughness={0.3} />
              </mesh>
              <mesh position={[sideIdx === 0 ? 0.05 : -0.05, 0, 0]}>
                <boxGeometry args={[0.06, 0.54, 0.14]} />
                <meshStandardMaterial
                  color="#fde68a"
                  emissive="#f59e0b"
                  emissiveIntensity={sconceGlow}
                />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {/* Back Screen Wall & Rear Auditorium Wall */}
      <mesh position={[0, 4.8, -12.8]}>
        <boxGeometry args={[23, 10, 0.4]} />
        <meshStandardMaterial color="#090910" roughness={0.95} />
      </mesh>
      <mesh position={[0, 5.2, 10.7]}>
        <boxGeometry args={[23, 10.6, 0.4]} />
        <meshStandardMaterial color="#12101c" roughness={0.92} />
      </mesh>

      {/* Rear Double Exit Doors on Back Walkway */}
      {[-4.2, 4.2].map((doorX, idx) => (
        <group key={idx} position={[doorX, 3.85, 10.46]}>
          <mesh>
            <boxGeometry args={[1.6, 2.1, 0.08]} />
            <meshStandardMaterial color="#1f1625" roughness={0.75} metalness={0.2} />
          </mesh>
          <mesh position={[0, 1.28, -0.02]}>
            <boxGeometry args={[0.45, 0.18, 0.04]} />
            <meshStandardMaterial
              color="#10b981"
              emissive="#10b981"
              emissiveIntensity={houseLightsOn ? 1.1 : 0.7}
            />
          </mesh>
        </group>
      ))}

      {/* Rear projection booth window */}
      <mesh position={[0, 7.1, 10.45]}>
        <boxGeometry args={[3.4, 1.1, 0.12]} />
        <meshStandardMaterial
          color="#1e293b"
          emissive="#38bdf8"
          emissiveIntensity={houseLightsOn ? 0.4 : 0.75}
          roughness={0.2}
          metalness={0.8}
        />
      </mesh>

      {/* Ceiling with recessed acoustic beams */}
      <mesh position={[0, 9.6, -1]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[23, 24]} />
        <meshStandardMaterial color="#0a0a12" roughness={0.95} />
      </mesh>
      {[-7, -2.5, 2, 6.5].map((cz) => (
        <mesh key={cz} position={[0, 9.42, cz]}>
          <boxGeometry args={[22.4, 0.22, 0.35]} />
          <meshStandardMaterial color="#151422" roughness={0.85} />
        </mesh>
      ))}

      {/* Subtle house ambient + overhead lights */}
      <ambientLight intensity={houseLightsOn ? 0.55 : 0.12} color="#dbeafe" />
      <hemisphereLight
        args={[houseLightsOn ? '#ffd8a8' : '#1e293b', '#09090f', houseLightsOn ? 0.6 : 0.14]}
      />
      <pointLight
        position={[0, 8.7, 1.5]}
        intensity={houseLightsOn ? 24 : 1.5}
        distance={26}
        decay={1.6}
        color="#fde68a"
      />
      {quality !== 'eco' && (
        <>
          <pointLight
            position={[-8.5, 5.8, -1.5]}
            intensity={houseLightsOn ? 10 : 1.2}
            distance={15}
            decay={1.8}
            color="#fbbf24"
          />
          <pointLight
            position={[8.5, 5.8, -1.5]}
            intensity={houseLightsOn ? 10 : 1.2}
            distance={15}
            decay={1.8}
            color="#fbbf24"
          />
        </>
      )}
    </group>
  );
}
