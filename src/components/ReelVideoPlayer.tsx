import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Loader2, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { getText } from '../data/translations';
import { useResolvedCoverUrl } from '../hooks/useResolvedCoverUrl';
import { Language, Reel } from '../types';
import {
  claimActivePlayer,
  clearBrowserMediaSession,
  isActivePlayer,
  isUserAudioUnlocked,
  releaseActivePlayer,
} from '../utils/activeMediaPlayer';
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
  const reactId = useId();
  const playerId = `${reel.id}::${reactId}`;
  const videoRef = useRef<HTMLVideoElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const syncTimerRef = useRef<number | null>(null);
  const flashTimerRef = useRef<number | null>(null);
  const introTimerRef = useRef<number | null>(null);
  const latestMutedRef = useRef(true);
  const latestIsActiveRef = useRef(false);
  const latestIsPlayingRef = useRef(true);
  const latestIntroVisibleRef = useRef(true);

  const [isPlaying, setIsPlaying] = useState(true);
  const [videoFailed, setVideoFailed] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);
  const [isBuffering, setIsBuffering] = useState(true);
  const [progress, setProgress] = useState(0);
  const [showCenterFlash, setShowCenterFlash] = useState(false);
  const [hasPlayerLock, setHasPlayerLock] = useState(false);
  const [pageHidden, setPageHidden] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.hidden : false
  );

  const youtubeId = extractYouTubeId(reel.videoUrl);
  const rawCoverUrl = getReelCoverUrl(reel);
  const coverUrl = useResolvedCoverUrl(rawCoverUrl);
  const [showIntroCover, setShowIntroCover] = useState(Boolean(rawCoverUrl));

  const isPlayableNow = isActive && !pageHidden && hasPlayerLock;
  const introOverlayVisible = Boolean(coverUrl && !posterFailed && showIntroCover);
  // Only allow unmuted audio for the single active owner AFTER explicit user interaction and after the 2000ms cover
  const canEmitAudio =
    isPlayableNow && !muted && !introOverlayVisible && isUserAudioUnlocked();
  const effectiveMuted = !canEmitAudio;

  latestMutedRef.current = effectiveMuted;
  latestIsActiveRef.current = isPlayableNow;
  latestIsPlayingRef.current = isPlaying;
  latestIntroVisibleRef.current = introOverlayVisible;

  // Always start YouTube/Shorts embeds with autoplay=1&mute=1 so browsers allow silent background start
  const embedSrc = useMemo(() => {
    if (!youtubeId) return null;
    return getYouTubeEmbedUrl(youtubeId, true);
  }, [youtubeId]);

  const stopAndUnloadMedia = useCallback(() => {
    if (syncTimerRef.current) {
      window.clearTimeout(syncTimerRef.current);
      syncTimerRef.current = null;
    }

    const video = videoRef.current;
    if (video) {
      try {
        video.muted = true;
        video.pause();
        video.removeAttribute('src');
        video.load();
      } catch {
        // Ignore teardown errors on detached elements
      }
    }

    const iframe = iframeRef.current;
    if (iframe) {
      postYouTubeCommand(iframe, 'mute');
      postYouTubeCommand(iframe, 'pauseVideo');
      postYouTubeCommand(iframe, 'stopVideo');
      try {
        iframe.src = 'about:blank';
      } catch {
        // Ignore cross-origin teardown restrictions
      }
    }

    clearBrowserMediaSession();
  }, []);

  // Claim exclusive global activePlayerId when active & visible; immediately evict any prior player
  useEffect(() => {
    if (!isActive || pageHidden) {
      setHasPlayerLock(false);
      stopAndUnloadMedia();
      releaseActivePlayer(playerId);
      return;
    }

    claimActivePlayer(playerId, () => {
      setHasPlayerLock(false);
      stopAndUnloadMedia();
    });
    setHasPlayerLock(true);

    return () => {
      stopAndUnloadMedia();
      releaseActivePlayer(playerId);
    };
  }, [isActive, pageHidden, playerId, stopAndUnloadMedia]);

  // Track page visibility / pagehide / pageshow to tear down active media sessions immediately
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        setPageHidden(true);
        setHasPlayerLock(false);
        if (introTimerRef.current) {
          window.clearTimeout(introTimerRef.current);
          introTimerRef.current = null;
        }
        stopAndUnloadMedia();
        releaseActivePlayer(playerId);
      } else {
        setPageHidden(false);
      }
    };

    const handlePageHide = () => {
      setPageHidden(true);
      setHasPlayerLock(false);
      if (introTimerRef.current) {
        window.clearTimeout(introTimerRef.current);
        introTimerRef.current = null;
      }
      stopAndUnloadMedia();
      releaseActivePlayer(playerId);
    };

    const handlePageShow = () => {
      setPageHidden(document.hidden);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('pageshow', handlePageShow);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, [playerId, stopAndUnloadMedia]);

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

    if (!isPlayableNow || !rawCoverUrl) {
      setShowIntroCover(Boolean(!isPlayableNow && rawCoverUrl));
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
  }, [isPlayableNow, reel.id, reel.videoUrl, rawCoverUrl]);

  // Dismiss intro immediately if cover image fails to load
  useEffect(() => {
    if (!posterFailed) return;
    if (introTimerRef.current) {
      window.clearTimeout(introTimerRef.current);
      introTimerRef.current = null;
    }
    setShowIntroCover(false);
  }, [posterFailed]);

  // Immediately load & play direct MP4 silently in the background; unload completely when inactive/hidden
  useEffect(() => {
    if (youtubeId) return;
    const video = videoRef.current;
    if (!video || videoFailed) return;

    if (!isPlayableNow) {
      try {
        video.muted = true;
        video.pause();
        video.removeAttribute('src');
        video.load();
      } catch {
        // Ignore teardown errors
      }
      clearBrowserMediaSession();
      return;
    }

    if (!isPlaying) {
      video.pause();
      setIsBuffering(false);
      clearBrowserMediaSession();
      return;
    }

    video.muted = effectiveMuted;
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        if (!latestIsActiveRef.current || !latestIsPlayingRef.current) return;
        video.muted = true;
        const retryPromise = video.play();
        if (retryPromise && typeof retryPromise.catch === 'function') {
          retryPromise.catch(() => {
            setIsBuffering(false);
          });
        }
      });
    }
  }, [youtubeId, isPlayableNow, isPlaying, effectiveMuted, videoFailed]);

  // Listen for YouTube IFrame player state updates to track real buffering vs playing
  useEffect(() => {
    if (!youtubeId || !isPlayableNow) return;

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
      if (playerState === 1) {
        setIsBuffering(false);
        // Never auto-unmute during the 2000ms cover intro or without active ownership + user audio unlock
        if (
          isActivePlayer(playerId) &&
          !latestMutedRef.current &&
          !latestIntroVisibleRef.current &&
          isUserAudioUnlocked()
        ) {
          postYouTubeCommand(iframe, 'unMute');
        } else {
          postYouTubeCommand(iframe, 'mute');
        }
      } else if (playerState === 3) {
        setIsBuffering(true);
      } else if (playerState === 2 || playerState === 0) {
        setIsBuffering(false);
      }
    };

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [youtubeId, isPlayableNow, reel.id, playerId]);

  // Sync YouTube IFrame play/pause and mute commands via postMessage
  useEffect(() => {
    if (!youtubeId) return;
    const iframe = iframeRef.current;
    if (!iframe) return;

    if (!isPlayableNow || !isActivePlayer(playerId)) {
      postYouTubeCommand(iframe, 'mute');
      postYouTubeCommand(iframe, 'pauseVideo');
      postYouTubeCommand(iframe, 'stopVideo');
      clearBrowserMediaSession();
      return;
    }

    postYouTubeCommand(iframe, isPlaying ? 'playVideo' : 'pauseVideo');
    postYouTubeCommand(iframe, effectiveMuted ? 'mute' : 'unMute');
  }, [youtubeId, isPlayableNow, isPlaying, effectiveMuted, playerId]);

  // Always stop, unload, and clear MediaSession when leaving this reel or unmounting
  useEffect(() => {
    return () => {
      if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
      if (introTimerRef.current) window.clearTimeout(introTimerRef.current);
      stopAndUnloadMedia();
    };
  }, [reel.id, youtubeId, stopAndUnloadMedia]);

  // Ambient progress simulation when using poster fallback on MP4 errors
  useEffect(() => {
    if (youtubeId || !videoFailed || !isPlayableNow || !isPlaying) return;
    const interval = window.setInterval(() => {
      setProgress((prev) => (prev >= 100 ? 0 : prev + 1.25));
    }, 200);
    return () => window.clearInterval(interval);
  }, [youtubeId, videoFailed, isPlayableNow, isPlaying]);

  const handleTogglePlay = () => {
    if (introOverlayVisible) {
      if (introTimerRef.current) {
        window.clearTimeout(introTimerRef.current);
        introTimerRef.current = null;
      }
      setShowIntroCover(false);
      setIsPlaying(true);
      if (youtubeId && iframeRef.current && isActivePlayer(playerId)) {
        postYouTubeCommand(iframeRef.current, 'playVideo');
        if (!muted && isUserAudioUnlocked()) {
          postYouTubeCommand(iframeRef.current, 'unMute');
        }
      }
      return;
    }
    setIsPlaying((prev) => {
      const next = !prev;
      if (!next) {
        clearBrowserMediaSession();
      }
      return next;
    });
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
      if (!latestIsActiveRef.current || !isActivePlayer(playerId)) {
        postYouTubeCommand(target, 'mute');
        postYouTubeCommand(target, 'pauseVideo');
        postYouTubeCommand(target, 'stopVideo');
        clearBrowserMediaSession();
        return;
      }
      // Always start muted in the background (never auto-unmute during intro)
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
      if (!target || !latestIsActiveRef.current || !isActivePlayer(playerId)) return;
      if (latestIsPlayingRef.current) {
        postYouTubeCommand(target, 'playVideo');
      }
      if (
        !latestMutedRef.current &&
        !latestIntroVisibleRef.current &&
        isUserAudioUnlocked()
      ) {
        postYouTubeCommand(target, 'unMute');
      }
      setIsBuffering(false);
    }, 600);
  };

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video || !video.duration) return;
    setProgress((video.currentTime / video.duration) * 100);
  };

  const showBufferingSpinner =
    isPlayableNow && isPlaying && !introOverlayVisible && isBuffering && !videoFailed;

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

        {/* Mounted immediately when active & visible so loading/autoplay run silently behind the 2000ms cover; unmounted on scroll/hide */}
        {isPlayableNow && (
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
            videoFailed && isPlayableNow && isPlaying ? 'animate-cinema-pan' : ''
          }`}
        />
      )}

      {!videoFailed && isPlayableNow && (
        <video
          ref={videoRef}
          src={reel.videoUrl}
          poster={coverUrl}
          playsInline
          autoPlay
          loop
          muted={effectiveMuted}
          preload="auto"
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
