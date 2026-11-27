import React, { useEffect, useRef, useState } from 'react';
import {
  Armchair,
  Compass,
  Eye,
  EyeOff,
  Film,
  FolderOpen,
  Footprints,
  Gamepad2,
  Grid,
  Lightbulb,
  Link2,
  Maximize,
  Minimize,
  MousePointer,
  Pause,
  Play,
  SlidersHorizontal,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { PLACEHOLDER_STREAM_URL, SAMPLE_STREAMS } from '../hooks/useVideoStream';
import { DEFAULT_SEAT } from '../data/seats';
import { MobileJoystick } from './MobileJoystick';

function formatTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const total = Math.floor(sec);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

export function TheatreHUD({
  viewMode,
  perspective,
  onTogglePerspective,
  avatarGender,
  onToggleAvatarGender,
  selectedSeat,
  nearbySeat,
  onEnterSeatSelect,
  onEnterRoam,
  onSelectSeat,
  onOpenSeatMap,
  onRecenter,
  houseLightsOn,
  onToggleLights,
  quality,
  onCycleQuality,
  joystickRef,
  isPointerLocked,
  onRequestPointerLock,
  stream,
}) {
  const [urlPanelOpen, setUrlPanelOpen] = useState(true);
  const [urlDraft, setUrlDraft] = useState('');
  const [hudHidden, setHudHidden] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showJoystick, setShowJoystick] = useState(() => {
    if (typeof window === 'undefined') return false;
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth < 900;
  });
  const fileInputRef = useRef(null);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleLoadSubmit = (e) => {
    e.preventDefault();
    const targetUrl = urlDraft.trim() || PLACEHOLDER_STREAM_URL;
    stream.loadStream(targetUrl, { autoPlay: true });
    if (viewMode === 'select') {
      onSelectSeat(selectedSeat || DEFAULT_SEAT);
    }
    setUrlPanelOpen(false);
  };

  const handlePresetClick = (preset) => {
    setUrlDraft(preset.url);
    stream.loadStream(preset.url, { autoPlay: true, title: preset.title });
    if (viewMode === 'select') {
      onSelectSeat(selectedSeat || DEFAULT_SEAT);
    }
    setUrlPanelOpen(false);
  };

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  if (hudHidden) {
    return (
      <div className="hud-restore-pill">
        <button
          type="button"
          className="btn glass-panel"
          onClick={() => setHudHidden(false)}
          title="Show Controls"
        >
          <Eye size={15} />
          <span>Controls</span>
        </button>
      </div>
    );
  }

  const isEmbed = Boolean(stream.embedInfo);

  return (
    <div className="hud-layer">
      {/* Top Bar */}
      <div className="top-bar">
        <div className="brand-group hud-interactive">
          <div className="brand-pill glass-panel">
            <span className="brand-dot" />
            <span className="brand-title">DDD PLEX</span>
            <span className="brand-sub">
              {viewMode === 'watch' && selectedSeat
                ? `Row ${selectedSeat.row} • ${selectedSeat.isRecliner ? 'Recliner' : 'Seat'} ${
                    selectedSeat.number
                  } (${perspective.toUpperCase()})`
                : viewMode === 'roam'
                ? `Free Roam (${perspective.toUpperCase()})`
                : 'Select a Seat or Walk Around'}
            </span>
          </div>

          <div className="now-playing-pill glass-panel" title={stream.streamTitle}>
            <span className={`np-badge ${stream.isPlaying ? 'np-live' : ''}`}>
              {stream.isPlaying ? 'NOW PLAYING' : 'READY'}
            </span>
            <span className="np-title">{stream.streamTitle || 'DDD Plex Screening'}</span>
          </div>
        </div>

        <div className="top-actions hud-interactive">
          <button
            type="button"
            className={`btn glass-panel ${urlPanelOpen ? 'btn-active' : ''}`}
            onClick={() => setUrlPanelOpen((v) => !v)}
          >
            <Link2 size={15} />
            <span>Stream URL</span>
          </button>

          <button type="button" className="btn glass-panel" onClick={onOpenSeatMap}>
            <Grid size={15} />
            <span>Seat Map</span>
          </button>

          <button
            type="button"
            className={`btn glass-panel ${avatarGender === 'female' ? 'btn-active' : ''}`}
            onClick={onToggleAvatarGender}
            title="Switch between Girl (Kitty Band) and Guy 3D Avatar"
          >
            <User size={15} />
            <span>{avatarGender === 'female' ? 'Girl' : 'Guy'}</span>
          </button>

          {viewMode !== 'select' && (
            <button
              type="button"
              className={`btn glass-panel ${perspective === 'tpp' ? 'btn-active' : ''}`}
              onClick={onTogglePerspective}
              title="Switch between Third-Person (TPP) and First-Person (FPP) view (Key: V)"
            >
              <Eye size={15} />
              <span>{perspective === 'fpp' ? 'FPP' : 'TPP'}</span>
            </button>
          )}

          {viewMode !== 'roam' ? (
            <button
              type="button"
              className="btn glass-panel"
              onClick={onEnterRoam}
              title="Walk around DDD Plex with WASD + Mouse or Phone Joystick (Key: R)"
            >
              <Footprints size={15} />
              <span>Walk</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onSelectSeat(nearbySeat || selectedSeat || DEFAULT_SEAT)}
                title="Sit in nearest or selected seat (Key: E)"
              >
                <Armchair size={15} />
                <span>{nearbySeat ? `Sit ${nearbySeat.id}` : `Sit ${selectedSeat?.id || 'D5'}`}</span>
              </button>

              <button
                type="button"
                className="btn glass-panel"
                onClick={onEnterSeatSelect}
                title="Switch to overhead seat picker"
              >
                <Eye size={15} />
                <span>Overview</span>
              </button>

              <button
                type="button"
                className={`btn btn-icon glass-panel ${showJoystick ? 'btn-active' : ''}`}
                onClick={() => setShowJoystick((v) => !v)}
                title="Toggle On-Screen Phone Joystick"
                aria-label="Toggle Joystick"
              >
                <Gamepad2 size={15} />
              </button>

              <button
                type="button"
                className={`btn glass-panel desktop-only-btn ${isPointerLocked ? 'btn-active' : ''}`}
                onClick={onRequestPointerLock}
                title="Lock mouse for FPS look (Esc to unlock)"
              >
                <MousePointer size={14} />
                <span>{isPointerLocked ? 'Mouse Locked' : 'Mouse Look'}</span>
              </button>
            </>
          )}

          {viewMode === 'watch' && (
            <button type="button" className="btn glass-panel" onClick={onEnterSeatSelect}>
              <Armchair size={15} />
              <span>Seats</span>
            </button>
          )}

          {viewMode === 'select' && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onSelectSeat(selectedSeat || DEFAULT_SEAT)}
            >
              <Armchair size={15} />
              <span>Sit {selectedSeat ? selectedSeat.id : DEFAULT_SEAT.id}</span>
            </button>
          )}

          <button
            type="button"
            className={`btn btn-icon glass-panel ${houseLightsOn ? 'btn-active' : ''}`}
            onClick={onToggleLights}
            title={houseLightsOn ? 'Dim House Lights' : 'Turn On House Lights'}
            aria-label="Toggle house lights"
          >
            <Lightbulb size={15} />
          </button>

          <button
            type="button"
            className="btn btn-icon glass-panel"
            onClick={() => setHudHidden(true)}
            title="Hide UI for Pure Cinema View"
            aria-label="Hide HUD"
          >
            <EyeOff size={15} />
          </button>
        </div>
      </div>

      {/* Center Stream URL Paste Card */}
      {urlPanelOpen && (
        <div className="stream-card glass-panel hud-interactive">
          <div className="stream-header">
            <span className="stream-title">
              <Film size={16} color="#f43f5e" />
              <span>Paste YouTube, Stream URL, or Pick Local Video</span>
            </span>
            <button
              type="button"
              className="url-clear-btn"
              onClick={() => setUrlPanelOpen(false)}
              aria-label="Close stream box"
            >
              <X size={16} />
            </button>
          </div>

          <form className="stream-form" onSubmit={handleLoadSubmit}>
            <div className="url-input-wrap">
              <Link2 size={15} className="url-input-icon" />
              <input
                type="text"
                inputMode="url"
                className="url-input"
                value={urlDraft}
                onChange={(e) => {
                  setUrlDraft(e.target.value);
                  if (stream.errorMsg) stream.clearError();
                }}
                placeholder={PLACEHOLDER_STREAM_URL}
                aria-label="Video stream URL"
              />
              {urlDraft && (
                <button
                  type="button"
                  className="url-clear-btn"
                  onClick={() => setUrlDraft('')}
                  aria-label="Clear URL"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <button type="submit" className="btn btn-primary">
              <Play size={14} />
              <span>Watch Stream</span>
            </button>

            <button
              type="button"
              className="btn"
              onClick={() => fileInputRef.current?.click()}
              title="Play a local video file from your device"
            >
              <FolderOpen size={14} />
              <span>Local Video</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="video/*,.mp4,.webm,.mov,.m4v,.mkv"
              style={{ display: 'none' }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  stream.loadLocalFile(file);
                  if (viewMode === 'select') onSelectSeat(selectedSeat || DEFAULT_SEAT);
                  setUrlPanelOpen(false);
                }
                e.target.value = '';
              }}
            />
          </form>

          <div className="preset-row">
            <span className="preset-label">Quick streams:</span>
            {SAMPLE_STREAMS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className={`chip ${stream.streamUrl === preset.url ? 'chip-active' : ''}`}
                onClick={() => handlePresetClick(preset)}
              >
                {preset.title} ({preset.tag})
              </button>
            ))}
          </div>

          {stream.errorMsg ? (
            <div className="stream-error">{stream.errorMsg}</div>
          ) : (
            <div className="stream-hint">
              Supports <strong>YouTube / Vimeo links</strong>, direct <strong>.mp4</strong> /{' '}
              <strong>.webm</strong> / <strong>.m3u8 (HLS)</strong> streams, and{' '}
              <strong>Local Video</strong> files on desktop &amp; phone.
            </div>
          )}
        </div>
      )}

      {/* Virtual Phone Joystick in Roam Mode */}
      {viewMode === 'roam' && showJoystick && (
        <div className="joystick-dock hud-interactive">
          <MobileJoystick joystickRef={joystickRef} />
        </div>
      )}

      {/* Nearby Seat Floating Sit Prompt when walking */}
      {viewMode === 'roam' && nearbySeat && (
        <div className="nearby-seat-prompt hud-interactive">
          <button
            type="button"
            className="btn btn-primary glass-panel"
            onClick={() => onSelectSeat(nearbySeat)}
          >
            <Armchair size={15} />
            <span>
              Sit in {nearbySeat.row}
              {nearbySeat.number} ({nearbySeat.isRecliner ? 'Recliner' : nearbySeat.note}) — Key E
            </span>
          </button>
        </div>
      )}

      {/* Bottom Dock */}
      <div className="bottom-dock">
        {viewMode === 'select' ? (
          <div className="seat-banner glass-panel hud-interactive">
            <Armchair size={15} color="#38bdf8" />
            <span>
              Welcome to DDD Plex • Tap any seat or Rows F–H Recliners, or Walk around!
            </span>
          </div>
        ) : (
          <div className="player-bar glass-panel hud-interactive">
            {!isEmbed && (
              <div className="scrubber-row">
                <span className="time-text">{formatTime(stream.currentTime)}</span>
                <input
                  type="range"
                  className="scrubber"
                  min={0}
                  max={stream.duration > 0 ? stream.duration : 100}
                  step={0.5}
                  value={stream.duration > 0 ? stream.currentTime : 0}
                  onChange={(e) => stream.seek(Number(e.target.value))}
                  disabled={!stream.duration}
                  aria-label="Seek video"
                />
                <span className="time-text" style={{ textAlign: 'right' }}>
                  {stream.duration > 0 ? formatTime(stream.duration) : 'LIVE'}
                </span>
              </div>
            )}

            <div className="controls-row">
              <div className="controls-group">
                <button type="button" className="btn btn-primary" onClick={stream.togglePlay}>
                  {stream.isPlaying ? <Pause size={15} /> : <Play size={15} />}
                  <span>
                    {stream.isBuffering ? 'Loading...' : stream.isPlaying ? 'Pause' : 'Play'}
                  </span>
                </button>

                <button
                  type="button"
                  className="btn btn-icon"
                  onClick={stream.toggleMute}
                  aria-label={stream.isMuted ? 'Unmute' : 'Mute'}
                >
                  {stream.isMuted || stream.volume === 0 ? (
                    <VolumeX size={15} />
                  ) : (
                    <Volume2 size={15} />
                  )}
                </button>

                <input
                  type="range"
                  className="volume-slider"
                  min={0}
                  max={1}
                  step={0.05}
                  value={stream.isMuted ? 0 : stream.volume}
                  onChange={(e) => stream.setVolume(Number(e.target.value))}
                  aria-label="Volume"
                />

                {isEmbed && (
                  <span className="roam-hint-text" style={{ marginLeft: 4 }}>
                    YouTube Screen Active
                  </span>
                )}
              </div>

              <div className="controls-group">
                {viewMode === 'roam' && (
                  <span className="roam-hint-text">
                    WASD / Joystick to walk • Drag / Mouse to look
                  </span>
                )}

                <button
                  type="button"
                  className="btn"
                  onClick={onRecenter}
                  title="Center view on screen (Key: C)"
                >
                  <Compass size={14} />
                  <span>Center</span>
                </button>

                <button
                  type="button"
                  className="btn"
                  onClick={onCycleQuality}
                  title="Switch graphics quality for phone or desktop"
                >
                  <SlidersHorizontal size={14} />
                  <span>
                    {quality === 'auto' ? 'Auto' : quality === 'eco' ? 'Eco' : 'Ultra'}
                  </span>
                </button>

                <button
                  type="button"
                  className="btn btn-icon"
                  onClick={handleToggleFullscreen}
                  title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
                  aria-label="Toggle fullscreen"
                >
                  {isFullscreen ? <Minimize size={15} /> : <Maximize size={15} />}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
