import React, { useMemo } from 'react';
import { Text } from '@react-three/drei';
import { ROW_CONFIGS } from '../data/seats';
import { MiniProjector } from './MiniProjector';

const RIB_POSITIONS = [-10, -7, -4, -1, 2, 5, 8, 11];
const SCONCE_Z = [-7, -2, 3, 8, 13];

export function TheatreArchitecture({ houseLightsOn, quality, isPlaying, streamTitle }) {
  const sconceGlow = houseLightsOn ? 1.5 : 0.35;
  const stepGlow = houseLightsOn ? 1.1 : 0.55;
  const wallAmbient = houseLightsOn ? '#1e1b2e' : '#0f0e18';

  const curtainFolds = useMemo(() => [-0.65, -0.35, 0, 0.35, 0.65], []);

  const marqueeText = streamTitle
    ? `NOW PLAYING  •  ${streamTitle.slice(0, 38)}`
    : 'NOW PLAYING  •  DDD PLEX';

  return (
    <group>
      {/* Main flat front floor */}
      <mesh position={[0, -0.05, 1.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={false}>
        <planeGeometry args={[23, 29]} />
        <meshStandardMaterial color="#160c14" roughness={0.92} metalness={0.05} />
      </mesh>

      {/* Tiered risers under each row (A-E standard/VIP, F-H luxury recliners) */}
      {ROW_CONFIGS.map((row) => {
        const isRecliner = row.tier === 'recliner';
        const ledColor = isRecliner ? '#c084fc' : '#f59e0b';
        const frontEdge = -(row.depth / 2) + 0.04;

        return (
          <group key={row.label} position={[0, row.floorY / 2, row.z]}>
            <mesh>
              <boxGeometry args={[17.2, row.floorY, row.depth]} />
              <meshStandardMaterial
                color={isRecliner ? '#1f1024' : '#1a0d16'}
                roughness={0.95}
                metalness={0.05}
              />
            </mesh>

            {/* Warm LED aisle step strip */}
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

            {/* Glowing row marker */}
            <Text
              position={[0, row.floorY / 2 + 0.015, frontEdge + 0.42]}
              rotation={[-Math.PI / 2, 0, 0]}
              fontSize={isRecliner ? 0.27 : 0.36}
              color={isRecliner ? '#e879f9' : houseLightsOn ? '#fbbf24' : '#b45309'}
              anchorX="center"
              anchorY="middle"
            >
              {isRecliner ? `ROW ${row.label} • RECLINERS` : `ROW ${row.label}`}
            </Text>
          </group>
        );
      })}

      {/* Back lounge walkway behind Row H Recliners */}
      <mesh position={[0, 2.0, 14.36]}>
        <boxGeometry args={[23, 4.0, 2.88]} />
        <meshStandardMaterial color="#140c13" roughness={0.95} />
      </mesh>

      {/* Mini Projector behind the back rows */}
      <MiniProjector isPlaying={isPlaying} houseLightsOn={houseLightsOn} />

      {/* Stage platform under the screen */}
      <mesh position={[0, 0.22, -10.5]}>
        <boxGeometry args={[19.5, 0.45, 4.2]} />
        <meshStandardMaterial color="#110b12" roughness={0.85} metalness={0.12} />
      </mesh>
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

      {/* 3D Now Playing Marquee Sign above the screen */}
      <group position={[0, 8.65, -10.42]}>
        <mesh>
          <boxGeometry args={[10.4, 0.68, 0.12]} />
          <meshStandardMaterial color="#090912" metalness={0.5} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0, -0.02]}>
          <boxGeometry args={[10.55, 0.78, 0.06]} />
          <meshStandardMaterial
            color="#e11d48"
            emissive="#e11d48"
            emissiveIntensity={houseLightsOn ? 0.9 : 0.45}
          />
        </mesh>
        <Text
          position={[0, 0, 0.08]}
          fontSize={0.28}
          color="#f8fafc"
          anchorX="center"
          anchorY="middle"
          maxWidth={9.8}
        >
          {marqueeText}
        </Text>
      </group>

      {/* Side Walls (extended to z = 15.8) */}
      {[-11.2, 11.2].map((wallX, sideIdx) => (
        <group key={sideIdx} position={[wallX, 5.2, 1.5]}>
          <mesh>
            <boxGeometry args={[0.4, 10.8, 29]} />
            <meshStandardMaterial color={wallAmbient} roughness={0.9} />
          </mesh>

          {RIB_POSITIONS.map((rz) => (
            <mesh key={rz} position={[sideIdx === 0 ? 0.28 : -0.28, 0, rz]}>
              <boxGeometry args={[0.18, 9.8, 0.42]} />
              <meshStandardMaterial color="#12111d" roughness={0.85} metalness={0.15} />
            </mesh>
          ))}

          {SCONCE_Z.map((sz) => (
            <group key={sz} position={[sideIdx === 0 ? 0.36 : -0.36, 0.7, sz]}>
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
      <mesh position={[0, 5.2, -12.8]}>
        <boxGeometry args={[23, 10.8, 0.4]} />
        <meshStandardMaterial color="#090910" roughness={0.95} />
      </mesh>
      <mesh position={[0, 5.5, 15.9]}>
        <boxGeometry args={[23, 11.4, 0.4]} />
        <meshStandardMaterial color="#12101c" roughness={0.92} />
      </mesh>

      {/* Rear Double Exit Doors */}
      {[-4.6, 4.6].map((doorX, idx) => (
        <group key={idx} position={[doorX, 5.05, 15.66]}>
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
      <mesh position={[0, 7.7, 15.65]}>
        <boxGeometry args={[3.4, 1.1, 0.12]} />
        <meshStandardMaterial
          color="#1e293b"
          emissive="#38bdf8"
          emissiveIntensity={houseLightsOn ? 0.4 : 0.75}
          roughness={0.2}
          metalness={0.8}
        />
      </mesh>

      {/* Ceiling */}
      <mesh position={[0, 10.2, 1.5]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[23, 29]} />
        <meshStandardMaterial color="#0a0a12" roughness={0.95} />
      </mesh>
      {[-7, -2, 3, 8, 13].map((cz) => (
        <mesh key={cz} position={[0, 10.0, cz]}>
          <boxGeometry args={[22.4, 0.22, 0.35]} />
          <meshStandardMaterial color="#151422" roughness={0.85} />
        </mesh>
      ))}

      {/* Ambient & Overhead Lighting */}
      <ambientLight intensity={houseLightsOn ? 0.55 : 0.12} color="#dbeafe" />
      <hemisphereLight
        args={[houseLightsOn ? '#ffd8a8' : '#1e293b', '#09090f', houseLightsOn ? 0.6 : 0.14]}
      />
      <pointLight
        position={[0, 9.2, 2.5]}
        intensity={houseLightsOn ? 28 : 1.8}
        distance={30}
        decay={1.5}
        color="#fde68a"
      />
      {quality !== 'eco' && (
        <>
          <pointLight
            position={[-8.5, 6.2, 1.5]}
            intensity={houseLightsOn ? 11 : 1.2}
            distance={18}
            decay={1.8}
            color="#fbbf24"
          />
          <pointLight
            position={[8.5, 6.2, 1.5]}
            intensity={houseLightsOn ? 11 : 1.2}
            distance={18}
            decay={1.8}
            color="#fbbf24"
          />
          <pointLight
            position={[0, 8.2, 11.5]}
            intensity={houseLightsOn ? 12 : 1.4}
            distance={16}
            decay={1.8}
            color="#e9d5ff"
          />
        </>
      )}
    </group>
  );
}
