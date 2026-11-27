import React, { useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { TheatreArchitecture } from './TheatreArchitecture';
import { CinemaScreen } from './CinemaScreen';
import { SeatingArea } from './SeatingArea';
import { CameraRig } from './CameraRig';
import { PlayerAvatar } from './PlayerAvatar';

export function TheatreScene({
  videoRef,
  iframeRef,
  embedInfo,
  sourceKey,
  hasVideoFrame,
  isPlaying,
  streamTitle,
  selectedSeat,
  hoveredSeat,
  onHoverSeat,
  onSelectSeat,
  viewMode,
  perspective,
  avatarGender,
  houseLightsOn,
  quality,
  recenterTick,
  onScreenClick,
  playerStateRef,
  joystickRef,
  onNearbySeatChange,
  onPointerLockChange,
  onCanvasCreated,
}) {
  const dprRange = useMemo(() => {
    if (quality === 'eco') return [0.75, 1];
    if (quality === 'ultra') return [1, 2];
    return [1, 1.6];
  }, [quality]);

  return (
    <div className="canvas-layer">
      <Canvas
        dpr={dprRange}
        camera={{ position: [0, 6.2, 9.6], fov: 56, near: 0.1, far: 80 }}
        gl={{
          antialias: quality !== 'eco',
          powerPreference: 'high-performance',
          toneMappingExposure: 1.05,
        }}
        onCreated={({ gl }) => {
          if (onCanvasCreated) onCanvasCreated(gl.domElement);
        }}
        onPointerMissed={() => onHoverSeat(null)}
      >
        <color attach="background" args={['#06060b']} />
        <fog attach="fog" args={['#06060b', 18, 42]} />

        <TheatreArchitecture
          houseLightsOn={houseLightsOn}
          quality={quality}
          isPlaying={isPlaying}
          streamTitle={streamTitle}
        />

        <CinemaScreen
          videoRef={videoRef}
          iframeRef={iframeRef}
          embedInfo={embedInfo}
          sourceKey={sourceKey}
          hasVideoFrame={hasVideoFrame}
          isPlaying={isPlaying}
          streamTitle={streamTitle}
          quality={quality}
          viewMode={viewMode}
          onScreenClick={onScreenClick}
        />

        <SeatingArea
          selectedSeatId={selectedSeat?.id || null}
          hoveredSeatId={hoveredSeat?.id || null}
          onHoverSeat={onHoverSeat}
          onSelectSeat={onSelectSeat}
          viewMode={viewMode}
          perspective={perspective}
          houseLightsOn={houseLightsOn}
        />

        <PlayerAvatar
          playerStateRef={playerStateRef}
          viewMode={viewMode}
          perspective={perspective}
          selectedSeat={selectedSeat}
          avatarGender={avatarGender}
        />

        <CameraRig
          selectedSeat={selectedSeat}
          viewMode={viewMode}
          perspective={perspective}
          recenterTick={recenterTick}
          playerStateRef={playerStateRef}
          joystickRef={joystickRef}
          onNearbySeatChange={onNearbySeatChange}
          onPointerLockChange={onPointerLockChange}
        />
      </Canvas>
    </div>
  );
}
