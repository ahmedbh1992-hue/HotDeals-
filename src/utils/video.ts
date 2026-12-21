/**
 * Extracts a YouTube video ID from standard watch links, youtu.be short links,
 * YouTube Shorts, embed URLs, nocookie embeds, and live links.
 */
export function extractYouTubeId(rawUrl: string): string | null {
  const input = rawUrl.trim();
  if (!input) return null;

  try {
    const url = new URL(input.startsWith('http') ? input : `https://${input}`);
    const host = url.hostname.toLowerCase().replace(/^www\./, '').replace(/^m\./, '');

    if (host === 'youtu.be') {
      const seg = url.pathname.split('/').filter(Boolean)[0];
      return seg && /^[a-zA-Z0-9_-]{6,15}$/.test(seg) ? seg : null;
    }

    if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
      const vParam = url.searchParams.get('v');
      if (vParam && /^[a-zA-Z0-9_-]{6,15}$/.test(vParam)) {
        return vParam;
      }

      const segments = url.pathname.split('/').filter(Boolean);
      if (
        segments.length >= 2 &&
        (segments[0] === 'shorts' ||
          segments[0] === 'embed' ||
          segments[0] === 'live' ||
          segments[0] === 'v')
      ) {
        const candidate = segments[1];
        return /^[a-zA-Z0-9_-]{6,15}$/.test(candidate) ? candidate : null;
      }
    }
  } catch {
    // Fallback regex for slightly malformed pasted URLs
  }

  const regex =
    /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/|v\/)|youtu\.be\/)([a-zA-Z0-9_-]{6,15})/i;
  const match = input.match(regex);
  return match ? match[1] : null;
}

export function isYouTubeUrl(rawUrl: string): boolean {
  return extractYouTubeId(rawUrl) !== null;
}

export function getYouTubeEmbedUrl(videoId: string, initialMuted = true): string {
  const muteFlag = initialMuted ? 1 : 0;
  const originParam =
    typeof window !== 'undefined' && window.location.origin
      ? `&origin=${encodeURIComponent(window.location.origin)}`
      : '';
  return `https://www.youtube.com/embed/${videoId}?autoplay=1&mute=${muteFlag}&loop=1&playlist=${videoId}&controls=0&modestbranding=1&iv_load_policy=3&disablekb=1&enablejsapi=1&rel=0&playsinline=1${originParam}`;
}

export type YouTubeCommand = 'mute' | 'unMute' | 'playVideo' | 'pauseVideo' | 'stopVideo';

export function postYouTubeCommand(
  iframe: HTMLIFrameElement | null,
  func: YouTubeCommand
): void {
  if (!iframe?.contentWindow) return;
  try {
    iframe.contentWindow.postMessage(
      JSON.stringify({ event: 'command', func, args: '' }),
      '*'
    );
  } catch {
    // Ignore cross-origin postMessage restrictions safely
  }
}

export function getYouTubeThumbnailUrl(videoId: string): string {
  return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
}

export function getReelCoverUrl(reel: {
  posterUrl?: string;
  coverUrl?: string;
  videoUrl: string;
}): string | undefined {
  const customPoster = reel.posterUrl?.trim();
  if (customPoster) {
    return customPoster;
  }
  const customCover = reel.coverUrl?.trim();
  if (customCover) {
    return customCover;
  }
  const ytId = extractYouTubeId(reel.videoUrl);
  if (ytId) {
    return getYouTubeThumbnailUrl(ytId);
  }
  return undefined;
}
