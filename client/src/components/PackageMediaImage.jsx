import React, { useEffect, useState } from 'react';

const PackageMediaImage = ({
  src,
  fallbackSrc = '/hero-makkah.jpg',
  alt = '',
  className = 'h-64 sm:h-72',
}) => {
  const [resolvedSrc, setResolvedSrc] = useState(src || fallbackSrc);
  const [mediaMode, setMediaMode] = useState('landscape');

  useEffect(() => {
    setResolvedSrc(src || fallbackSrc);
    setMediaMode('landscape');
  }, [src, fallbackSrc]);

  const handleLoad = (event) => {
    const { naturalWidth, naturalHeight } = event.currentTarget;
    if (naturalWidth > 0 && naturalHeight > 0) {
      const ratio = naturalWidth / naturalHeight;
      setMediaMode(ratio < 1.32 ? 'flyer' : 'landscape');
    }
  };

  const handleError = () => {
    if (resolvedSrc !== fallbackSrc) {
      setResolvedSrc(fallbackSrc);
      setMediaMode('landscape');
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
