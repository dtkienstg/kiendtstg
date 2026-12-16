import { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { getLocalMedia } from '../utils/mediaStorage';

interface MomentImageProps {
  imageUrl: string;
  localMediaKey: string;
  alt: string;
  title: string;
  className?: string;
}

function resolveAssetUrl(url: string): string {
  if (!url) return '';
  if (url.startsWith('/src/assets/')) {
    const base = import.meta.env.BASE_URL || '/';
    return `${base.endsWith('/') ? base : `${base}/`}${url.slice(1)}`;
  }
  return url;
}

export function MomentImage({
  imageUrl,
  localMediaKey,
  alt,
  title,
  className = 'w-full h-full object-cover',
}: MomentImageProps) {
  const [resolvedSrc, setResolvedSrc] = useState<string>(() => resolveAssetUrl(imageUrl || ''));
  const [hasError, setHasError] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    setHasError(false);

    if (localMediaKey) {
      getLocalMedia(localMediaKey).then((dataUrl) => {
        if (!active) return;
        if (dataUrl) {
          setResolvedSrc(dataUrl);
        } else {
          setResolvedSrc(resolveAssetUrl(imageUrl || ''));
        }
      });
    } else {
      setResolvedSrc(resolveAssetUrl(imageUrl || ''));
    }

    return () => {
      active = false;
    };
  }, [imageUrl, localMediaKey]);

  if (!resolvedSrc || hasError) {
    return (
      <div
        className="w-full h-full bg-[#0C0C10] text-slate-400 flex flex-col items-center justify-center p-6 text-center select-none"
        role="img"
        aria-label={alt}
      >
        <ImageOff className="w-6 h-6 mb-2 text-slate-500" aria-hidden="true" />
        <p className="font-display text-sm font-medium text-slate-200 line-clamp-2 max-w-[24ch]">{title}</p>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
