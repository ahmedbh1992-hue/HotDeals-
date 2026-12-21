import { useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { getText } from '../data/translations';
import { useResolvedCoverUrl } from '../hooks/useResolvedCoverUrl';
import { Language, Reel } from '../types';
import {
  extractYouTubeId,
  getReelCoverUrl,
  getYouTubeEmbedUrl,
  postYouTubeCommand,
} from '../utils/video';

const COVER_INTRO_MS = 2000;

interface ReelVideoPlayerProps {
  reel: Reel;
  lang: Language;
  isActive: boolean;
  muted: boolean;
  onToggleMute: () => void;
  showMuteControl?: boolean;
  hideOverlays?: boolean;
  className?: string;
}

export function ReelVideoPlayer({
  reel,
  lang,
  isActive,
  muted,
  onToggleMute,
  showMuteControl = true,
  hideOverlays = false,
  className = '',
}: ReelVideoPlayerProps) {
  const t = getText(lang);
  const videoRef = useRef<HTMLVideoElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const syncTimerRef = useRef<number | null>(null);
  const flashTimerRef = useRef<number | null>(null);
  const introTimerRef = useRef<number | null>(null);
  const latestMutedRef = useRef(muted);
  const latestIsActiveRef = useRef(isActive);
  const latestIsPlayingRef = useRef(true);

  const [isPlaying, setIsPlaying] = useState(true);
  const [videoFailed, setVideoFailed] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);
  const [isBuffering, setIsBuffering] = useState(true);
  const [progress, setProgress] = useState(0);
  const [showCenterFlash, setShowCenterFlash] = useState(false);

  const youtubeId = extractYouTubeId(reel.videoUrl);
  const rawCoverUrl = getReelCoverUrl(reel);
  const coverUrl = useResolvedCoverUrl(rawCoverUrl);
  const [showIntroCover, setShowIntroCover] = useState(Boolean(rawCoverUrl));

  latestMutedRef.current = muted;
  latestIsActiveRef.current = isActive;
  latestIsPlayingRef.current = isPlaying;

  // Always start YouTube/Shorts embeds with autoplay=1&mute=1 so browsers never block background autoplay
  const embedSrc = useMemo(() => {
    if (!youtubeId) return null;
    return getYouTubeEmbedUrl(youtubeId, true);
  }, [youtubeId]);

  // Reset transient media state when switching to a different reel/source
  useEffect(() => {
    setVideoFailed(false);
    setPosterFailed(false);
    setIsBuffering(true);
    setProgress(0);
    setIsPlaying(true);
  }, [reel.id, reel.videoUrl, reel.posterUrl]);

  useEffect(() => {
    setPosterFailed(false);
  }, [coverUrl]);

  // Independent 2000ms cover intro overlay timer (never blocks or delays video mounting/playback)
  useEffect(() => {
    if (introTimerRef.current) {
      window.clearTimeout(introTimerRef.current);
      introTimerRef.current = null;
    }

    if (!isActive || !rawCoverUrl) {
      setShowIntroCover(Boolean(!isActive && rawCoverUrl));
      return;
    }

    setShowIntroCover(true);
    introTimerRef.current = window.setTimeout(() => {
      setShowIntroCover(false);
      introTimerRef.current = null;
    }, COVER_INTRO_MS);

    return () => {
      if (introTimerRef.current) {
        window.clearTimeout(introTimerRef.current);
        introTimerRef.current = null;
      }
    };
  }, [isActive, reel.id, reel.videoUrl, rawCoverUrl]);

  // Dismiss intro immediately if cover image fails to load
  useEffect(() => {
    if (!posterFailed) return;
    if (introTimerRef.current) {
      window.clearTimeout(introTimerRef.current);
      introTimerRef.current = null;
    }
    setShowIntroCover(false);
  }, [posterFailed]);

  const introOverlayVisible = Boolean(coverUrl && !posterFailed && showIntroCover);

  // Immediately load & play direct MP4 in the background (fallback to muted if browser blocks unmuted autoplay)
  useEffect(() => {
    if (youtubeId) return;
    const video = videoRef.current;
    if (!video || videoFailed) return;

    if (!isActive) {
      video.muted = true;
      video.pause();
      return;
    }

    if (!isPlaying) {
      video.pause();
      setIsBuffering(false);
      return;
    }

    video.muted = muted;
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        if (!latestIsActiveRef.current || !latestIsPlayingRef.current) return;
        // Retry muted so playback starts reliably behind the cover overlay
        video.muted = true;
        const retryPromise = video.play();
        if (retryPromise && typeof retryPromise.catch === 'function') {
          retryPromise.catch(() => {
            setIsBuffering(false);
          });
        }
      });
    }
  }, [youtubeId, isActive, isPlaying, muted, videoFailed]);

  // Listen for YouTube IFrame player state updates to track real buffering vs playing
  useEffect(() => {
    if (!youtubeId || !isActive) return;

    const onMessage = (event: MessageEvent) => {
      if (typeof event.origin !== 'string' || !event.origin.includes('youtube')) return;
      const iframe = iframeRef.current;
      if (!iframe || event.source !== iframe.contentWindow) return;

      let data: { event?: string; info?: { playerState?: number } } | null = null;
      try {
        data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
      } catch {
        return;
      }
      if (!data) return;

      const playerState = data.info?.playerState;
      // 1 = playing, 3 = buffering, 2 = paused, 0 = ended
      if (playerState === 1) {
        setIsBuffering(false);
        if (!latestMutedRef.current) {
          postYouTubeCommand(iframe, 'unMute');
        }
      } else if (playerState === 3) {
        setIsBuffering(true);
      } else if (playerState === 2 || playerState === 0) {
        setIsBuffering(false);
      }
    };

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [youtubeId, isActive, reel.id]);

  // Sync YouTube IFrame play/pause and mute commands via postMessage
  useEffect(() => {
    if (!youtubeId) return;
    const iframe = iframeRef.current;
    if (!iframe) return;

    if (!isActive) {
      postYouTubeCommand(iframe, 'mute');
      postYouTubeCommand(iframe, 'pauseVideo');
      return;
    }

    postYouTubeCommand(iframe, isPlaying ? 'playVideo' : 'pauseVideo');
    postYouTubeCommand(iframe, muted ? 'mute' : 'unMute');
  }, [youtubeId, isActive, isPlaying, muted]);

  // Guarantee YouTube iframe and timers are cleaned up on unmount or reel swap
  useEffect(() => {
    if (!youtubeId) return;
    const currentIframe = iframeRef.current;
    return () => {
      postYouTubeCommand(currentIframe, 'mute');
      postYouTubeCommand(currentIframe, 'pauseVideo');
    };
  }, [youtubeId, reel.id]);

  // Ambient progress simulation when using poster fallback on MP4 errors
  useEffect(() => {
    if (youtubeId || !videoFailed || !isActive || !isPlaying) return;
    const interval = window.setInterval(() => {
      setProgress((prev) => (prev >= 100 ? 0 : prev + 1.25));
    }, 200);
    return () => window.clearInterval(interval);
  }, [youtubeId, videoFailed, isActive, isPlaying]);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
      if (introTimerRef.current) window.clearTimeout(introTimerRef.current);
    };
  }, []);

  const handleTogglePlay = () => {
    if (introOverlayVisible) {
      if (introTimerRef.current) {
        window.clearTimeout(introTimerRef.current);
        introTimerRef.current = null;
      }
      setShowIntroCover(false);
      setIsPlaying(true);
      if (youtubeId && iframeRef.current) {
        postYouTubeCommand(iframeRef.current, 'playVideo');
        if (!latestMutedRef.current) {
          postYouTubeCommand(iframeRef.current, 'unMute');
        }
      }
      return;
    }
    setIsPlaying((prev) => !prev);
    setShowCenterFlash(true);
    if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => setShowCenterFlash(false), 600);
  };

  const handleIframeLoad = () => {
    const iframe = iframeRef.current;
    if (!iframe?.contentWindow) return;

    // Subscribe to YouTube JS player state events
    try {
      iframe.contentWindow.postMessage(
        JSON.stringify({ event: 'listening', id: reel.id, channel: 'widget' }),
        '*'
      );
    } catch {
      // Ignore cross-origin postMessage restrictions
    }

    const sync = () => {
      const target = iframeRef.current;
      if (!target) return;
      if (!latestIsActiveRef.current) {
        postYouTubeCommand(target, 'mute');
        postYouTubeCommand(target, 'pauseVideo');
        return;
      }
      // Kick off muted playback immediately so background autoplay always succeeds
      postYouTubeCommand(target, 'mute');
      if (latestIsPlayingRef.current) {
        postYouTubeCommand(target, 'playVideo');
      } else {
        postYouTubeCommand(target, 'pauseVideo');
      }
    };

    sync();
    if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    syncTimerRef.current = window.setTimeout(() => {
      const target = iframeRef.current;
      if (!target || !latestIsActiveRef.current) return;
      if (latestIsPlayingRef.current) {
        postYouTubeCommand(target, 'playVideo');
      }
      if (!latestMutedRef.current) {
        postYouTubeCommand(target, 'unMute');
      }
      // Avoid leaving spinner stuck forever if YouTube suppresses state events
      setIsBuffering(false);
    }, 600);
  };

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video || !video.duration) return;
    setProgress((video.currentTime / video.duration) * 100);
  };

  const showBufferingSpinner =
    isActive && isPlaying && !introOverlayVisible && isBuffering && !videoFailed;

  if (youtubeId && embedSrc) {
    return (
      <div
        className={`relative bg-black overflow-hidden select-none ${className}`}
        onClick={handleTogglePlay}
      >
        {/* Base fallback backdrop */}
        <div
          className="absolute inset-0 bg-gradient-to-br from-zinc-900 via-[#1b1218] to-zinc-950"
          aria-hidden="true"
        />

        {coverUrl && !posterFailed && (
          <img
            src={coverUrl}
            alt={lang === 'ar' ? reel.captionAr : reel.captionEn}
            referrerPolicy="no-referrer"
            onError={() => setPosterFailed(true)}
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}

        {/* Mounted immediately when active so loading & autoplay run behind the 2000ms cover */}
        {isActive && (
          <iframe
            ref={iframeRef}
            key={`${reel.id}-${youtubeId}`}
            src={embedSrc}
            onLoad={handleIframeLoad}
            title={lang === 'ar' ? reel.captionAr : reel.captionEn}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className="relative z-10 w-full h-full border-0 bg-transparent pointer-events-none"
          />
        )}

        {/* Intro cover overlay (sits on top for 2000ms then fades out smoothly; tap skips immediately) */}
        {coverUrl && !posterFailed && (
          <img
            src={coverUrl}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            onError={() => setPosterFailed(true)}
            className={`absolute inset-0 z-[15] w-full h-full object-cover pointer-events-none transition-opacity duration-500 ${
              introOverlayVisible ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}

        {/* Transparent tap catcher keeps controls unified (no duplicate YouTube controls) */}
        <div className="absolute inset-0 z-20" aria-hidden="true" />

        {/* Subtle contrast scrims */}
        <div
          className={`absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/55 to-transparent pointer-events-none z-20 transition-opacity duration-300 ${
            hideOverlays ? 'opacity-0' : 'opacity-100'
          }`}
          aria-hidden="true"
        />
        <div
          className={`absolute inset-x-0 bottom-0 h-52 bg-gradient-to-t from-black/85 via-black/45 to-transparent pointer-events-none z-20 transition-opacity duration-300 ${
            hideOverlays ? 'opacity-0' : 'opacity-100'
          }`}
          aria-hidden="true"
        />

        {/* Subtle buffering indicator shown only if stream is still loading after cover fades */}
        {showBufferingSpinner && (
          <div
            className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none"
            aria-hidden="true"
          >
            <span className="w-12 h-12 rounded-full bg-black/50 backdrop-blur-md border border-white/15 flex items-center justify-center text-white">
              <Loader2 className="w-5 h-5 animate-spin" />
            </span>
          </div>
        )}

        {/* Optional Desktop Mute / Unmute toggle */}
        {showMuteControl && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleMute();
            }}
            title={muted ? t.feed.unmute : t.feed.mute}
            aria-label={muted ? t.feed.unmute : t.feed.mute}
            className={`absolute top-4 end-4 z-30 w-10 h-10 rounded-full glass-control text-white flex items-center justify-center hover:bg-black/75 transition-all duration-300 ${
              hideOverlays ? 'opacity-0 pointer-events-none scale-90' : 'opacity-100'
            }`}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        )}

        {/* Center Play / Pause indicator */}
        {(showCenterFlash || !isPlaying) && !hideOverlays && !showBufferingSpinner && (
          <div
            className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none"
            aria-hidden="true"
          >
            <span className="w-16 h-16 rounded-full bg-black/55 backdrop-blur-md border border-white/20 flex items-center justify-center text-white animate-fade-in">
              {isPlaying ? (
                <Play className="w-7 h-7 fill-white ms-0.5" />
              ) : (
                <Pause className="w-7 h-7 fill-white" />
              )}
            </span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative bg-zinc-950 overflow-hidden select-none ${className}`}
      onClick={handleTogglePlay}
    >
      {/* Background gradient fallback if both video and poster fail */}
      <div
        className="absolute inset-0 bg-gradient-to-br from-zinc-900 via-[#1b1218] to-zinc-950"
        aria-hidden="true"
      />

      {coverUrl && !posterFailed && (
        <img
          src={coverUrl}
          alt={lang === 'ar' ? reel.captionAr : reel.captionEn}
          referrerPolicy="no-referrer"
          onError={() => setPosterFailed(true)}
          className={`absolute inset-0 w-full h-full object-cover ${
            videoFailed && isActive && isPlaying ? 'animate-cinema-pan' : ''
          }`}
        />
      )}

      {!videoFailed && (
        <video
          ref={videoRef}
          src={reel.videoUrl}
          poster={coverUrl}
          playsInline
          autoPlay={isActive}
          loop
          muted={muted || !isActive}
          preload={isActive ? 'auto' : 'metadata'}
          onCanPlay={() => setIsBuffering(false)}
          onPlaying={() => setIsBuffering(false)}
          onWaiting={() => setIsBuffering(true)}
          onTimeUpdate={handleTimeUpdate}
          onError={() => {
            setVideoFailed(true);
            setIsBuffering(false);
          }}
          className="relative z-10 w-full h-full object-cover"
        />
      )}

      {/* Intro cover overlay (sits on top for 2000ms then fades out smoothly; tap skips immediately) */}
      {coverUrl && !posterFailed && !videoFailed && (
        <img
          src={coverUrl}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          onError={() => setPosterFailed(true)}
          className={`absolute inset-0 z-[15] w-full h-full object-cover pointer-events-none transition-opacity duration-500 ${
            introOverlayVisible ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}

      {/* Subtle contrast scrims */}
      <div
        className={`absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/60 to-transparent pointer-events-none z-20 transition-opacity duration-300 ${
          hideOverlays ? 'opacity-0' : 'opacity-100'
        }`}
        aria-hidden="true"
      />
      <div
        className={`absolute inset-x-0 bottom-0 h-52 bg-gradient-to-t from-black/85 via-black/45 to-transparent pointer-events-none z-20 transition-opacity duration-300 ${
          hideOverlays ? 'opacity-0' : 'opacity-100'
        }`}
        aria-hidden="true"
      />

      {/* Subtle buffering indicator shown only if stream is still loading after cover fades */}
      {showBufferingSpinner && (
        <div
          className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none"
          aria-hidden="true"
        >
          <span className="w-12 h-12 rounded-full bg-black/50 backdrop-blur-md border border-white/15 flex items-center justify-center text-white">
            <Loader2 className="w-5 h-5 animate-spin" />
          </span>
        </div>
      )}

      {/* Optional Desktop Mute / Unmute toggle */}
      {showMuteControl && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleMute();
          }}
          title={muted ? t.feed.unmute : t.feed.mute}
          aria-label={muted ? t.feed.unmute : t.feed.mute}
          className={`absolute top-4 end-4 z-30 w-10 h-10 rounded-full glass-control text-white flex items-center justify-center hover:bg-black/75 transition-all duration-300 ${
            hideOverlays ? 'opacity-0 pointer-events-none scale-90' : 'opacity-100'
          }`}
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
      )}

      {/* Center Play / Pause indicator */}
      {(showCenterFlash || !isPlaying) && !hideOverlays && !showBufferingSpinner && (
        <div
          className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none"
          aria-hidden="true"
        >
          <span className="w-16 h-16 rounded-full bg-black/55 backdrop-blur-md border border-white/20 flex items-center justify-center text-white animate-fade-in">
            {isPlaying ? (
              <Play className="w-7 h-7 fill-white ms-0.5" />
            ) : (
              <Pause className="w-7 h-7 fill-white" />
            )}
          </span>
        </div>
      )}

      {/* Bottom thin playback progress bar */}
      <div
        className={`absolute bottom-0 inset-x-0 h-1 bg-white/15 z-30 pointer-events-none transition-opacity duration-300 ${
          hideOverlays ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <div
          className="h-full gradient-bar origin-left rtl:origin-right transition-transform duration-150 linear"
          style={{ transform: `scaleX(${Math.min(100, Math.max(0, progress)) / 100})` }}
        />
      </div>
    </div>
  );
}
