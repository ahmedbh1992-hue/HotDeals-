import { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, Volume2, VolumeX } from 'lucide-react';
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
  const [isPlaying, setIsPlaying] = useState(true);
  const [videoFailed, setVideoFailed] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);
  const [progress, setProgress] = useState(0);
  const [showCenterFlash, setShowCenterFlash] = useState(false);
  const flashTimerRef = useRef<number | null>(null);
  const introTimerRef = useRef<number | null>(null);

  const youtubeId = extractYouTubeId(reel.videoUrl);
  const rawCoverUrl = getReelCoverUrl(reel);
  const coverUrl = useResolvedCoverUrl(rawCoverUrl);
  const [showIntroCover, setShowIntroCover] = useState(Boolean(rawCoverUrl));

  // Capture initial mute flag per reel/video ID so toggling Sound never reloads the iframe
  const embedSrc = useMemo(() => {
    if (!youtubeId) return null;
    return getYouTubeEmbedUrl(youtubeId, muted);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reel.id, youtubeId]);

  useEffect(() => {
    setVideoFailed(false);
    setPosterFailed(false);
    setProgress(0);
    setIsPlaying(true);
  }, [reel.id, reel.videoUrl, reel.posterUrl]);

  useEffect(() => {
    setPosterFailed(false);
  }, [coverUrl]);

  // Display cover overlay for 2000ms whenever a reel becomes active, then fade out and start playback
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

  // Do not hold playback waiting for a broken cover image
  useEffect(() => {
    if (!posterFailed) return;
    if (introTimerRef.current) {
      window.clearTimeout(introTimerRef.current);
      introTimerRef.current = null;
    }
    setShowIntroCover(false);
  }, [posterFailed]);

  const introOverlayVisible = Boolean(coverUrl && !posterFailed && showIntroCover);
  const canStartPlayback = isActive && (!rawCoverUrl || posterFailed || !showIntroCover);

  // Sync direct MP4 <video> play/pause and mute state (force mute+pause when inactive)
  useEffect(() => {
    if (youtubeId) return;
    const video = videoRef.current;
    if (!video || videoFailed) return;

    if (!canStartPlayback) {
      video.muted = true;
      video.pause();
      return;
    }

    video.muted = muted;
    if (isPlaying) {
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // Autoplay may be blocked; poster remains visible and tap plays
        });
      }
    } else {
      video.pause();
    }
  }, [youtubeId, canStartPlayback, isPlaying, muted, videoFailed]);

  // Sync YouTube IFrame API play/pause and mute state via postMessage
  useEffect(() => {
    if (!youtubeId) return;
    const iframe = iframeRef.current;
    if (!iframe) return;

    if (!canStartPlayback) {
      postYouTubeCommand(iframe, 'mute');
      postYouTubeCommand(iframe, 'pauseVideo');
      return;
    }

    postYouTubeCommand(iframe, muted ? 'mute' : 'unMute');
    postYouTubeCommand(iframe, isPlaying ? 'playVideo' : 'pauseVideo');
  }, [youtubeId, canStartPlayback, isPlaying, muted]);

  // Guarantee YouTube iframe is muted and paused on unmount or reel swap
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
    if (youtubeId || !videoFailed || !canStartPlayback || !isPlaying) return;
    const interval = window.setInterval(() => {
      setProgress((prev) => (prev >= 100 ? 0 : prev + 1.25));
    }, 200);
    return () => window.clearInterval(interval);
  }, [youtubeId, videoFailed, canStartPlayback, isPlaying]);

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
      return;
    }
    setIsPlaying((prev) => !prev);
    setShowCenterFlash(true);
    if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => setShowCenterFlash(false), 600);
  };

  const handleIframeLoad = () => {
    const sync = () => {
      const iframe = iframeRef.current;
      if (!iframe) return;
      if (!canStartPlayback) {
        postYouTubeCommand(iframe, 'mute');
        postYouTubeCommand(iframe, 'pauseVideo');
        return;
      }
      postYouTubeCommand(iframe, muted ? 'mute' : 'unMute');
      postYouTubeCommand(iframe, isPlaying ? 'playVideo' : 'pauseVideo');
    };

    sync();
    if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    // Retry once shortly after load in case YouTube JS player is still initializing
    syncTimerRef.current = window.setTimeout(sync, 350);
  };

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video || !video.duration) return;
    setProgress((video.currentTime / video.duration) * 100);
  };

  if (youtubeId && embedSrc) {
    return (
      <div
        className={`relative bg-black overflow-hidden select-none ${className}`}
        onClick={handleTogglePlay}
      >
        {/* Cover background while iframe initializes or when slide is offscreen */}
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

        {canStartPlayback && (
          <iframe
            ref={iframeRef}
            key={`${reel.id}-${youtubeId}`}
            src={embedSrc}
            onLoad={handleIframeLoad}
            title={lang === 'ar' ? reel.captionAr : reel.captionEn}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className="relative z-10 w-full h-full border-0 bg-black pointer-events-none"
          />
        )}

        {/* Intro cover overlay (fades out automatically after 2000ms or on tap) */}
        {coverUrl && !posterFailed && (
          <img
            src={coverUrl}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            onError={() => setPosterFailed(true)}
            className={`absolute inset-0 z-[15] w-full h-full object-cover pointer-events-none transition-opacity duration-300 ${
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

        {/* Optional Desktop Mute / Unmute toggle (hidden on mobile where it sits in bottom horizontal bar) */}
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
        {(showCenterFlash || !isPlaying) && !hideOverlays && (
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
          loop
          muted={muted}
          preload="metadata"
          onTimeUpdate={handleTimeUpdate}
          onError={() => setVideoFailed(true)}
          className="relative z-10 w-full h-full object-cover"
        />
      )}

      {/* Intro cover overlay (fades out automatically after 2000ms or on tap) */}
      {coverUrl && !posterFailed && !videoFailed && (
        <img
          src={coverUrl}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          onError={() => setPosterFailed(true)}
          className={`absolute inset-0 z-[15] w-full h-full object-cover pointer-events-none transition-opacity duration-300 ${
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
      {(showCenterFlash || !isPlaying) && !hideOverlays && (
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
