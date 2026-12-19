import React, { useEffect, useState } from 'react';
import { getAvatarUrl } from '../../lib/media';

interface AvatarImgProps {
  src?: string;
  fallbackSeed: string;
  alt: string;
  className?: string;
}

/**
 * Renders an avatar image with `referrerPolicy="no-referrer"` (required by Google
 * profile picture URLs) and automatic DiceBear fallback on load error.
 */
export const AvatarImg: React.FC<AvatarImgProps> = ({
  src,
  fallbackSeed,
  alt,
  className = 'w-8 h-8 rounded-full object-cover border border-slate-200',
}) => {
  const fallbackUrl = getAvatarUrl(fallbackSeed);
  const [imgSrc, setImgSrc] = useState<string>(src || fallbackUrl);

  useEffect(() => {
    setImgSrc(src || fallbackUrl);
  }, [src, fallbackUrl]);

  return (
    <img
      src={imgSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => {
        if (imgSrc !== fallbackUrl) setImgSrc(fallbackUrl);
      }}
      className={className}
    />
  );
};
