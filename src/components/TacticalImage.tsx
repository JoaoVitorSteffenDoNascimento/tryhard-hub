import React, { useLayoutEffect, useRef, useState } from 'react';

interface TacticalImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackSrc?: string;
}

export const TacticalImage: React.FC<TacticalImageProps> = ({
  src,
  fallbackSrc,
  className = '',
  onLoad,
  onError,
  ...rest
}) => {
  const imgRef = useRef<HTMLImageElement>(null);
  const [currentSrc, setCurrentSrc] = useState(src || '');
  const [loaded, setLoaded] = useState(false);

  useLayoutEffect(() => {
    const nextSrc = src || '';
    setCurrentSrc(nextSrc);

    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0 && el.getAttribute('src') === nextSrc) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [src]);

  return (
    <img
      ref={imgRef}
      src={currentSrc}
      decoding="async"
      data-loaded={loaded ? 'true' : 'false'}
      onLoad={(e) => {
        setLoaded(true);
        onLoad?.(e);
      }}
      onError={(e) => {
        if (fallbackSrc && currentSrc !== fallbackSrc) {
          setCurrentSrc(fallbackSrc);
        } else {
          setLoaded(true);
        }
        onError?.(e);
      }}
      className={`th-media-fade ${className}`.trim()}
      {...rest}
    />
  );
};
