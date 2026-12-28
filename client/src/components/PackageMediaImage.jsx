import React, { useCallback, useEffect, useRef, useState } from 'react';

const mediaModeCache = new Map();

function resolveModeForDimensions(naturalWidth, naturalHeight) {
  if (!naturalWidth || !naturalHeight) {
    return null;
  }
  return naturalWidth / naturalHeight < 1.32 ? 'flyer' : 'landscape';
}

const PackageMediaImage = ({
  src,
  fallbackSrc = '/hero-makkah.jpg',
  alt = '',
  className = 'h-64 sm:h-72',
}) => {
  const targetSrc = src || fallbackSrc;
  const [resolvedSrc, setResolvedSrc] = useState(targetSrc);
  const [mediaMode, setMediaMode] = useState(() => mediaModeCache.get(targetSrc) || 'landscape');
  const imgRef = useRef(null);

  const syncModeFromElement = useCallback((imgEl, urlKey) => {
    if (!imgEl || !imgEl.naturalWidth || !imgEl.naturalHeight) {
      return;
    }
    const detected = resolveModeForDimensions(imgEl.naturalWidth, imgEl.naturalHeight);
    if (!detected) {
      return;
    }
    if (urlKey) {
      mediaModeCache.set(urlKey, detected);
    }
    setMediaMode(detected);
  }, []);

  useEffect(() => {
    setResolvedSrc(targetSrc);
    const cached = mediaModeCache.get(targetSrc);
    if (cached) {
      setMediaMode(cached);
      return;
    }
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      syncModeFromElement(imgRef.current, targetSrc);
      return;
    }
    setMediaMode('landscape');
  }, [targetSrc, syncModeFromElement]);

  const handleLoad = (event) => {
    syncModeFromElement(event.currentTarget, resolvedSrc);
  };

  const handleError = () => {
    if (resolvedSrc !== fallbackSrc) {
      setResolvedSrc(fallbackSrc);
      setMediaMode(mediaModeCache.get(fallbackSrc) || 'landscape');
    }
  };

  const isFlyer = mediaMode === 'flyer';

  return (
    <div className={`relative w-full overflow-hidden bg-[#081B26] ${className}`}>
      {isFlyer ? (
        <>
          <img
            src={resolvedSrc}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-xl"
            loading="eager"
            decoding="async"
          />
          <div className="absolute inset-0 bg-[#081B26]/35" aria-hidden="true" />
          <img
            ref={imgRef}
            src={resolvedSrc}
            alt={alt}
            onLoad={handleLoad}
            onError={handleError}
            className="relative z-10 h-full w-full object-contain p-2 transition-transform duration-500 group-hover:scale-[1.02]"
            loading="eager"
            decoding="async"
          />
        </>
      ) : (
        <>
          <img
            ref={imgRef}
            src={resolvedSrc}
            alt={alt}
            onLoad={handleLoad}
            onError={handleError}
            className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.04]"
            loading="eager"
            decoding="async"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#081B26]/35 via-transparent to-transparent" aria-hidden="true" />
        </>
      )}
    </div>
  );
};

export default PackageMediaImage;
