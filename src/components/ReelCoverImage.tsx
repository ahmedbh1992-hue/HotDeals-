import { ReactNode, useEffect, useState } from 'react';
import { useResolvedCoverUrl } from '../hooks/useResolvedCoverUrl';

interface ReelCoverImageProps {
  src?: string | null;
  fallbackSrc?: string | null;
  alt: string;
  className?: string;
  fallbackElement?: ReactNode;
}

/**
 * Renders reel cover images from HTTPS URLs, relative asset paths,
 * or local IndexedDB binary Blob references (idb-cover://).
 */
export function ReelCoverImage({
  src,
  fallbackSrc,
  alt,
  className = 'w-full h-full object-cover',
  fallbackElement = null,
}: ReelCoverImageProps) {
  const resolvedSrc = useResolvedCoverUrl(src, fallbackSrc);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [resolvedSrc]);

  if (!resolvedSrc || failed) {
    return <>{fallbackElement}</>;
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
