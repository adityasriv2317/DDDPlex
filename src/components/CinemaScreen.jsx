import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { SCREEN_CENTER } from '../data/seats';

const SCREEN_WIDTH = 15.6;
const SCREEN_HEIGHT = 6.8;

function createCurvedScreenGeometry(width, height, segX = 36, curvature = 0.016, zOffset = 0) {
  const geo = new THREE.PlaneGeometry(width, height, segX, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = x * x * curvature + zOffset;
    pos.setZ(i, z);
  }
  geo.computeVertexNormals();
  return geo;
}

export function CinemaScreen({
  videoRef,
  iframeRef,
  embedInfo,
  sourceKey,
  hasVideoFrame,
  isPlaying,
  streamTitle,
  quality,
  viewMode,
  onScreenClick,
}) {
  const screenGeo = useMemo(() => createCurvedScreenGeometry(SCREEN_WIDTH, SCREEN_HEIGHT, 36, 0.016, 0), []);
  const frameGeo = useMemo(
    () => createCurvedScreenGeometry(SCREEN_WIDTH + 0.65, SCREEN_HEIGHT + 0.6, 36, 0.016, -0.09),
    []
  );

  const bounceLightRef = useRef(null);
  const samplerRef = useRef({
    canvas: null,
    ctx: null,
    lastSample: 0,
    targetColor: new THREE.Color('#38bdf8'),
    corsBlocked: false,
  });

  // Standby / Title Slate canvas texture when video hasn't rendered a frame yet
  const standby = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 448;
    const ctx = canvas.getContext('2d');
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return { canvas, ctx, texture };
  }, []);

  useEffect(() => {
    const { canvas, ctx, texture } = standby;
    const grad = ctx.createRadialGradient(512, 224, 30, 512, 224, 540);
    grad.addColorStop(0, '#1e293b');
    grad.addColorStop(0.55, '#0f172a');
    grad.addColorStop(1, '#020617');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = 'rgba(248, 250, 252, 0.14)';
    ctx.lineWidth = 3;
    ctx.strokeRect(28, 24, canvas.width - 56, canvas.height - 48);

    ctx.fillStyle = '#e11d48';
    ctx.font = '700 24px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DDD PLEX VIRTUAL CINEMA', 512, 158);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 40px Inter, system-ui, sans-serif';
    const label = streamTitle ? streamTitle.slice(0, 42) : 'Ready for Screening';
    ctx.fillText(label, 512, 225);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 21px Inter, system-ui, sans-serif';
    ctx.fillText('Paste a YouTube link, .mp4 / .m3u8 stream, or choose a Local Video', 512, 286);

    texture.needsUpdate = true;
  }, [standby, streamTitle]);

  // Refresh VideoTexture cleanly on each new source so local videos resize cleanly
  const videoTexture = useMemo(() => {
    if (!videoRef.current || embedInfo) return null;
    const tex = new THREE.VideoTexture(videoRef.current);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    return tex;
  }, [videoRef, embedInfo, sourceKey]);

  useEffect(() => {
    samplerRef.current.corsBlocked = false;
  }, [streamTitle, sourceKey]);

  useEffect(() => {
    return () => {
      if (videoTexture) videoTexture.dispose();
    };
  }, [videoTexture]);

  useEffect(() => {
    return () => {
      screenGeo.dispose();
      frameGeo.dispose();
      standby.texture.dispose();
    };
  }, [screenGeo, frameGeo, standby]);

  useFrame((state, delta) => {
    const video = videoRef.current;
    if (videoTexture && hasVideoFrame && video && video.readyState >= 2) {
      videoTexture.needsUpdate = true;
    }

    if (quality === 'eco' || !bounceLightRef.current) return;

    const sampler = samplerRef.current;
    const now = state.clock.elapsedTime;
    if (embedInfo) {
      sampler.targetColor.set('#60a5fa');
    } else if (
      hasVideoFrame &&
      isPlaying &&
      video &&
      video.readyState >= 2 &&
      !sampler.corsBlocked
    ) {
      if (now - sampler.lastSample > 0.14) {
        sampler.lastSample = now;
        try {
          if (!sampler.canvas) {
            sampler.canvas = document.createElement('canvas');
            sampler.canvas.width = 8;
            sampler.canvas.height = 4;
            sampler.ctx = sampler.canvas.getContext('2d', { willReadFrequently: true });
          }
          sampler.ctx.drawImage(video, 0, 0, 8, 4);
          const pixels = sampler.ctx.getImageData(0, 0, 8, 4).data;
          let r = 0;
          let g = 0;
          let b = 0;
          const count = pixels.length / 4;
          for (let i = 0; i < pixels.length; i += 4) {
            r += pixels[i];
            g += pixels[i + 1];
            b += pixels[i + 2];
          }
          sampler.targetColor.setRGB(
            Math.max(0.18, r / (count * 255)),
            Math.max(0.18, g / (count * 255)),
            Math.max(0.22, b / (count * 255))
          );
        } catch {
          sampler.corsBlocked = true;
          sampler.targetColor.set('#7dd3fc');
        }
      }
    } else if (!isPlaying) {
      sampler.targetColor.set('#64748b');
    }

    bounceLightRef.current.color.lerp(sampler.targetColor, Math.min(1, delta * 4));
    const targetIntensity = isPlaying ? 28 : 11;
    bounceLightRef.current.intensity = THREE.MathUtils.lerp(
      bounceLightRef.current.intensity,
      targetIntensity,
      Math.min(1, delta * 5)
    );
  });

  const activeMap = !embedInfo && hasVideoFrame && videoTexture ? videoTexture : standby.texture;

  return (
    <group position={SCREEN_CENTER}>
      {/* Matte black masking bezel */}
      <mesh geometry={frameGeo}>
        <meshStandardMaterial color="#050507" roughness={0.9} metalness={0.1} />
      </mesh>

      {/* Main illuminated cinema screen */}
      <mesh
        geometry={screenGeo}
        onClick={(e) => {
          e.stopPropagation();
          if (!embedInfo && onScreenClick) onScreenClick();
        }}
      >
        <meshBasicMaterial map={activeMap} toneMapped={false} color={embedInfo ? '#030306' : '#ffffff'} />
      </mesh>

      {/* 3D CSS3D YouTube / Vimeo cinema screen projection */}
      {embedInfo && (
        <Html
          transform
          distanceFactor={5}
          zIndexRange={[1, 5]}
          position={[0, 0, 0.14]}
          pointerEvents={viewMode === 'watch' ? 'auto' : 'none'}
        >
          <div
            style={{
              width: '1248px',
              height: '544px',
              background: '#000',
              overflow: 'hidden',
              borderRadius: '4px',
              boxShadow: '0 0 40px rgba(0,0,0,0.9)',
            }}
          >
            <iframe
              key={embedInfo.embedUrl}
              ref={iframeRef}
              src={embedInfo.embedUrl}
              title={streamTitle || 'DDD Plex Cinema Screen'}
              style={{ width: '100%', height: '100%', border: 'none', display: 'block' }}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          </div>
        </Html>
      )}

      {/* Dynamic screen bounce light illuminating front seats and curtains */}
      <pointLight
        ref={bounceLightRef}
        position={[0, 0, 3.8]}
        intensity={14}
        distance={24}
        decay={1.4}
        color="#93c5fd"
      />
    </group>
  );
}
