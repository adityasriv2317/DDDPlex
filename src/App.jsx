import React, { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_SEAT, getFloorHeightAt } from './data/seats';
import { useVideoStream } from './hooks/useVideoStream';
import { TheatreScene } from './components/TheatreScene';
import { TheatreHUD } from './components/TheatreHUD';
import { SeatMapModal } from './components/SeatMapModal';

const QUALITY_CYCLE = ['auto', 'eco', 'ultra'];

export default function App() {
  const stream = useVideoStream();

  const [selectedSeat, setSelectedSeat] = useState(DEFAULT_SEAT);
  const [viewMode, setViewMode] = useState('select'); // 'select' | 'watch' | 'roam'
  const [perspective, setPerspective] = useState('tpp'); // 'tpp' (default) | 'fpp'
  const [avatarGender, setAvatarGender] = useState('female'); // 'female' (default) | 'male'
  const [nearbySeat, setNearbySeat] = useState(null);
  const [hoveredInfo, setHoveredInfo] = useState(null);
  const [seatMapOpen, setSeatMapOpen] = useState(false);
  const [lightsOverride, setLightsOverride] = useState(null);
  const [quality, setQuality] = useState('auto');
  const [recenterTick, setRecenterTick] = useState(0);
  const [isPointerLocked, setIsPointerLocked] = useState(false);

  const canvasElementRef = useRef(null);
  const joystickRef = useRef({ x: 0, y: 0 });
  const playerStateRef = useRef({
    x: 0,
    y: getFloorHeightAt(0, 13.4),
    z: 13.4,
    facingYaw: 0,
    speed: 0,
  });

  // Auto dim house lights when watching or roaming during playback
  const houseLightsOn =
    lightsOverride !== null ? lightsOverride : viewMode === 'select' || !stream.isPlaying;

  const handleSelectSeat = useCallback(
    (seat) => {
      setSelectedSeat(seat);
      setViewMode('watch');
      setHoveredInfo(null);
      setNearbySeat(null);
      setLightsOverride(null);
      setRecenterTick((t) => t + 1);
      if (document.pointerLockElement) {
        document.exitPointerLock?.();
      }
      if (stream.hasVideoFrame && !stream.isPlaying) {
        stream.play();
      }
    },
    [stream]
  );

  const handleEnterRoam = useCallback(() => {
    // Spawn avatar in center aisle right next to current seat (or back entrance)
    if (viewMode === 'watch' && selectedSeat) {
      const aisleX = selectedSeat.position[0] < 0 ? -0.65 : 0.65;
      const aisleZ = selectedSeat.position[2] - (selectedSeat.isRecliner ? 0.95 : 0.72);
      playerStateRef.current.x = aisleX;
      playerStateRef.current.z = aisleZ;
      playerStateRef.current.y = getFloorHeightAt(aisleX, aisleZ);
      playerStateRef.current.facingYaw = 0;
    } else if (viewMode === 'select') {
      playerStateRef.current.x = 0;
      playerStateRef.current.z = 13.4;
      playerStateRef.current.y = getFloorHeightAt(0, 13.4);
      playerStateRef.current.facingYaw = 0;
    }
    setHoveredInfo(null);
    setViewMode('roam');
    setRecenterTick((t) => t + 1);
  }, [viewMode, selectedSeat]);

  const handleTogglePerspective = useCallback(() => {
    setPerspective((p) => (p === 'fpp' ? 'tpp' : 'fpp'));
  }, []);

  const handleToggleAvatarGender = useCallback(() => {
    setAvatarGender((g) => (g === 'female' ? 'male' : 'female'));
  }, []);

  const handleHoverSeat = useCallback((seat, x = 0, y = 0) => {
    if (!seat) {
      setHoveredInfo(null);
      return;
    }
    setHoveredInfo({ seat, x, y });
  }, []);

  const handleCycleQuality = useCallback(() => {
    setQuality((prev) => {
      const idx = QUALITY_CYCLE.indexOf(prev);
      return QUALITY_CYCLE[(idx + 1) % QUALITY_CYCLE.length];
    });
  }, []);

  const handleRequestPointerLock = useCallback(() => {
    const dom = canvasElementRef.current;
    if (!dom) return;
    if (document.pointerLockElement === dom) {
      document.exitPointerLock?.();
    } else {
      dom.requestPointerLock?.();
    }
  }, []);

  // Desktop keyboard shortcuts: Space play/pause, V FPP/TPP, E sit/stand, R roam, C recenter, M mute
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.code === 'Space') {
        e.preventDefault();
        stream.togglePlay();
      } else if (e.key === 'v' || e.key === 'V') {
        handleTogglePerspective();
      } else if (e.key === 'r' || e.key === 'R') {
        handleEnterRoam();
      } else if (e.key === 'e' || e.key === 'E') {
        if (viewMode === 'roam') {
          handleSelectSeat(nearbySeat || selectedSeat || DEFAULT_SEAT);
        } else if (viewMode === 'watch') {
          handleEnterRoam();
        }
      } else if (e.key === 'c' || e.key === 'C') {
        setRecenterTick((t) => t + 1);
      } else if (e.key === 'm' || e.key === 'M') {
        stream.toggleMute();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stream, viewMode, nearbySeat, selectedSeat, handleTogglePerspective, handleEnterRoam, handleSelectSeat]);

  return (
    <div className="app-shell">
      <TheatreScene
        videoRef={stream.videoRef}
        iframeRef={stream.iframeRef}
        embedInfo={stream.embedInfo}
        sourceKey={stream.sourceKey}
        hasVideoFrame={stream.hasVideoFrame}
        isPlaying={stream.isPlaying}
        streamTitle={stream.streamTitle}
        selectedSeat={selectedSeat}
        hoveredSeat={hoveredInfo?.seat || null}
        onHoverSeat={handleHoverSeat}
        onSelectSeat={handleSelectSeat}
        viewMode={viewMode}
        perspective={perspective}
        avatarGender={avatarGender}
        houseLightsOn={houseLightsOn}
        quality={quality}
        recenterTick={recenterTick}
        playerStateRef={playerStateRef}
        joystickRef={joystickRef}
        onNearbySeatChange={setNearbySeat}
        onPointerLockChange={setIsPointerLocked}
        onCanvasCreated={(dom) => {
          canvasElementRef.current = dom;
        }}
        onScreenClick={() => {
          if (viewMode === 'watch') stream.togglePlay();
        }}
      />

      {/* Subtle crosshair when FPS Mouse Look is locked */}
      {isPointerLocked && viewMode === 'roam' && <div className="fps-crosshair" />}

      <TheatreHUD
        viewMode={viewMode}
        perspective={perspective}
        onTogglePerspective={handleTogglePerspective}
        avatarGender={avatarGender}
        onToggleAvatarGender={handleToggleAvatarGender}
        selectedSeat={selectedSeat}
        nearbySeat={nearbySeat}
        onEnterSeatSelect={() => {
          if (document.pointerLockElement) document.exitPointerLock?.();
          setViewMode('select');
          setLightsOverride(null);
        }}
        onEnterRoam={handleEnterRoam}
        onSelectSeat={handleSelectSeat}
        onOpenSeatMap={() => setSeatMapOpen(true)}
        onRecenter={() => setRecenterTick((t) => t + 1)}
        houseLightsOn={houseLightsOn}
        onToggleLights={() => setLightsOverride((prev) => (prev === null ? !houseLightsOn : !prev))}
        quality={quality}
        onCycleQuality={handleCycleQuality}
        joystickRef={joystickRef}
        isPointerLocked={isPointerLocked}
        onRequestPointerLock={handleRequestPointerLock}
        stream={stream}
      />

      {hoveredInfo && viewMode !== 'watch' && (
        <div
          className="seat-tooltip glass-panel"
          style={{ left: hoveredInfo.x, top: hoveredInfo.y }}
        >
          Row {hoveredInfo.seat.row} • {hoveredInfo.seat.isRecliner ? 'Recliner' : 'Seat'}{' '}
          {hoveredInfo.seat.number} ({hoveredInfo.seat.note})
        </div>
      )}

      <SeatMapModal
        isOpen={seatMapOpen}
        onClose={() => setSeatMapOpen(false)}
        selectedSeat={selectedSeat}
        onSelectSeat={handleSelectSeat}
      />
    </div>
  );
}
