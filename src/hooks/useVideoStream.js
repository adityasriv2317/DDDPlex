import { useCallback, useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';

export const PLACEHOLDER_STREAM_URL =
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4';

export const SAMPLE_STREAMS = [
  {
    id: 'bbb',
    title: 'Big Buck Bunny',
    tag: 'MP4',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
  },
  {
    id: 'sintel',
    title: 'Sintel',
    tag: 'MP4',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
  },
  {
    id: 'tos',
    title: 'Tears of Steel',
    tag: 'MP4',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
  },
  {
    id: 'mux',
    title: 'Mux Live Demo',
    tag: 'HLS',
    url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
  },
];

function parseStartSeconds(t) {
  if (!t) return 0;
  if (/^\d+$/.test(t)) return Number(t);
  let total = 0;
  const h = t.match(/(\d+)h/i);
  const m = t.match(/(\d+)m/i);
  const s = t.match(/(\d+)s/i);
  if (h) total += Number(h[1]) * 3600;
  if (m) total += Number(m[1]) * 60;
  if (s) total += Number(s[1]);
  return total;
}

export function parseEmbedStream(rawUrl) {
  try {
    const u = new URL(rawUrl);
    const host = u.hostname.replace(/^www\./, '').toLowerCase();

    // YouTube variants: youtube.com/watch?v=, youtu.be/, /shorts/, /live/, /embed/
    if (host === 'youtu.be') {
      const id = u.pathname.split('/').filter(Boolean)[0];
      if (id) {
        const start = parseStartSeconds(u.searchParams.get('t'));
        const startPart = start > 0 ? `&start=${start}` : '';
        return {
          provider: 'youtube',
          title: `YouTube (${id})`,
          embedUrl: `https://www.youtube.com/embed/${encodeURIComponent(
            id
          )}?autoplay=1&playsinline=1&rel=0&modestbranding=1&enablejsapi=1${startPart}`,
        };
      }
    }

    if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'music.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      let id = u.searchParams.get('v');
      if (!id) {
        const parts = u.pathname.split('/').filter(Boolean);
        if (['embed', 'shorts', 'live', 'v'].includes(parts[0]) && parts[1]) {
          id = parts[1];
        }
      }
      if (id) {
        const start = parseStartSeconds(u.searchParams.get('t') || u.searchParams.get('start'));
        const startPart = start > 0 ? `&start=${start}` : '';
        return {
          provider: 'youtube',
          title: `YouTube (${id})`,
          embedUrl: `https://www.youtube.com/embed/${encodeURIComponent(
            id
          )}?autoplay=1&playsinline=1&rel=0&modestbranding=1&enablejsapi=1${startPart}`,
        };
      }
    }

    // Vimeo
    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const parts = u.pathname.split('/').filter(Boolean);
      const id = parts.find((p) => /^\d+$/.test(p));
      if (id) {
        return {
          provider: 'vimeo',
          title: `Vimeo (${id})`,
          embedUrl: `https://player.vimeo.com/video/${id}?autoplay=1&playsinline=1`,
        };
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function useVideoStream() {
  const videoRef = useRef(null);
  const iframeRef = useRef(null);
  const hlsRef = useRef(null);
  const objectUrlRef = useRef(null);
  const pendingAutoPlayRef = useRef(false);

  if (!videoRef.current && typeof document !== 'undefined') {
    const video = document.createElement('video');
    video.crossOrigin = 'anonymous';
    video.playsInline = true;
    video.setAttribute('playsinline', '');
    video.setAttribute('webkit-playsinline', '');
    video.preload = 'auto';
    video.loop = false;
    video.volume = 0.85;
    videoRef.current = video;
  }

  const [streamUrl, setStreamUrl] = useState(PLACEHOLDER_STREAM_URL);
  const [embedInfo, setEmbedInfo] = useState(null); // { provider, title, embedUrl } | null
  const [streamTitle, setStreamTitle] = useState('Big Buck Bunny (Sample)');
  const [sourceKey, setSourceKey] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolumeState] = useState(0.85);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [hasVideoFrame, setHasVideoFrame] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const cleanupSource = useCallback((keepBlobUrl = null) => {
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }
    if (objectUrlRef.current && objectUrlRef.current !== keepBlobUrl) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }, []);

  const attemptVideoPlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // Mobile browsers often block unmuted play after file picker or async load; retry muted
        if (!video.muted) {
          video.muted = true;
          setIsMuted(true);
          video.play().catch(() => {
            setIsPlaying(false);
          });
        } else {
          setIsPlaying(false);
        }
      });
    }
  }, []);

  const loadStream = useCallback(
    (rawUrl, { autoPlay = true, title = '' } = {}) => {
      const video = videoRef.current;
      if (!video) return;

      const trimmed = (rawUrl || '').trim();
      if (!trimmed) {
        setErrorMsg('Please paste a YouTube link, direct video URL (.mp4 / .m3u8), or local file.');
        return;
      }

      const isBlob = trimmed.startsWith('blob:');
      const normalizedUrl =
        isBlob || /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

      setErrorMsg('');
      setStreamUrl(normalizedUrl);
      setSourceKey((k) => k + 1);

      // Check YouTube / Vimeo first
      const embed = !isBlob ? parseEmbedStream(normalizedUrl) : null;
      if (embed) {
        cleanupSource();
        pendingAutoPlayRef.current = false;
        video.pause();
        video.removeAttribute('src');
        video.load();
        setHasVideoFrame(false);
        setIsBuffering(false);
        setCurrentTime(0);
        setDuration(0);
        setEmbedInfo(embed);
        setStreamTitle(title || embed.title);
        setIsPlaying(true);
        return;
      }

      // Direct video / HLS / local blob
      setEmbedInfo(null);
      setIsBuffering(true);
      setHasVideoFrame(false);
      setCurrentTime(0);
      setDuration(0);
      pendingAutoPlayRef.current = autoPlay;
      cleanupSource(isBlob ? normalizedUrl : null);

      if (title) {
        setStreamTitle(title);
      } else {
        try {
          const parsed = new URL(normalizedUrl);
          const file = parsed.pathname.split('/').filter(Boolean).pop() || parsed.hostname;
          setStreamTitle(decodeURIComponent(file));
        } catch {
          setStreamTitle('Custom Stream');
        }
      }

      // Local blob URLs are same-origin; removing crossOrigin avoids Safari/Chromium blob issues
      if (isBlob) {
        video.removeAttribute('crossorigin');
      } else {
        video.crossOrigin = 'anonymous';
      }

      const isHls = !isBlob && /\.m3u8(\?|$)/i.test(normalizedUrl);

      if (isHls && Hls.isSupported()) {
        const hls = new Hls({
          enableWorker: true,
          lowLatencyMode: true,
          xhrSetup: (xhr) => {
            xhr.withCredentials = false;
          },
        });
        hlsRef.current = hls;
        hls.loadSource(normalizedUrl);
        hls.attachMedia(video);
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          setIsBuffering(false);
          if (pendingAutoPlayRef.current) {
            attemptVideoPlay();
          }
        });
        hls.on(Hls.Events.ERROR, (_, data) => {
          if (data.fatal) {
            setIsBuffering(false);
            setIsPlaying(false);
            setErrorMsg(
              'Unable to load this HLS stream. Verify the .m3u8 URL is active and allows CORS.'
            );
          }
        });
      } else {
        video.src = normalizedUrl;
        video.load();
        if (autoPlay) {
          attemptVideoPlay();
        }
      }
    },
    [attemptVideoPlay, cleanupSource]
  );

  const loadLocalFile = useCallback(
    (file) => {
      if (!file) return;
      cleanupSource();
      const blobUrl = URL.createObjectURL(file);
      objectUrlRef.current = blobUrl;
      loadStream(blobUrl, { autoPlay: true, title: file.name });
    },
    [cleanupSource, loadStream]
  );

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const onPlay = () => {
      setIsPlaying(true);
      setIsBuffering(false);
    };
    const onPlaying = () => {
      setIsPlaying(true);
      setIsBuffering(false);
      setHasVideoFrame(true);
    };
    const onPause = () => setIsPlaying(false);
    const onWaiting = () => setIsBuffering(true);
    const onCanPlay = () => {
      setIsBuffering(false);
      setHasVideoFrame(true);
      if (pendingAutoPlayRef.current && video.paused) {
        pendingAutoPlayRef.current = false;
        attemptVideoPlay();
      }
    };
    const onLoadedData = () => {
      setHasVideoFrame(true);
      setIsBuffering(false);
    };
    const onTimeUpdate = () => {
      setCurrentTime(video.currentTime || 0);
      if (video.readyState >= 2) setHasVideoFrame(true);
    };
    const onDurationChange = () => {
      if (Number.isFinite(video.duration)) {
        setDuration(video.duration);
      }
    };
    const onEnded = () => setIsPlaying(false);
    const onError = () => {
      // Ignore error fired when clearing src for YouTube embed mode
      if (!video.getAttribute('src') && !hlsRef.current) return;
      setIsBuffering(false);
      setIsPlaying(false);
      pendingAutoPlayRef.current = false;
      setErrorMsg(
        'Could not decode this video format or stream. Try MP4/WebM (H.264/VP9), an HLS .m3u8 stream, or a YouTube link.'
      );
    };

    video.addEventListener('play', onPlay);
    video.addEventListener('playing', onPlaying);
    video.addEventListener('pause', onPause);
    video.addEventListener('waiting', onWaiting);
    video.addEventListener('canplay', onCanPlay);
    video.addEventListener('loadeddata', onLoadedData);
    video.addEventListener('timeupdate', onTimeUpdate);
    video.addEventListener('durationchange', onDurationChange);
    video.addEventListener('ended', onEnded);
    video.addEventListener('error', onError);

    loadStream(PLACEHOLDER_STREAM_URL, {
      autoPlay: false,
      title: 'Big Buck Bunny (Sample)',
    });

    return () => {
      video.removeEventListener('play', onPlay);
      video.removeEventListener('playing', onPlaying);
      video.removeEventListener('pause', onPause);
      video.removeEventListener('waiting', onWaiting);
      video.removeEventListener('canplay', onCanPlay);
      video.removeEventListener('loadeddata', onLoadedData);
      video.removeEventListener('timeupdate', onTimeUpdate);
      video.removeEventListener('durationchange', onDurationChange);
      video.removeEventListener('ended', onEnded);
      video.removeEventListener('error', onError);
      cleanupSource();
    };
  }, [attemptVideoPlay, cleanupSource, loadStream]);

  const sendYouTubeCmd = useCallback((func, args = []) => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage(JSON.stringify({ event: 'command', func, args }), '*');
  }, []);

  const togglePlay = useCallback(() => {
    if (embedInfo?.provider === 'youtube') {
      if (isPlaying) {
        sendYouTubeCmd('pauseVideo');
        setIsPlaying(false);
      } else {
        sendYouTubeCmd('playVideo');
        setIsPlaying(true);
      }
      return;
    }

    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      setErrorMsg('');
      attemptVideoPlay();
    } else {
      pendingAutoPlayRef.current = false;
      video.pause();
    }
  }, [embedInfo, isPlaying, sendYouTubeCmd, attemptVideoPlay]);

  const play = useCallback(() => {
    if (embedInfo?.provider === 'youtube') {
      sendYouTubeCmd('playVideo');
      setIsPlaying(true);
      return;
    }
    const video = videoRef.current;
    if (!video || !video.paused) return;
    attemptVideoPlay();
  }, [embedInfo, sendYouTubeCmd, attemptVideoPlay]);

  const seek = useCallback((nextTime) => {
    const video = videoRef.current;
    if (!video || !Number.isFinite(nextTime)) return;
    video.currentTime = Math.max(0, Math.min(nextTime, video.duration || nextTime));
    setCurrentTime(video.currentTime);
  }, []);

  const toggleMute = useCallback(() => {
    if (embedInfo?.provider === 'youtube') {
      if (isMuted) {
        sendYouTubeCmd('unMute');
        setIsMuted(false);
      } else {
        sendYouTubeCmd('mute');
        setIsMuted(true);
      }
      return;
    }

    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setIsMuted(video.muted);
  }, [embedInfo, isMuted, sendYouTubeCmd]);

  const setVolume = useCallback(
    (nextVol) => {
      const clamped = Math.max(0, Math.min(1, nextVol));
      setVolumeState(clamped);

      if (embedInfo?.provider === 'youtube') {
        sendYouTubeCmd('setVolume', [Math.round(clamped * 100)]);
        if (clamped > 0 && isMuted) {
          sendYouTubeCmd('unMute');
          setIsMuted(false);
        }
        return;
      }

      const video = videoRef.current;
      if (!video) return;
      video.volume = clamped;
      if (clamped > 0 && video.muted) {
        video.muted = false;
        setIsMuted(false);
      }
    },
    [embedInfo, isMuted, sendYouTubeCmd]
  );

  return {
    videoRef,
    iframeRef,
    embedInfo,
    sourceKey,
    streamUrl,
    streamTitle,
    isPlaying,
    isBuffering,
    isMuted,
    volume,
    currentTime,
    duration,
    hasVideoFrame,
    errorMsg,
    clearError: () => setErrorMsg(''),
    loadStream,
    loadLocalFile,
    togglePlay,
    play,
    seek,
    toggleMute,
    setVolume,
  };
}
