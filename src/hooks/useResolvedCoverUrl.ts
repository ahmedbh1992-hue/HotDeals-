import { useEffect, useState } from 'react';
import {
  getCachedLocalCoverUrl,
  getLocalCoverObjectUrl,
  isLocalCoverRef,
} from '../services/localCoverStore';

/**
 * Resolves normal HTTPS/relative cover URLs synchronously and
 * idb-cover:// binary Blob references asynchronously with in-memory caching.
 */
export function useResolvedCoverUrl(
  rawUrl?: string | null,
  fallbackUrl?: string | null
): string | undefined {
  const [resolved, setResolved] = useState<string | undefined>(() => {
    if (!rawUrl) return fallbackUrl ?? undefined;
    if (!isLocalCoverRef(rawUrl)) return rawUrl;
    return getCachedLocalCoverUrl(rawUrl) ?? fallbackUrl ?? undefined;
  });

  useEffect(() => {
    if (!rawUrl) {
      setResolved(fallbackUrl ?? undefined);
      return;
    }

    if (!isLocalCoverRef(rawUrl)) {
      setResolved(rawUrl);
      return;
    }

    const cached = getCachedLocalCoverUrl(rawUrl);
    if (cached) {
      setResolved(cached);
      return;
    }

    let cancelled = false;
    void getLocalCoverObjectUrl(rawUrl).then((objUrl) => {
      if (cancelled) return;
      setResolved(objUrl ?? fallbackUrl ?? undefined);
    });

    return () => {
      cancelled = true;
    };
  }, [rawUrl, fallbackUrl]);

  return resolved;
}
