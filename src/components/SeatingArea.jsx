import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { THEATRE_SEATS } from '../data/seats';

export function SeatingArea({
  selectedSeatId,
  hoveredSeatId,
  onHoverSeat,
  onSelectSeat,
  viewMode,
  perspective,
  houseLightsOn,
}) {
  const pointerDownPos = useRef({ x: 0, y: 0 });

  // Shared geometries for standard seats + luxury Row F recliners
  const geos = useMemo(() => {
    return {
      // Standard / VIP chair
      cushion: new THREE.BoxGeometry(0.74, 0.17, 0.62),
      backrest: new THREE.BoxGeometry(0.74, 0.82, 0.16),
      headrest: new THREE.BoxGeometry(0.56, 0.24, 0.15),
      armrest: new THREE.BoxGeometry(0.11, 0.26, 0.56),
      pedestal: new THREE.BoxGeometry(0.16, 0.34, 0.34),
      cupRing: new THREE.CylinderGeometry(0.042, 0.042, 0.03, 10),
      trimBar: new THREE.BoxGeometry(0.52, 0.035, 0.04),

      // Luxury Recliner (Row F)
      recBase: new THREE.BoxGeometry(0.86, 0.26, 0.72),
      recCushion: new THREE.BoxGeometry(0.92, 0.2, 0.72),
      recLegrest: new THREE.BoxGeometry(0.86, 0.14, 0.52),
      recBackrest: new THREE.BoxGeometry(0.92, 0.9, 0.22),
      recPillow: new THREE.BoxGeometry(0.68, 0.26, 0.16),
      recArmrest: new THREE.BoxGeometry(0.16, 0.32, 0.74),
      recTrim: new THREE.BoxGeometry(0.66, 0.04, 0.045),
    };
  }, []);

  const mats = useMemo(() => {
    return {
      standardFabric: new THREE.MeshStandardMaterial({
        color: '#7f1d2e',
        roughness: 0.82,
        metalness: 0.06,
      }),
      vipFabric: new THREE.MeshStandardMaterial({
        color: '#991b38',
        roughness: 0.78,
        metalness: 0.08,
      }),
      reclinerFabric: new THREE.MeshStandardMaterial({
        color: '#3b1c4a',
        roughness: 0.52,
        metalness: 0.14,
      }),
      hoverFabric: new THREE.MeshStandardMaterial({
        color: '#e11d48',
        roughness: 0.65,
        metalness: 0.12,
        emissive: '#881337',
        emissiveIntensity: 0.45,
      }),
      selectedFabric: new THREE.MeshStandardMaterial({
        color: '#0284c7',
        roughness: 0.6,
        metalness: 0.15,
        emissive: '#0ea5e9',
        emissiveIntensity: 0.4,
      }),
      frame: new THREE.MeshStandardMaterial({
        color: '#18181b',
        roughness: 0.45,
        metalness: 0.55,
      }),
      vipTrim: new THREE.MeshStandardMaterial({
        color: '#f59e0b',
        emissive: '#d97706',
        emissiveIntensity: 0.55,
        roughness: 0.35,
      }),
      reclinerTrim: new THREE.MeshStandardMaterial({
        color: '#d8b4fe',
        emissive: '#a855f7',
        emissiveIntensity: 0.7,
        roughness: 0.3,
      }),
      selectedTrim: new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        emissive: '#38bdf8',
        emissiveIntensity: 1.1,
        roughness: 0.25,
      }),
    };
  }, []);

  const handlePointerDown = (e) => {
    pointerDownPos.current = { x: e.clientX, y: e.clientY };
  };

  const handleClick = (e, seat) => {
    e.stopPropagation();
    const dx = e.clientX - pointerDownPos.current.x;
    const dy = e.clientY - pointerDownPos.current.y;
    if (Math.hypot(dx, dy) > 8) return;
    onSelectSeat(seat);
  };

  return (
    <group>
      {THEATRE_SEATS.map((seat) => {
        const isSelected = seat.id === selectedSeatId;
        const isHovered = seat.id === hoveredSeatId;

        let fabricMat =
          seat.tier === 'recliner'
            ? mats.reclinerFabric
            : seat.tier === 'vip'
            ? mats.vipFabric
            : mats.standardFabric;

        if (isSelected) fabricMat = mats.selectedFabric;
        else if (isHovered) fabricMat = mats.hoverFabric;

        // Only hide our seat's backrest/headrest when sitting in FPP so TPP shows the full seat + avatar
        const hideSeatBackForFpp = isSelected && viewMode === 'watch' && perspective === 'fpp';

        if (seat.isRecliner) {
          return (
            <group
              key={seat.id}
              position={seat.position}
              rotation={[0, seat.rotationY, 0]}
              onPointerDown={handlePointerDown}
              onClick={(e) => handleClick(e, seat)}
              onPointerOver={(e) => {
                e.stopPropagation();
                document.body.style.cursor = 'pointer';
                onHoverSeat(seat, e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (hoveredSeatId === seat.id) {
                  onHoverSeat(seat, e.clientX, e.clientY);
                }
              }}
              onPointerOut={(e) => {
                e.stopPropagation();
                document.body.style.cursor = 'auto';
                onHoverSeat(null);
              }}
            >
              {/* Plush recliner base */}
              <mesh geometry={geos.recBase} material={mats.frame} position={[0, 0.13, 0.05]} />
              {/* Deep seat cushion */}
              <mesh
                geometry={geos.recCushion}
                material={fabricMat}
                position={[0, 0.34, 0]}
                rotation={[-0.08, 0, 0]}
              />
              {/* Extended padded footrest / legrest */}
              <mesh
                geometry={geos.recLegrest}
                material={fabricMat}
                position={[0, 0.32, -0.56]}
                rotation={[-0.28, 0, 0]}
              />

              {/* Reclined backrest + pillow headrest */}
              {!hideSeatBackForFpp && (
                <group position={[0, 0.72, 0.38]} rotation={[0.38, 0, 0]}>
                  <mesh geometry={geos.recBackrest} material={fabricMat} />
                  <mesh
                    geometry={geos.recPillow}
                    material={fabricMat}
                    position={[0, 0.44, -0.06]}
                  />
                  <mesh
                    geometry={geos.recTrim}
                    material={isSelected ? mats.selectedTrim : mats.reclinerTrim}
                    position={[0, 0.56, -0.14]}
                  />
                </group>
              )}

              {/* Wide padded armrests with illuminated cupholders */}
              <mesh
                geometry={geos.recArmrest}
                material={fabricMat}
                position={[-0.53, 0.48, 0.04]}
              />
              <mesh
                geometry={geos.recArmrest}
                material={fabricMat}
                position={[0.53, 0.48, 0.04]}
              />
              <mesh
                geometry={geos.cupRing}
                material={mats.reclinerTrim}
                position={[-0.53, 0.65, -0.22]}
              />
              <mesh
                geometry={geos.cupRing}
                material={mats.reclinerTrim}
                position={[0.53, 0.65, -0.22]}
              />
            </group>
          );
        }

        return (
          <group
            key={seat.id}
            position={seat.position}
            rotation={[0, seat.rotationY, 0]}
            onPointerDown={handlePointerDown}
            onClick={(e) => handleClick(e, seat)}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'pointer';
              onHoverSeat(seat, e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (hoveredSeatId === seat.id) {
                onHoverSeat(seat, e.clientX, e.clientY);
              }
            }}
            onPointerOut={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'auto';
              onHoverSeat(null);
            }}
          >
            {/* Base pedestal */}
            <mesh geometry={geos.pedestal} material={mats.frame} position={[0, 0.17, 0.04]} />

            {/* Seat cushion */}
            <mesh geometry={geos.cushion} material={fabricMat} position={[0, 0.36, -0.04]} />

            {/* Reclined backrest */}
            {!hideSeatBackForFpp && (
              <group position={[0, 0.78, 0.25]} rotation={[0.16, 0, 0]}>
                <mesh geometry={geos.backrest} material={fabricMat} />
                <mesh geometry={geos.headrest} material={fabricMat} position={[0, 0.45, 0.02]} />
                {(seat.isSweetSpot || isSelected || (houseLightsOn && seat.tier === 'vip')) && (
                  <mesh
                    geometry={geos.trimBar}
                    material={isSelected ? mats.selectedTrim : mats.vipTrim}
                    position={[0, 0.58, -0.07]}
                  />
                )}
              </group>
            )}

            {/* Left & Right Armrests + Cupholders */}
            <mesh geometry={geos.armrest} material={mats.frame} position={[-0.42, 0.5, -0.02]} />
            <mesh geometry={geos.armrest} material={mats.frame} position={[0.42, 0.5, -0.02]} />
            <mesh geometry={geos.cupRing} material={mats.frame} position={[0.42, 0.64, -0.24]} />
          </group>
        );
      })}
    </group>
  );
}
